// Small DOM helpers shared across every surface. No framework, no build step.

/** Escape a value for safe insertion into HTML text or attributes. */
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const fmtNum = (n) => Number(n || 0).toLocaleString();

export const fmtMoney = (cents, currency = 'USD') =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(Number(cents || 0) / 100);

export const fmtBytes = (bytes) => {
  const b = Number(bytes || 0);
  if (b >= 1073741824) return (b / 1073741824).toFixed(1) + ' GB';
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(1) + ' KB';
  return b + ' B';
};

export const fmtTime = (ts) => (ts ? new Date(ts).toLocaleString() : '—');

export const fmtAgo = (ts) => {
  if (!ts) return 'never';
  const s = Math.floor((Date.now() - Number(ts)) / 1000);
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
};

export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + String(s).slice(1) : '');

/** Keep Tab focus inside a dialog. */
export function trapFocus(container, event) {
  if (event.key !== 'Tab' || !container) return;
  const focusable = [...container.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )].filter((el) => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

/** Minimal inline SVG area chart, inherits theme tokens. */
export function sparkline(values = [], { width = 320, height = 64, color = 'var(--lt-ember-500)', max = 100 } = {}) {
  const data = (values || []).map((v) => Math.max(0, Number(v) || 0));
  if (data.length < 2) return `<div class="lt-meta">Collecting data…</div>`;
  const peak = max || Math.max(1, ...data);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - (Math.min(v, peak) / peak) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${pts.join(' L ')}`;
  const area = `${line} L ${width},${height} L 0,${height} Z`;
  const gid = `g${Math.random().toString(36).slice(2, 8)}`;
  return `<svg class="lt-spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="usage over time" style="width:100%;height:40px">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.32"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
  </svg>`;
}
