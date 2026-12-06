// Theme controller: system | dark | light | high-contrast. Persisted locally,
// and mirrored to the account when signed in. No external calls required to paint.
const KEY = 'lt_theme_mode';
const VALID = new Set(['system', 'dark', 'light', 'high-contrast']);

function systemPrefersLight() {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
}
function resolve(mode) {
  if (mode === 'light' || mode === 'dark' || mode === 'high-contrast') return mode;
  return systemPrefersLight() ? 'light' : 'dark';
}

export function getThemeMode() {
  const m = localStorage.getItem(KEY) || 'system';
  return VALID.has(m) ? m : 'system';
}

export function applyTheme(mode) {
  const resolved = resolve(mode);
  const root = document.documentElement;
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-theme-mode', VALID.has(mode) ? mode : 'system');
  root.style.colorScheme = resolved === 'light' ? 'light' : 'dark';
  document.dispatchEvent(new CustomEvent('lt:theme', { detail: { mode, resolved } }));
}

export function setTheme(mode) {
  const value = VALID.has(mode) ? mode : 'system';
  try { localStorage.setItem(KEY, value); } catch { /* storage unavailable */ }
  applyTheme(value);
  try {
    const token = localStorage.getItem('lt_token');
    if (token) {
      fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ theme: value === 'system' ? 'dark' : value === 'light' ? 'light' : 'dark' }),
      }).catch(() => {});
    }
  } catch { /* ignore */ }
}

// Toggle simple dark/light.
export function toggleTheme() {
  const resolved = resolve(getThemeMode());
  setTheme(resolved === 'light' ? 'dark' : 'light');
}

/* ---------- tiny inline icons for the toggle (no icon font, no emoji) ----- */
const SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function paintToggles() {
  const resolved = resolve(getThemeMode());
  const next = resolved === 'light' ? 'dark' : 'light';
  document.querySelectorAll('[data-theme-toggle]').forEach((el) => {
    el.innerHTML = resolved === 'light' ? MOON : SUN;
    el.setAttribute('aria-label', `Switch to ${next} theme`);
    el.setAttribute('title', `${next === 'light' ? 'Light' : 'Dark'} theme`);
  });
}

/* ---------- init ---------- */
applyTheme(getThemeMode());
if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getThemeMode() === 'system') applyTheme('system');
  });
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-theme-toggle]');
  if (!el) return;
  event.preventDefault();
  toggleTheme();
});
document.addEventListener('lt:theme', paintToggles);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintToggles);
else paintToggles();

window.__LT_THEME__ = { get: getThemeMode, set: setTheme, apply: applyTheme, toggle: toggleTheme };
