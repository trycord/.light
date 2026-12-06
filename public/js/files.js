// Standalone file manager for a service. Uses the shared API + system.
import api from './api.js';
import { esc, fmtBytes, trapFocus } from './dom.js';

const root = document.getElementById('file-app');
let instanceId = null;
let cwd = '/';

function instanceFromLocation() {
  const q = new URLSearchParams(location.search);
  return q.get('instance') || q.get('id') || (location.hash.match(/#\/files\/([^/]+)/) || [])[1] || null;
}

async function boot() {
  if (!api.token()) { root.innerHTML = `<p class="muted">Sign in to manage files.</p><a class="lt-btn lt-btn-primary" href="/login">Sign in</a>`; return; }
  instanceId = instanceFromLocation();
  if (!instanceId) {
    try {
      const { instances = [] } = await api.instances();
      if (instances.length === 1) instanceId = instances[0].id;
      else if (instances.length) {
        root.innerHTML = `<div class="lt-field"><label>Service</label><select class="lt-select" id="pick">${instances.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('')}</select></div><button class="lt-btn lt-btn-primary" id="go">Open</button>`;
        root.querySelector('#go').addEventListener('click', () => { instanceId = root.querySelector('#pick').value; render(); });
        return;
      } else { root.innerHTML = `<p class="muted">No services to manage.</p>`; return; }
    } catch (e) { root.innerHTML = `<div class="lt-alert lt-alert-error">${esc(e.message)}</div>`; return; }
  }
  render();
}

async function render() {
  root.innerHTML = `<div class="lt-loading"><span class="lt-spinner"></span>Loading…</div>`;
  try {
    const data = await api.files(instanceId, cwd);
    const entries = data.files || data.entries || [];
    root.innerHTML = `
      <div class="lt-row" style="margin-bottom:12px;flex-wrap:wrap"><button class="lt-btn lt-btn-secondary lt-btn-sm" id="up">Up</button><span class="lt-mono muted">${esc(cwd)}</span></div>
      <div class="lt-table-wrap"><table class="lt-table"><thead><tr><th>Name</th><th>Type</th><th>Size</th></tr></thead><tbody>${entries.length ? entries.map((f) => {
        const name = esc(f.name || f.path || ''); const dir = f.type === 'directory' || f.directory || f.isDirectory;
        return `<tr><td class="lt-td-strong">${dir ? `<a href="#" data-dir="${name}">${name}/</a>` : name}</td><td>${dir ? 'Folder' : 'File'}</td><td>${fmtBytes(f.size || 0)}</td></tr>`;
      }).join('') : `<tr><td colspan="3" class="muted">Empty</td></tr>`}</tbody></table></div>`;
    root.querySelector('#up')?.addEventListener('click', () => { cwd = parentPath(cwd); render(); });
    root.querySelectorAll('[data-dir]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); cwd = joinPath(cwd, a.dataset.dir); render(); }));
  } catch (e) { root.innerHTML = `<div class="lt-alert lt-alert-error">${esc(e.message)}</div>`; }
}

const joinPath = (base, name) => (base.endsWith('/') ? base + name : base + '/' + name).replace(/\/+/g, '/');
const parentPath = (p) => { const parts = p.split('/').filter(Boolean); parts.pop(); return '/' + parts.join('/'); };

boot();
