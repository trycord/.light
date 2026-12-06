// .light / Shade — universal execution backend abstraction.
// All infrastructure operations go through this module. The control plane and
// workload code never touch Docker APIs directly. Docker is the first backend.
import Docker from 'dockerode';
import fs from 'fs';

// Mirror agent/docker.js#dockerOptions locally to avoid a circular import.
function dockerOptions(host) {
  const value = String(host || '').trim();
  if (/^tcp:\/\//i.test(value)) {
    const url = new URL(value);
    return { protocol: 'http', host: url.hostname, port: Number(url.port) || 2375 };
  }
  if (/^npipe:\/\//i.test(value)) return { socketPath: decodeURIComponent(value.replace(/^npipe:\/\//i, '')) };
  if (/^unix:\/\//i.test(value)) return { socketPath: decodeURIComponent(value.replace(/^unix:\/\//i, '')) };
  return { socketPath: value || '/var/run/docker.sock' };
}

function configuredSocket() {
  return process.env.SHADE_DOCKER_HOST || process.env.DOCKER_HOST || '/var/run/docker.sock';
}

const docker = new Docker(dockerOptions(configuredSocket()));

// Debounce: don't re-attempt a missing socket on every tick / log spam.
const RETRY_BACKOFF_MS = parseInt(process.env.SHADE_BACKEND_RETRY_MS || '15000', 10) || 15000;
let state = { connected: false, lastError: '', lastCheck: 0, checkedAt: 0, lastLogged: '', lastLoggedAt: 0 };

function socketPathOf(socket) {
  const v = String(socket || '');
  if (v.startsWith('unix://')) return decodeURIComponent(v.replace(/^unix:\/\//, ''));
  if (v.startsWith('npipe://')) return null; // named pipe; can't stat
  if (v.startsWith('tcp://')) return null;
  return v || '/var/run/docker.sock';
}

export function backendInfo() {
  return {
    type: 'docker',
    connected: state.connected,
    healthy: state.connected,
    lastError: state.lastError || undefined,
    socket: configuredSocket(),
    checkedAt: state.checkedAt || undefined,
  };
}

/** Verify connectivity and permission to the configured backend. Precise, honest errors. */
export async function checkBackend() {
  state.checkedAt = Date.now();
  const socket = configuredSocket();
  const sockPath = socketPathOf(socket);
  if (sockPath && !fs.existsSync(sockPath)) {
    state.connected = false;
    state.lastError = `backend_unavailable: socket not found at ${sockPath}`;
    return { ok: false, error: state.lastError, code: 'backend_unavailable' };
  }
  try {
    await docker.ping();
    await docker.info();
    const was = state.connected;
    state.connected = true; state.lastError = ''; state.lastCheck = Date.now();
    if (!was) logOnce('backend connected');
    return { ok: true };
  } catch (error) {
    const code = error.code === 'ENOENT' || /ENOENT/.test(error.message || '') ? 'backend_unavailable'
      : error.statusCode === 403 ? 'backend_permission_denied' : 'backend_error';
    state.connected = false;
    state.lastError = `${code}: ${error.message}`;
    logOnce(`backend unavailable: ${state.lastError}`);
    return { ok: false, error: state.lastError, code };
  }
}

function logOnce(message) {
  const now = Date.now();
  if (message === state.lastLogged && now - state.lastLoggedAt < RETRY_BACKOFF_MS) return;
  state.lastLogged = message; state.lastLoggedAt = now;
  console.warn('[shade]', message);
}

/** Single entry point for all Docker access; retries on transient failure. */
export function getDocker() { return docker; }

export async function withBackend(fn, { retries = 2 } = {}) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (!state.connected && attempt === 0) await checkBackend();
      const result = await fn(docker);
      state.connected = true; state.lastError = '';
      return result;
    } catch (error) {
      last = error;
      const transient = /ECONNRESET|ECONNREFUSED|ENOENT|socket hang up|connect ENOENT/.test(error.message || '') || (error.statusCode || 0) >= 500;
      state.connected = false; state.lastError = error.message;
      if (!transient || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      await checkBackend();
    }
  }
  const code = /ENOENT/.test(last?.message || '') ? 'backend_unavailable' : 'backend_error';
  throw Object.assign(new Error(`${code}: ${last?.message || 'backend failure'}`), { status: 503, code, backend: true });
}

/** Start periodic backend health checks. Exposed to /health and heartbeats. */
export function startBackendMonitor(intervalMs = 15000) {
  checkBackend().catch(() => {});
  return setInterval(() => { checkBackend().catch(() => {}); }, intervalMs);
}
