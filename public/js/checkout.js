// Checkout: create a real order via the server-authoritative API. No faked paid states.
import api from './api.js';
import { esc, fmtMoney } from './dom.js';

const root = document.getElementById('checkout');
const params = new URLSearchParams(location.search);
const product = params.get('product') || params.get('productId') || params.get('id') || '';
const plan = params.get('plan') || params.get('planId') || 'free';
const pkg = params.get('package') || params.get('packageId') || '';
const pkgVersion = params.get('packageVersion') || '';

function shell(inner) { root.innerHTML = inner; }

async function boot() {
  if (!api.token()) {
    shell(`<p class="muted">Sign in to complete checkout.</p><div class="lt-btn-row mt-4"><a class="lt-btn lt-btn-primary" href="/login">Sign in</a><a class="lt-btn lt-btn-secondary" href="/register">Create account</a></div>`);
    return;
  }
  shell(`<form id="orderForm" class="lt-stack" style="gap:0">
    ${product ? `<div class="lt-field"><label>Product</label><input class="lt-input" value="${esc(product)}" disabled></div>` : `<div class="lt-field"><label for="f-product">Product</label><input class="lt-input" id="f-product" name="productId" placeholder="e.g. node, minecraft, website" required></div>`}
    <div class="lt-field"><label for="f-name">Service name</label><input class="lt-input" id="f-name" name="serviceName" placeholder="my-service" required pattern="[a-zA-Z0-9-_ ]+"></div>
    <div class="lt-field"><label for="f-plan">Plan</label><input class="lt-input" id="f-plan" name="planId" value="${esc(plan)}"></div>
    ${pkg ? `<div class="lt-field"><label>Software</label><input class="lt-input" value="${esc(pkg + (pkgVersion ? ' ' + pkgVersion : ''))}" disabled></div>` : ''}
    <div class="lt-alert lt-alert-error" id="err" role="alert" style="display:none"></div>
    <button class="lt-btn lt-btn-primary lt-btn-block" type="submit" style="margin-top:6px">Place order</button>
    <p class="lt-meta" style="text-align:center">Free plan provisions immediately; paid plans require verified payment or administrator approval.</p>
  </form>`);
  root.querySelector('#orderForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const err = root.querySelector('#err'); err.style.display = 'none';
    const btn = e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Placing order…';
    const body = {
      productId: product || data.productId || 'node',
      planId: data.planId || 'free',
      serviceName: (data.serviceName || '').trim() || 'my-service',
      idempotencyKey: `web-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      ...(pkg ? { packageId: pkg, packageVersion: pkgVersion || undefined } : {}),
    };
    try {
      const r = await api.createOrder(body);
      const order = r.order || {};
      shell(`<h2 style="margin-bottom:8px">Order placed</h2>
        <p class="muted">Order <span class="lt-mono">${esc(order.id)}</span> · ${esc(order.status || '')}</p>
        <div class="lt-row mt-4" style="gap:8px"><strong>Total</strong><span class="lt-spacer"></span><strong>${fmtMoney(order.total || 0, order.currency || 'USD')}</strong></div>
        <p class="lt-meta mt-4">Provisioning starts automatically. Track progress in your dashboard.</p>
        <div class="lt-btn-row mt-6"><a class="lt-btn lt-btn-primary" href="/login#/orders">View orders</a>${order.id ? `<a class="lt-btn lt-btn-secondary" href="/order/${esc(order.id)}">Order details</a>` : ''}</div>`);
    } catch (error) { err.textContent = error.message; err.style.display = 'block'; btn.disabled = false; btn.textContent = 'Place order'; }
  });
}

boot();
