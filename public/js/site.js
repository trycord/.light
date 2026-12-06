// Marketing site interactivity: mobile nav, theme toggle wiring, and optional
// progressive enhancement of live catalogue/pricing data. The page is fully
// usable and readable without JavaScript.
import api from './api.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- mobile navigation ---------- */
function initNav() {
  const toggle = $('[data-nav-toggle]');
  const nav = $('[data-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (e) => { if (e.target.tagName === 'A') nav.classList.remove('open'); });
  }
  // mark current page
  const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  $$('.lt-nav a').forEach((a) => {
    const href = (a.getAttribute('href') || '').replace(/\.html$/, '').replace(/\/$/, '');
    if (href && here === href) a.setAttribute('aria-current', 'page');
  });
}

/* ---------- optional live data ---------- */
async function hydrateCatalogue() {
  const grid = $('[data-catalogue]');
  if (!grid) return;
  try {
    const { products = [] } = await api.products();
    if (!products.length) return;
    const fromAttr = grid.getAttribute('data-catalogue') || '';
    const fromPath = (location.pathname.split('/hosting/')[1] || '').replace(/\/$/, '');
    const category = fromAttr || fromPath || '';
    const list = category ? products.filter((p) => (p.category || '').toLowerCase() === category.toLowerCase()) : products;
    if (!list.length) return;
    grid.innerHTML = list.map(renderProduct).join('');
  } catch { /* keep server-rendered fallback */ }
}

function renderProduct(p) {
  const name = esc(p.name || '');
  const slug = esc(p.slug || p.id || '');
  const desc = esc(p.shortDescription || p.description || '');
  const cat = esc(p.category || 'Hosting');
  return `<a class="lt-product" href="/product/${slug}">
    <span class="cat">${cat}</span>
    <h3>${name}</h3>
    <p>${desc}</p>
    <span class="lt-link">View plans</span>
  </a>`;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- year ---------- */
function setYear() {
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

function boot() {
  initNav();
  setYear();
  hydrateCatalogue();
}
