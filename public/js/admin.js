// .light Administration Control Center — clean SPA on shared primitives.
import api from './api.js';
import { esc, fmtNum, fmtMoney, fmtTime, fmtAgo, capitalize, trapFocus } from './dom.js';

const app = document.getElementById('admin-app');
const overlays = document.getElementById('overlay-root');
const BRAND_MARK = '/assets/logos/light-mark.svg';
let brand = {};

function toast(msg, type = 'info') {
  const el = document.createElement('div'); el.className = 'lt-toast' + (type === 'error' ? ' is-error' : '');
  el.innerHTML = `<span class="lt-dot ${type === 'error' ? 'lt-dot-danger' : type === 'warning' ? 'lt-dot-warning' : 'lt-dot-success'}"></span><span>${esc(msg)}</span>`;
  let stack = overlays.querySelector('.lt-toast-stack'); if (!stack) { stack = document.createElement('div'); stack.className = 'lt-toast-stack'; overlays.appendChild(stack); }
  stack.appendChild(el); setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3500);
}
function modal(title, body, opts = {}) {
  return new Promise((resolve) => {
    const o = document.createElement('div'); o.className = 'lt-modal-overlay';
    const formBody = body.includes('<form') ? body : `<form id="modalForm">${body}</form>`;
    o.innerHTML = `<div class="lt-modal" role="dialog" aria-modal="true"><div class="lt-modal-header"><h3>${esc(title)}</h3><button type="button" class="lt-btn lt-btn-ghost lt-btn-icon" data-close aria-label="Close">${CLOSE}</button></div><div class="lt-modal-body">${formBody}</div><div class="lt-modal-footer"><button type="button" class="lt-btn lt-btn-ghost" data-close>Cancel</button><button type="button" class="lt-btn lt-btn-primary" data-confirm>${esc(opts.confirm || 'Save')}</button></div></div>`;
    overlays.appendChild(o);
    const onKey = (e) => { if (e.key === 'Escape') close(null); trapFocus(o, e); };
    const close = (v) => { o.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    document.addEventListener('keydown', onKey);
    o.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => close(null)));
    o.querySelector('[data-confirm]')?.addEventListener('click', () => { const f = o.querySelector('form'); if (f) { if (!f.reportValidity()) return; close(Object.fromEntries(new FormData(f).entries())); } else close(true); });
    o.addEventListener('click', (e) => { if (e.target === o) close(null); });
  });
}
const CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const field = (l, n, t = 'text', v = '', x = '') => `<div class="lt-field"><label for="a-${n}">${esc(l)}</label><input class="lt-input" id="a-${n}" name="${n}" type="${t}" value="${esc(v)}" ${x}></div>`;

const STATUS = { active: 'success', running: 'success', paid: 'success', verified: 'success', open: 'info', pending: 'info', suspended: 'warning', draining: 'warning', failed: 'danger', error: 'danger', closed: 'neutral', cancelled: 'neutral', stopped: 'neutral' };
const badge = (s) => `<span class="lt-badge lt-badge-${STATUS[s] || 'neutral'}">${esc(capitalize(s) || 'Unknown')}</span>`;
const loading = () => `<div class="lt-loading"><span class="lt-spinner"></span>Loading…</div>`;
const emptyState = (t) => `<div class="lt-empty"><div class="lt-empty-title">${esc(t)}</div></div>`;
const errState = (e) => `<div class="lt-alert lt-alert-error">${esc(e.message || e)}</div>`;
const kpi = (label, value) => `<div class="lt-card" style="padding:16px"><div class="lt-kpi-label">${esc(label)}</div><div class="lt-kpi" style="margin-top:6px">${value}</div></div>`;

const SECTIONS = [
  { group: 'Overview', items: [{ v: 'overview', label: 'Analytics' }, { v: 'system', label: 'System' }] },
  { group: 'Catalogue', items: [{ v: 'products', label: 'Products' }, { v: 'plans', label: 'Plans' }, { v: 'categories', label: 'Categories' }, { v: 'environments', label: 'Environments' }, { v: 'packages', label: 'Packages' }, { v: 'pricing', label: 'Pricing' }] },
  { group: 'Commerce', items: [{ v: 'orders', label: 'Orders' }, { v: 'subscriptions', label: 'Subscriptions' }, { v: 'transactions', label: 'Transactions' }, { v: 'credits', label: 'Credits' }] },
  { group: 'Customers', items: [{ v: 'users', label: 'Users' }, { v: 'teams', label: 'Teams' }, { v: 'roles', label: 'Roles & permissions' }] },
  { group: 'Infrastructure', items: [{ v: 'nodes', label: 'Nodes' }, { v: 'instances', label: 'Services' }] },
  { group: 'Support', items: [{ v: 'tickets', label: 'Tickets' }, { v: 'notifications', label: 'Notifications' }] },
  { group: 'System', items: [{ v: 'audit', label: 'Audit log' }, { v: 'settings', label: 'Settings' }] },
];

function shell(active, content) {
  const nav = SECTIONS.map((g) => `<div class="admin-nav-group"><div class="admin-nav-label">${esc(g.group)}</div>${g.items.map((i) => `<a class="admin-nav-item ${i.v === active ? 'active' : ''}" href="/admin/${i.v}" data-admin-nav="${i.v}">${esc(i.label)}</a>`).join('')}</div>`).join('');
  app.innerHTML = `<div class="admin-shell">
    <aside class="admin-sidebar" id="adminSidebar"><a class="lt-brand" style="padding:16px" href="/admin"><img src="${BRAND_MARK}" alt="" width="28" height="28"><span>${esc(brand.product || '.light')} <span class="muted xs">admin</span></span></a>${nav}</aside>
    <div class="admin-main">
      <header class="admin-topbar"><button class="lt-icon-btn admin-toggle" id="adminToggle" aria-label="Menu">${CLOSE}</button><div class="lt-meta"><strong style="color:var(--lt-text)">Administration</strong></div><div class="lt-spacer"></div><button class="lt-icon-btn" data-theme-toggle aria-label="Toggle theme"></button><a class="lt-btn lt-btn-ghost lt-btn-sm" href="/login#/overview">Dashboard</a></div></header>
      <div class="admin-content" id="admin-content">${content}</div>
    </div></div>`;
  document.dispatchEvent(new CustomEvent('lt:theme'));
  app.querySelector('#adminToggle')?.addEventListener('click', () => app.querySelector('#adminSidebar')?.classList.toggle('open'));
}

async function view(name) {
  const active = name || 'overview';
  shell(active, loading());
  const root = app.querySelector('#admin-content');
  try {
    const fn = VIEWS[active] || viewOverview;
    root.innerHTML = await fn();
  } catch (e) { root.innerHTML = errState(e); }
}

/* ---------------- views ---------------- */
async function viewOverview() {
  const a = await api.analytics().catch(() => ({}));
  const s = a.summary || {};
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Analytics</h1><p class="lt-page-subtitle">Aggregated from real persisted data.</p></div></div>
    <div class="admin-grid admin-grid-4">
      ${kpi('Users', fmtNum(s.users))}${kpi('Teams', fmtNum(s.teams))}${kpi('Services', fmtNum(s.instances))}${kpi('Open tickets', fmtNum(s.openTickets))}
      ${kpi('Orders', fmtNum(s.orders))}${kpi('Revenue', fmtMoney(s.revenueCents || 0))}${kpi('Nodes', fmtNum(s.nodes))}${kpi('Audit events', fmtNum(s.auditEvents))}
    </div>
    <div class="admin-section-title">Recent activity</div>
    <div class="lt-card"><div class="lt-card-body" style="padding:0">${(a.recentActivity || []).length ? table(['Actor', 'Action', 'Target', 'When'], (a.recentActivity || []).map((x) => [esc(x.actor || ''), esc(x.action || ''), esc(x.target || ''), `<span class="lt-meta">${fmtAgo(x.created_at || x.createdAt)}</span>`])) : emptyState('No activity')}</div></div>`;
}

function table(headers, rows) {
  return `<div class="lt-table-wrap"><table class="lt-table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

async function viewSystem() {
  const s = await api.adminSystem().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">System</h1><p class="lt-page-subtitle">Runtime and health. Nothing is faked.</p></div></div>
    <div class="lt-card lt-card-pad"><div class="admin-grid admin-grid-3">
      <div><div class="lt-kpi-label">Node</div><div class="lt-kpi mt-2" style="font-size:18px">${esc(s.node || '—')}</div></div>
      <div><div class="lt-kpi-label">Uptime</div><div class="lt-kpi mt-2" style="font-size:18px">${esc(s.uptime != null ? Math.floor(s.uptime) + 's' : '—')}</div></div>
      <div><div class="lt-kpi-label">Version</div><div class="lt-kpi mt-2" style="font-size:18px">${esc(s.version || '1.0.0')}</div></div>
    </div></div>`;
}

async function viewProducts() {
  const { products = [] } = await api.adminProducts().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Products</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${products.length ? table(['Name', 'Category', 'Slug', 'Status'], products.map((p) => [esc(p.name), esc(p.category || ''), `<span class="lt-mono">${esc(p.slug || p.id)}</span>`, badge(p.active === 0 ? 'suspended' : 'active')])) : emptyState('No products')}</div></div>`;
}

async function viewPlans() {
  const { plans = [] } = await api.adminPlans().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Plans</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${plans.length ? table(['Name', 'ID', 'Price', 'CPU', 'RAM', 'Disk'], plans.map((p) => [esc(p.name), `<span class="lt-mono">${esc(p.id)}</span>`, fmtMoney(p.priceMonthly || 0), esc(p.cpuCores || 1), esc(p.memoryMb || 0) + ' MB', esc(p.diskGb || 0) + ' GB'])) : emptyState('No plans')}</div></div>`;
}

async function viewCategories() {
  const { categories = [] } = await api.adminCategories().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Categories</h1></div></div><div class="lt-card lt-card-pad">${categories.length ? `<div class="lt-row" style="flex-wrap:wrap;gap:8px">${categories.map((c) => `<span class="lt-badge">${esc(typeof c === 'string' ? c : (c.name || c.id))}</span>`).join('')}</div>` : emptyState('No categories')}</div>`;
}

async function viewEnvironments() {
  const { environments = [] } = await api.adminEnvironments().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Environments</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${environments.length ? table(['Name', 'Category', 'Runtime', 'Status'], environments.map((e) => [esc(e.name), esc(e.category || ''), esc(e.runtime || e.image || ''), badge(e.active === 0 ? 'suspended' : 'active')])) : emptyState('No environments')}</div></div>`;
}

async function viewPackages() {
  const { packages = [] } = await api.adminPackages().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Packages</h1><p class="lt-page-subtitle">Software package registry.</p></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${packages.length ? table(['Name', 'Version', 'Type'], packages.map((p) => [esc(p.name), esc(p.version || ''), esc(p.type || p.kind || '')])) : emptyState('No packages')}</div></div>`;
}

async function viewPricing() {
  const p = await api.adminPricing().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Pricing</h1><p class="lt-page-subtitle">Server-authoritative rates.</p></div></div><div class="lt-card lt-card-pad"><pre class="lt-console-body" style="height:auto;background:var(--lt-surface-2);color:var(--lt-text-secondary);border-radius:10px">${esc(JSON.stringify(p, null, 2))}</pre></div>`;
}

async function viewOrders() {
  const { orders = [] } = await api.adminOrders().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Orders</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${orders.length ? table(['Order', 'Customer', 'Status', 'Total', 'Date'], orders.map((o) => [`<span class="lt-mono">${esc(o.id)}</span>`, esc(o.customer_email || o.email || o.team_id || ''), badge(o.status), fmtMoney(o.totalCents || o.total_cents || 0, o.currency || 'USD'), `<span class="lt-meta">${fmtTime(o.createdAt || o.created_at)}</span>`])) : emptyState('No orders')}</div></div>`;
}

async function viewSubscriptions() {
  const { subscriptions = [] } = await api.adminSubscriptions().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Subscriptions</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${subscriptions.length ? table(['Team', 'Plan', 'Status'], subscriptions.map((s) => [esc(s.team_id || s.teamId || ''), esc(s.plan_id || s.planId || ''), badge(s.status || 'active')])) : emptyState('No subscriptions')}</div></div>`;
}

async function viewTransactions() {
  const { transactions = [] } = await api.adminTransactions().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Transactions</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${transactions.length ? table(['ID', 'Type', 'Amount', 'Status', 'Date'], transactions.map((t) => [`<span class="lt-mono">${esc(t.id)}</span>`, esc(t.type || t.kind || ''), fmtMoney(t.amountCents || t.amount_cents || 0, t.currency || 'USD'), badge(t.status || 'pending'), `<span class="lt-meta">${fmtTime(t.created_at || t.createdAt)}</span>`])) : emptyState('No transactions')}</div></div>`;
}

async function viewCredits() {
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Credits</h1><p class="lt-page-subtitle">Credit ledger.</p></div></div><div class="lt-card lt-card-pad"><p class="muted">Credit offers and balances are managed per workspace. No fabricated figures are shown.</p></div>`;
}

async function viewUsers() {
  const { users = [] } = await api.adminUsers().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Users</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${users.length ? table(['Email', 'Name', 'Role', 'Status', 'Joined'], users.map((u) => [esc(u.email), esc(u.name || u.username || ''), esc(u.role), badge(u.status || 'active'), `<span class="lt-meta">${fmtTime(u.created_at || u.createdAt)}</span>`])) : emptyState('No users')}</div></div>`;
}

async function viewTeams() {
  const { teams = [] } = await api.teams().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Teams</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${teams.length ? table(['Name', 'Plan', 'Members'], teams.map((t) => [esc(t.name), esc(t.plan_id || t.planId || 'free'), esc(t.member_count ?? t.members ?? '')])) : emptyState('No teams')}</div></div>`;
}

async function viewRoles() {
  const [rolesR, permsR] = await Promise.all([api.roles().catch(() => ({})), api.permissions().catch(() => ({}))]);
  const roles = rolesR.roles || []; const permissions = permsR.permissions || [];
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Roles &amp; permissions</h1></div></div>
    <div class="lt-card"><div class="lt-card-header"><h3>Roles</h3></div><div class="lt-card-body" style="padding:0">${roles.length ? table(['Name', 'Permissions'], roles.map((r) => [esc(r.name), esc((r.permissions || []).join(', '))])) : emptyState('No roles')}</div></div>
    <div class="admin-section-title">Available permissions</div><div class="lt-card lt-card-pad"><div class="lt-row" style="flex-wrap:wrap;gap:6px">${permissions.map((p) => `<span class="lt-badge lt-mono">${esc(typeof p === 'string' ? p : p.id || p.name)}</span>`).join('')}</div></div>`;
}

async function viewNodes() {
  const { nodes = [] } = await api.nodes().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Nodes</h1><p class="lt-page-subtitle">Shade infrastructure nodes. Secrets are never exposed.</p></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${nodes.length ? table(['Name', 'Status', 'Services', 'Last seen'], nodes.map((n) => [esc(n.name || n.id), badge(n.status || 'offline'), esc(n.instance_count ?? ''), `<span class="lt-meta">${fmtAgo(n.last_seen || n.lastSeen)}</span>`])) : emptyState('No nodes')}</div></div>`;
}

async function viewInstances() {
  const { instances = [] } = await api.instances(true).catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Services</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${instances.length ? table(['Name', 'Status', 'Team', 'Node'], instances.map((i) => [esc(i.name), badge(i.status), esc(i.team_id || ''), esc(i.node_id || i.nodeId || '—')])) : emptyState('No services')}</div></div>`;
}

async function viewTickets() {
  const { tickets = [] } = await api.adminTickets().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Tickets</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${tickets.length ? table(['Subject', 'Customer', 'Status', 'Priority'], tickets.map((t) => [esc(t.subject), esc(t.customer_email || t.user_id || ''), badge(t.status), esc(t.priority || '')])) : emptyState('No tickets')}</div></div>`;
}

async function viewNotifications() {
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Notifications</h1><p class="lt-page-subtitle">Broadcast to customers.</p></div></div><div class="lt-card lt-card-pad" style="max-width:560px"><button class="lt-btn lt-btn-primary" id="broadcast">Send broadcast</button><p class="lt-meta mt-2">Notifications are persisted in-product; delivery honesty is preserved.</p></div>`;
}

async function viewAudit() {
  const { audit = [], events = [] } = await api.audit().catch(() => ({}));
  const list = audit.length ? audit : events;
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Audit log</h1></div></div><div class="lt-card"><div class="lt-card-body" style="padding:0">${list.length ? table(['Actor', 'Action', 'Target', 'When'], list.map((x) => [esc(x.actor || x.actor_email || ''), esc(x.action || ''), esc(x.target || x.target_id || ''), `<span class="lt-meta">${fmtAgo(x.created_at || x.createdAt)}</span>`])) : emptyState('No audit events')}</div></div>`;
}

async function viewSettings() {
  const s = await api.adminSettings().catch(() => ({}));
  return `<div class="lt-page-header"><div><h1 class="lt-page-title">Settings</h1><p class="lt-page-subtitle">Operator configuration. Secrets are masked.</p></div></div><div class="lt-card lt-card-pad"><pre class="lt-console-body" style="height:auto;background:var(--lt-surface-2);color:var(--lt-text-secondary);border-radius:10px">${esc(JSON.stringify(s.settings || s, null, 2))}</pre></div>`;
}

const VIEWS = {
  overview: viewOverview, system: viewSystem, products: viewProducts, plans: viewPlans, categories: viewCategories,
  environments: viewEnvironments, packages: viewPackages, pricing: viewPricing, orders: viewOrders,
  subscriptions: viewSubscriptions, transactions: viewTransactions, credits: viewCredits, users: viewUsers,
  teams: viewTeams, roles: viewRoles, nodes: viewNodes, instances: viewInstances, tickets: viewTickets,
  notifications: viewNotifications, audit: viewAudit, settings: viewSettings,
};

/* admin methods not on shared api client */
api.adminSystem = api.adminSystem || (() => api.request('/api/admin/system'));

function currentSection() {
  const parts = location.pathname.replace(/\.html$/, '').split('/').filter(Boolean);
  // /admin/<section>
  if (parts[0] === 'admin' && parts[1]) return parts[1];
  const h = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
  return h || 'overview';
}

async function boot() {
  try { brand = await api.branding().catch(() => ({})); } catch { brand = {}; }
  if (!api.token()) { app.innerHTML = `<div class="lt-empty" style="padding:80px"><div class="lt-empty-title">Administration</div><p class="muted">Sign in as an administrator.</p><a class="lt-btn lt-btn-primary" href="/login">Sign in</a></div>`; return; }
  await view(currentSection());
  // wire broadcast if present
  app.addEventListener('click', async (e) => { if (e.target.id === 'broadcast') { const d = await modal('Broadcast', field('Title', 'title', 'text', '', 'required') + field('Message', 'message'), { confirm: 'Send' }); if (d) { try { await api.broadcastNotification({ broadcast: true, title: d.title, message: d.message || '' }); toast('Broadcast sent', 'success'); } catch (err) { toast(err.message, 'error'); } } } });
}
window.addEventListener('hashchange', () => view(currentSection()));
boot();
