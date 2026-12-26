// .light customer dashboard — clean SPA. Hash router, real API, no framework.
import api from './api.js';
import { esc, fmtNum, fmtMoney, fmtBytes, fmtTime, fmtAgo, capitalize, trapFocus, sparkline } from './dom.js';

const app = document.getElementById('app');
const overlays = document.getElementById('overlay-root');
const BRAND_MARK = '/assets/logos/light-mark.svg';

let session = null;
let brand = {};
let currentView = null;

/* ---------------- toasts ---------------- */
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = 'lt-toast' + (type === 'error' ? ' is-error' : '');
  const dot = type === 'error' ? 'lt-dot-danger' : type === 'warning' ? 'lt-dot-warning' : 'lt-dot-success';
  el.innerHTML = `<span class="lt-dot ${dot}"></span><span>${esc(msg)}</span>`;
  let stack = overlays.querySelector('.lt-toast-stack');
  if (!stack) { stack = document.createElement('div'); stack.className = 'lt-toast-stack'; overlays.appendChild(stack); }
  stack.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3500);
}

/* ---------------- modal ---------------- */
function modal(title, body, opts = {}) {
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'lt-modal-overlay';
    const formBody = body.includes('<form') ? body : `<form id="modalForm">${body}</form>`;
    o.innerHTML = `<div class="lt-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="lt-modal-header"><h3 id="modalTitle">${esc(title)}</h3>
        <button type="button" class="lt-btn lt-btn-ghost lt-btn-icon" data-close aria-label="Close dialog">${ICON.close}</button></div>
      <div class="lt-modal-body">${formBody}</div>
      <div class="lt-modal-footer">${opts.danger ? `<button type="button" class="lt-btn lt-btn-danger" data-confirm>${esc(opts.confirm || 'Delete')}</button>`
        : `<button type="button" class="lt-btn lt-btn-ghost" data-close>Cancel</button><button type="button" class="lt-btn lt-btn-primary" data-confirm>${esc(opts.confirm || 'Save')}</button>`}</div></div>`;
    overlays.appendChild(o);
    const onKey = (e) => { if (e.key === 'Escape') close(null); trapFocus(o, e); };
    const close = (v) => { o.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    document.addEventListener('keydown', onKey);
    o.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => close(null)));
    o.querySelector('[data-confirm]')?.addEventListener('click', () => {
      const f = o.querySelector('form');
      if (f) { if (!f.reportValidity()) return; close(Object.fromEntries(new FormData(f).entries())); } else close(true);
    });
    o.addEventListener('click', (e) => { if (e.target === o) close(null); });
    (o.querySelector('input,select,textarea') || o.querySelector('[data-confirm]'))?.focus();
  });
}
const confirmDialog = (title, msg, confirmText = 'Confirm') =>
  modal(title, `<p class="muted" style="font-size:14px;line-height:1.6">${esc(msg)}</p>`, { danger: true, confirm: confirmText });

/* ---------------- field helpers ---------------- */
const field = (label, name, type = 'text', value = '', extra = '') =>
  `<div class="lt-field"><label for="f-${name}">${esc(label)}</label><input class="lt-input" id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
const selectField = (label, name, options, selected = '') =>
  `<div class="lt-field"><label for="f-${name}">${esc(label)}</label><select class="lt-select" id="f-${name}" name="${name}">${options.map((o) => {
    const v = Array.isArray(o) ? o[0] : (typeof o === 'string' ? o : o.value);
    const t = Array.isArray(o) ? o[1] : (typeof o === 'string' ? o : o.label);
    return `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(t)}</option>`;
  }).join('')}</select></div>`;

/* ---------------- status ---------------- */
const STATUS = { running: 'success', online: 'success', ready: 'success', success: 'success', active: 'success', healthy: 'success', verified: 'success', stopped: 'neutral', offline: 'neutral', suspended: 'warning', draining: 'warning', deploying: 'warning', pending: 'info', creating: 'info', queued: 'info', provisioning: 'info', error: 'danger', failed: 'danger', missing: 'danger', unhealthy: 'danger', paid: 'success', open: 'info', closed: 'neutral' };
const badge = (s) => `<span class="lt-badge lt-badge-${STATUS[s] || 'neutral'}"><span class="lt-dot lt-dot-${STATUS[s] || 'neutral'}"></span>${esc(capitalize(s) || 'Unknown')}</span>`;

/* ---------------- icons (inline SVG, no icon font / emoji) ---------------- */
const ICON = {
  close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>',
};
const NAV = [
  { group: 'Overview', items: [{ v: 'overview', label: 'Dashboard' }, { v: 'activity', label: 'Activity' }, { v: 'notifications', label: 'Notifications' }] },
  { group: 'Hosting', items: [{ v: 'market', label: 'Marketplace' }, { v: 'servers', label: 'All services' }, { v: 'domains', label: 'Domains' }, { v: 'backups', label: 'Backups' }] },
  { group: 'Account', items: [{ v: 'orders', label: 'Orders' }, { v: 'billing', label: 'Billing & plans' }, { v: 'support', label: 'Support' }] },
  { group: 'Settings', items: [{ v: 'settings', label: 'Profile & preferences' }, { v: 'admin', label: 'Administration', admin: true }] },
];
const EXTERNAL = { admin: '/admin' };

/* ---------------- rendering ---------------- */
const loading = () => `<div class="lt-loading"><span class="lt-spinner"></span>Loading…</div>`;
const emptyState = (title, desc, action = '') => `<div class="lt-empty"><div class="lt-empty-title">${esc(title)}</div><div class="lt-empty-desc">${esc(desc)}</div>${action}</div>`;
const errState = (e) => `<div class="lt-alert lt-alert-error">${esc(e.message || e)}</div>`;

/* ============================ AUTH ============================ */
function renderAuth(mode = 'login') {
  const reg = mode === 'register';
  app.innerHTML = `<div class="lt-auth">
    <div class="lt-auth-card">
    <div class="lt-auth-form-panel">
      <div class="lt-auth-form">
        <a class="lt-auth-brand" href="/"><img src="${BRAND_MARK}" alt="" width="32" height="32"><span>${esc(brand.product || '.light')}</span></a>
        <h1>${reg ? 'Create your account' : 'Sign in'}</h1>
        <p class="sub">${reg ? 'Start hosting on real infrastructure.' : `Sign in to your ${esc(brand.product || '.light')} workspace.`}</p>
        <form id="authForm" novalidate class="lt-stack" style="gap:0">
          ${reg ? field('Username', 'username', 'text', '', 'autocomplete="username" required pattern="[a-zA-Z0-9_]+" placeholder="your_username"') : ''}
          ${reg ? field('Email', 'email', 'email', '', 'autocomplete="email" required placeholder="you@example.com"') : `<div class="lt-field"><label for="f-email">Username or email</label><input class="lt-input" id="f-email" name="email" type="text" autocomplete="username" required placeholder="you@example.com"></div>`}
          <div class="lt-field"><label for="f-password">Password</label><input class="lt-input" id="f-password" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="${reg ? 10 : 1}" placeholder="${reg ? 'At least 10 characters' : 'Enter your password'}"></div>
          ${reg ? `<label class="lt-check" style="margin-bottom:14px"><input type="checkbox" name="acceptTerms" required><span>I accept the <a href="/legal" target="_blank">Terms</a> and <a href="/legal" target="_blank">Privacy Policy</a>.</span></label>`
            : `<div class="lt-field"><label for="f-code">Two-factor code (if enabled)</label><input id="f-code" class="lt-input" name="code" autocomplete="one-time-code"></div><div class="text-right" style="margin:-4px 0 12px"><button type="button" id="forgotBtn" class="lt-btn lt-btn-ghost lt-btn-sm" style="padding:0">Forgot password?</button></div>`}
          <div class="lt-alert lt-alert-error" id="authError" role="alert" style="display:none"></div>
          <button class="lt-btn lt-btn-primary lt-btn-block" type="submit" style="margin-top:6px">${reg ? 'Create account' : 'Sign in'}</button>
        </form>
        <p class="lt-meta" style="margin-top:18px;text-align:center">${reg ? 'Already have an account?' : 'New here?'} <a href="#/${reg ? 'login' : 'register'}" data-mode="${reg ? 'login' : 'register'}">${reg ? 'Sign in' : 'Create account'}</a></p>
        <p class="lt-meta" style="margin-top:18px;text-align:center"><a href="/">Back to ${esc(brand.product || '.light')}</a></p>
      </div>
    </div>
    <aside class="lt-auth-aside">
      <h2>Your infrastructure, without the complexity.</h2>
      <p>Deploy and manage game servers, applications, websites, bots and databases from one panel. Real containers, real limits, automatic provisioning.</p>
      <ul class="lt-auth-list">
        <li>${checkSvg}Isolated Debian services with real resource limits</li>
        <li>${checkSvg}Console, files, domains, backups and live metrics</li>
        <li>${checkSvg}Teams, roles, audit and 2FA built in</li>
      </ul>
    </aside>
    </div>
  </div>`;

  app.querySelector('[data-mode]')?.addEventListener('click', (e) => { e.preventDefault(); location.hash = '#/' + e.currentTarget.dataset.mode; renderAuth(e.currentTarget.dataset.mode); });
  app.querySelector('#forgotBtn')?.addEventListener('click', async () => {
    const d = await modal('Reset password', field('Email or username', 'identity', 'text', '', 'required'), { confirm: 'Send link' });
    if (!d) return;
    try { const r = await api.forgotPassword(d.identity); toast(r.ok ? 'Reset link sent' : (r.message || 'Email is disabled. Contact your administrator.'), r.ok ? 'success' : 'info'); }
    catch (e) { toast(e.message, 'error'); }
  });
  app.querySelector('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const err = app.querySelector('#authError'); const btn = e.target.querySelector('[type=submit]');
    err.style.display = 'none'; btn.disabled = true; const label = btn.textContent; btn.textContent = 'Please wait…';
    try {
      const r = mode === 'register' ? await api.register(data) : await api.login(data);
      api.setToken(r.token); session = await api.me();
      if (r.verifyRequired || session.user?.emailVerified === false) { toast('Check your email to verify', 'info'); }
      renderShell(); location.hash = '#/overview'; navigate();
    } catch (error) { err.textContent = error.message; err.style.display = 'block'; }
    finally { btn.disabled = false; btn.textContent = label; }
  });
}
const checkSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

/* ============================ SHELL ============================ */
function renderShell() {
  const canAdmin = () => Boolean(session?.permissions?.includes('*') || session?.permissions?.includes('admin.access'));
  const nav = NAV.map((g) => {
    const items = g.items.filter((i) => !i.admin || canAdmin());
    if (!items.length) return '';
    return `<nav class="lt-nav-section"><div class="lt-nav-section-label">${esc(g.group)}</div>${items.map((i) =>
      `<a class="lt-nav-item" href="${EXTERNAL[i.v] || '#/' + i.v}" data-nav="${i.v}">${esc(i.label)}</a>`).join('')}</nav>`;
  }).join('');
  app.innerHTML = `<div class="lt-app-shell">
    <aside class="lt-sidebar" id="sidebar" aria-label="Primary navigation">
      <a class="lt-brand lt-sidebar-brand" href="#/overview"><img src="${BRAND_MARK}" alt="" width="30" height="30"><span>${esc(brand.product || '.light')}</span></a>
      <div class="lt-sidebar-nav">${nav}</div>
      <div class="lt-sidebar-footer">${esc(brand.attribution || '.light · POWERED BY TRYCORD')}</div>
    </aside>
    <div class="lt-main">
      <header class="lt-topbar">
        <button class="lt-icon-btn lt-sidebar-toggle" id="navToggle" aria-label="Toggle navigation">${ICON.menu}</button>
        <div class="lt-meta"><strong style="color:var(--lt-text)">${esc(brand.product || '.light')}</strong> <span style="margin:0 6px">/</span><span id="crumb">Dashboard</span></div>
        <div class="lt-spacer"></div>
        <div class="lt-search">${ICON.search}<input id="globalSearch" placeholder="Search services" aria-label="Search"></div>
        <button class="lt-icon-btn" data-theme-toggle title="Toggle theme" aria-label="Toggle theme"></button>
        <button class="lt-user-chip" id="userChip" title="${esc(session?.user?.email || '')}"><span class="lt-avatar">${esc(initials(session?.user))}</span><span class="xs" style="color:var(--lt-text-secondary)">${esc(session?.user?.name || session?.user?.email || '')}</span></button>
      </div>
      <div class="lt-content" id="view">${loading()}</div>
    </div>
  </div>`;
  document.dispatchEvent(new CustomEvent('lt:theme'));
  app.querySelector('#navToggle')?.addEventListener('click', () => app.querySelector('#sidebar')?.classList.toggle('open'));
  app.querySelector('#userChip')?.addEventListener('click', async () => {
    if (await confirmDialog('Sign out', 'Sign out of your workspace?', 'Sign out')) { try { await api.logout(); } catch {} api.setToken(''); session = null; renderAuth('login'); }
  });
}
function initials(u) { const s = (u?.name || u?.email || '?').trim(); return (s.split(/[\s@]/)[0][0] || '?').toUpperCase(); }

function setActive(view) {
  app.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === view));
  const item = NAV.flatMap((g) => g.items).find((i) => i.v === view);
  const crumb = app.querySelector('#crumb'); if (crumb) crumb.textContent = item?.label || 'Dashboard';
}

/* ============================ VIEWS ============================ */
async function viewOverview(root) {
  root.innerHTML = loading();
  try {
    const [stats, inst] = await Promise.all([api.stats().catch(() => ({})), api.instances().catch(() => ({ instances: [] }))]);
    const list = inst.instances || [];
    const running = list.filter((i) => i.status === 'running').length;
    root.innerHTML = `
      <div class="lt-page-header"><div><h1 class="lt-page-title">Dashboard</h1><p class="lt-page-subtitle">Welcome back, ${esc(session?.user?.name || 'there')}. Here's your workspace.</p></div>
        <div class="lt-page-actions"><a class="lt-btn lt-btn-primary" href="#/market">Deploy a service</a></div></div>
      <div class="lt-kpis">
        <div class="lt-card"><div class="lt-kpi-label">Services</div><div class="lt-kpi">${fmtNum(list.length)}</div></div>
        <div class="lt-card"><div class="lt-kpi-label">Running</div><div class="lt-kpi">${fmtNum(running)}</div></div>
        <div class="lt-card"><div class="lt-kpi-label">CPU allocated</div><div class="lt-kpi">${fmtNum(list.reduce((a, i) => a + (i.cpuCores || 0), 0))}</div></div>
        <div class="lt-card"><div class="lt-kpi-label">RAM allocated</div><div class="lt-kpi">${fmtBytes(list.reduce((a, i) => a + (i.memoryMb || 0) * 1048576, 0))}</div></div>
      </div>
      <div class="lt-card" style="margin-top:16px">
        <div class="lt-card-header"><h3>Services</h3><a class="lt-btn lt-btn-ghost lt-btn-sm" href="#/servers">View all</a></div>
        <div class="lt-card-body" style="padding:0">${list.length ? servicesTable(list.slice(0, 6)) : emptyState('No services yet', 'Deploy your first service from the marketplace.', `<a class="lt-btn lt-btn-primary" href="#/market" style="margin-top:8px">Browse marketplace</a>`)}</div>
      </div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

function servicesTable(list) {
  return `<div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Name</th><th>Status</th><th>Resources</th><th>Created</th></tr></thead><tbody>${list.map((i) => `
    <tr><td class="lt-td-strong"><a href="#/servers/${esc(i.id)}">${esc(i.name)}</a><div class="lt-meta lt-td-mono">${esc(i.environmentId || i.category || '')}</div></td>
    <td>${badge(i.status)}</td><td class="lt-meta">${esc(i.cpuCores || 1)} vCPU · ${fmtBytes((i.memoryMb || 0) * 1048576)} · ${esc(i.diskGb || 0)} GB</td>
    <td class="lt-meta">${fmtTime(i.createdAt || i.created_at)}</td></tr>`).join('')}</tbody></table></div>`;
}

async function viewServers(root, param) {
  if (param) return viewServerDetail(root, param);
  root.innerHTML = loading();
  try {
    const { instances = [] } = await api.instances();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">All services</h1><p class="lt-page-subtitle">${instances.length} service${instances.length === 1 ? '' : 's'} in your workspace.</p></div>
      <div class="lt-page-actions"><a class="lt-btn lt-btn-primary" href="#/market">Deploy</a></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${instances.length ? servicesTable(instances) : emptyState('No services yet', 'Deploy your first service from the marketplace.', `<a class="lt-btn lt-btn-primary" href="#/market" style="margin-top:8px">Browse marketplace</a>`)}</div></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewServerDetail(root, id) {
  root.innerHTML = loading();
  try {
    const { instance: i } = await api.instance(id);
    const logs = await api.logs(id, 100).catch(() => ({ logs: [] }));
    const lines = (logs.logs || []).map((l) => `${esc(l.message || l)}`).join('\n');
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">${esc(i.name)}</h1><p class="lt-page-subtitle lt-td-mono">${esc(i.environmentId || '')}</p></div>
      <div class="lt-page-actions">${badge(i.status)}
        <button class="lt-btn lt-btn-secondary lt-btn-sm" data-act="restart">Restart</button>
        <button class="lt-btn lt-btn-secondary lt-btn-sm" data-act="stop">Stop</button>
        <button class="lt-btn lt-btn-secondary lt-btn-sm" data-act="start">Start</button>
        <button class="lt-btn lt-btn-danger lt-btn-sm" data-act="delete">Delete</button></div></div>
      <div class="lt-grid lt-grid-2">
        <div class="lt-card lt-card-pad"><div class="lt-kpi-label">Resources</div><p class="mt-2">${esc(i.cpuCores || 1)} vCPU · ${fmtBytes((i.memoryMb || 0) * 1048576)} RAM · ${esc(i.diskGb || 0)} GB disk</p><div class="lt-kpi-label mt-4">Health</div><p class="mt-2">${badge(i.healthStatus || 'unknown')}</p></div>
        <div class="lt-card lt-card-pad"><div class="lt-kpi-label">Connectivity</div><p class="mt-2 lt-mono">${(i.ports || []).length ? esc(JSON.stringify(i.ports)) : 'No published ports'}</p><div class="lt-kpi-label mt-4">Node</div><p class="mt-2 lt-mono">${esc(i.node_id || i.nodeId || '—')}</p></div>
      </div>
      <div class="lt-card" style="margin-top:16px"><div class="lt-card-header"><h3>Recent logs</h3></div><div class="lt-console"><div class="lt-console-body">${lines || 'No logs yet.'}</div></div></div>`;
    root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async () => {
      const act = b.dataset.act;
      try {
        if (act === 'delete') { if (!(await confirmDialog('Delete service', `Delete ${i.name}? This cannot be undone.`, 'Delete'))) return; await api.deleteInstance(id); toast('Service deleted', 'success'); location.hash = '#/servers'; return; }
        await api.action(id, act); toast(`Sent ${act}`, 'success'); viewServerDetail(root, id);
      } catch (e) { toast(e.message, 'error'); }
    }));
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewMarket(root) {
  root.innerHTML = loading();
  try {
    const { products = [] } = await api.products();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Marketplace</h1><p class="lt-page-subtitle">Deploy a real hosted service. Pick a product and plan.</p></div></div>
      <div class="lt-product-grid">${products.length ? products.map((p) => `<a class="lt-product" href="/checkout?product=${encodeURIComponent(p.slug || p.id)}"><span class="cat">${esc(p.category || 'Hosting')}</span><h3>${esc(p.name)}</h3><p>${esc(p.shortDescription || '')}</p><span class="lt-link">Choose plan</span></a>`).join('') : emptyState('No products', 'Products are being prepared.')}</div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewDomains(root) {
  root.innerHTML = loading();
  try {
    const { domains = [] } = await api.domains();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Domains</h1><p class="lt-page-subtitle">Custom domains attached to your services.</p></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${domains.length ? `<div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Domain</th><th>Status</th><th>SSL</th></tr></thead><tbody>${domains.map((d) => `<tr><td class="lt-td-strong">${esc(d.domain)}</td><td>${badge(d.verified ? 'verified' : 'pending')}</td><td>${esc(d.ssl_status || d.sslStatus || '—')}</td></tr>`).join('')}</tbody></table></div>` : emptyState('No domains', 'Add a custom domain to a service.')}</div></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewBackups(root) {
  root.innerHTML = loading();
  try {
    const { backups = [] } = await api.backupsAll();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Backups</h1><p class="lt-page-subtitle">Snapshots across your services. Host paths are never exposed.</p></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${backups.length ? `<div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Name</th><th>Service</th><th>Created</th></tr></thead><tbody>${backups.map((b) => `<tr><td class="lt-td-strong">${esc(b.name)}</td><td>${esc(b.instance_id || b.instanceId || '—')}</td><td class="lt-meta">${fmtTime(b.created_at || b.createdAt)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('No backups', 'Create a backup from a service.')}</div></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewOrders(root) {
  root.innerHTML = loading();
  try {
    const { orders = [] } = await api.orders();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Orders</h1><p class="lt-page-subtitle">Purchases and provisioning status.</p></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${orders.length ? `<div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Order</th><th>Status</th><th>Total</th><th>Date</th></tr></thead><tbody>${orders.map((o) => `<tr><td class="lt-td-strong lt-td-mono">${esc(o.id)}</td><td>${badge(o.status)}</td><td>${fmtMoney(o.totalCents || o.total_cents || 0, o.currency || 'USD')}</td><td class="lt-meta">${fmtTime(o.createdAt || o.created_at)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('No orders', 'Orders appear here after checkout.')}</div></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewBilling(root) {
  root.innerHTML = loading();
  try {
    const sub = await api.subscription().catch(() => ({}));
    const plan = sub.subscription || sub || {};
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Billing &amp; plans</h1><p class="lt-page-subtitle">Your current plan and allocation.</p></div></div>
      <div class="lt-card lt-card-pad"><div class="lt-kpi-label">Current plan</div><div class="lt-kpi mt-2">${esc(capitalize(plan.planId || plan.plan_id || 'Free'))}</div>
      <p class="muted mt-4 small">Resources are granted by your plan. Pricing is always resolved on the server.</p></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewNotifications(root) {
  root.innerHTML = loading();
  try {
    const { notifications = [] } = await api.notifications(50);
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Notifications</h1></div><div class="lt-page-actions"><button class="lt-btn lt-btn-secondary lt-btn-sm" id="markAll">Mark all read</button></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${notifications.length ? notifications.map((n) => `<div class="lt-list-row" style="padding:13px 16px"><span class="lt-dot ${n.read ? 'lt-dot-neutral' : 'lt-dot-info'}"></span><div><div style="font-weight:600">${esc(n.title)}</div><div class="muted small">${esc(n.message || '')}</div></div><span class="lt-spacer"></span><span class="lt-meta">${fmtAgo(n.createdAt || n.created_at)}</span></div>`).join('') : emptyState('No notifications', 'You are all caught up.')}</div></div>`;
    root.querySelector('#markAll')?.addEventListener('click', async () => { try { await api.markAllNotificationsRead(); toast('Marked all read', 'success'); viewNotifications(root); } catch (e) { toast(e.message, 'error'); } });
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewSupport(root) {
  root.innerHTML = loading();
  try {
    const { tickets = [] } = await api.tickets();
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Support</h1><p class="lt-page-subtitle">Threaded tickets with your workspace.</p></div><div class="lt-page-actions"><button class="lt-btn lt-btn-primary lt-btn-sm" id="newTicket">New ticket</button></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${tickets.length ? `<div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Subject</th><th>Status</th><th>Updated</th></tr></thead><tbody>${tickets.map((t) => `<tr><td class="lt-td-strong">${esc(t.subject)}</td><td>${badge(t.status)}</td><td class="lt-meta">${fmtAgo(t.updatedAt || t.updated_at)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('No tickets', 'Open a ticket if you need help.')}</div></div>`;
    root.querySelector('#newTicket')?.addEventListener('click', async () => {
      const d = await modal('New support ticket', field('Subject', 'subject', 'text', '', 'required') + field('Message', 'message', 'text', '', 'required') , { confirm: 'Open ticket' });
      if (!d) return; try { await api.createTicket({ subject: d.subject, message: d.message, category: 'technical' }); toast('Ticket opened', 'success'); viewSupport(root); } catch (e) { toast(e.message, 'error'); }
    });
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewActivity(root) {
  root.innerHTML = loading();
  try {
    const data = await api.notifications(50).catch(() => ({ notifications: [] }));
    const list = data.notifications || [];
    root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Activity</h1><p class="lt-page-subtitle">Recent events in your workspace.</p></div></div>
      <div class="lt-card"><div class="lt-card-body" style="padding:0">${list.length ? list.map((n) => `<div class="lt-list-row" style="padding:13px 16px"><span class="lt-dot lt-dot-info"></span><div><div style="font-weight:600">${esc(n.title)}</div><div class="muted small">${esc(n.message || '')}</div></div><span class="lt-spacer"></span><span class="lt-meta">${fmtAgo(n.createdAt || n.created_at)}</span></div>`).join('') : emptyState('No activity', 'Activity will appear here.')}</div></div>`;
  } catch (e) { root.innerHTML = errState(e); }
}

async function viewSettings(root) {
  root.innerHTML = `<div class="lt-page-header"><div><h1 class="lt-page-title">Profile &amp; preferences</h1></div></div>
    <div class="lt-card lt-card-pad" style="max-width:520px">
      <div class="lt-field"><label>Email</label><input class="lt-input" value="${esc(session?.user?.email || '')}" disabled></div>
      <div class="lt-field"><label>Name</label><input class="lt-input" id="setName" value="${esc(session?.user?.name || '')}"></div>
      <div class="lt-field"><label>Theme</label><select class="lt-select" id="setTheme"><option value="system">System</option><option value="dark">Dark</option><option value="light">Light</option><option value="high-contrast">High contrast</option></select></div>
      <button class="lt-btn lt-btn-primary" id="saveSettings">Save changes</button>
    </div>`;
  const themeSel = root.querySelector('#setTheme'); if (themeSel) themeSel.value = window.__LT_THEME__?.get() || 'system';
  root.querySelector('#saveSettings')?.addEventListener('click', async () => {
    try { await api.updateProfile({ name: root.querySelector('#setName').value }); window.__LT_THEME__?.set(root.querySelector('#setTheme').value); toast('Saved', 'success'); }
    catch (e) { toast(e.message, 'error'); }
  });
}

const VIEWS = {
  overview: viewOverview, activity: viewActivity, notifications: viewNotifications,
  market: viewMarket, servers: viewServers, domains: viewDomains, backups: viewBackups,
  orders: viewOrders, billing: viewBilling, support: viewSupport, settings: viewSettings,
};

/* ---------------- router ---------------- */
async function navigate() {
  const hash = (location.hash || '#/overview').replace(/^#\/?/, '');
  const [view, param] = hash.split('/');
  const name = view || 'overview';
  currentView = name;
  const root = app.querySelector('#view');
  if (!root) return;
  setActive(name);
  const fn = VIEWS[name] || viewOverview;
  await fn(root, param);
}

window.addEventListener('hashchange', navigate);
window.addEventListener('lt:unauthorized', () => { if (session) { session = null; renderAuth('login'); } });

/* ---------------- boot ---------------- */
async function boot() {
  try { brand = await api.branding().catch(() => ({})); } catch { brand = {}; }
  const token = api.token();
  const hashMode = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
  const pathMode = location.pathname.replace(/\/$/, '').endsWith('register') ? 'register' : 'login';
  const mode = hashMode === 'register' || hashMode === 'login' ? hashMode : pathMode;
  if (!token) { renderAuth(mode === 'register' ? 'register' : 'login'); return; }
  try {
    session = await api.me();
    renderShell();
    if (!location.hash || location.hash === '#') location.hash = '#/overview';
    navigate();
  } catch { api.setToken(''); renderAuth('login'); }
}

boot();
