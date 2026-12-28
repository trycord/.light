import http from 'http';
import fs from 'fs';
import path from 'path';
import net from 'net';
import dns from 'dns/promises';

// Block SSRF: only public IPs are reachable from customer-supplied mod URLs.
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0 || p[0] >= 224 ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) ||
      (p[0] === 169 && p[1] === 254) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127);
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
  }
  return true;
}
async function isPublicUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    if (net.isIP(url.hostname)) return !isPrivateIp(url.hostname);
    const records = await dns.lookup(url.hostname, { all: true });
    return records.length > 0 && records.every((r) => !isPrivateIp(r.address));
  } catch { return false; }
}
import config from './config.js';
import { hostMetrics, createInstance, startInstance, stopInstance, restartInstance, suspendInstance, resumeInstance, removeInstance, reinstallInstance, execCommand, minecraftCommand, deployImage, containerStatus, containerStats, followLogs, ensureDirs, containerName, containerHealth, startTunnelConnector, stopTunnelConnector } from './docker.js';
import { listFiles, readFile, writeFile, writeBinary, fileOperation, storageUsage, createBackup, restoreBackup } from './files.js';
import { installSteamGame, isSteamGame, resolveGame } from './games.js';
import { detectProject, installDependencies, verifyNodeModules } from './dependencies.js';
import { backendInfo, startBackendMonitor } from './backend.js';
import { buildSource, cloneRepository, validateBuildSpec } from './build.js';

const CONTROL = config.controlUrl.replace(/\/$/, '');
const HEADERS = { 'Content-Type': 'application/json', 'x-node-token': config.nodeToken || '' };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; if (data.length > 16 * 1024 * 1024) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (error) { reject(error); } });
    req.on('error', reject);
  });
}

function send(res, code, object) {
  const body = JSON.stringify(object);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(path, body, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(CONTROL + path, { method: 'POST', headers: HEADERS, body: JSON.stringify(body) });
      if (!response.ok) throw new Error(`${path} responded ${response.status}`);
      return response.json().catch(() => ({}));
    } catch (error) { lastError = error; if (attempt < retries) await sleep(300 * (attempt + 1)); }
  }
  throw lastError;
}

let consecutiveHeartbeatFailures = 0;
let consecutiveHealthReportFailures = 0;
async function heartbeat() {
  try {
    const metrics = await hostMetrics();
    await post('/api/agent/heartbeat', { version: '1.0.0', ...metrics });
    await post('/api/agent/health', { ok: true, docker: true });
    consecutiveHeartbeatFailures = 0;
  } catch (error) {
    consecutiveHeartbeatFailures++;
    // Avoid log spam: emit on first failure then periodically, not every tick.
    if (consecutiveHeartbeatFailures === 1 || consecutiveHeartbeatFailures % 10 === 0) {
      console.error(`[agent] heartbeat failed (${consecutiveHeartbeatFailures}):`, error.message);
    }
    // Only report unhealthy after sustained failure (control plane may be restarting).
    if (consecutiveHeartbeatFailures >= 3) {
      try { await post('/api/agent/health', { ok: false }); } catch { /* ignore */ }
    }
  }
}

async function reportHealth() {
  try {
    const response = await fetch(CONTROL + '/api/agent/instances', { headers: HEADERS });
    if (!response.ok) return;
    const list = (await response.json()).instances || [];
    const reports = await Promise.all(list.map(async (i) => ({ instanceId: i.id, ...(await containerHealth(i.id)) })));
    await post('/api/agent/instances/health', { instances: reports }); consecutiveHealthReportFailures = 0;
  } catch (error) { consecutiveHealthReportFailures++; if (consecutiveHealthReportFailures === 1 || consecutiveHealthReportFailures % 10 === 0) console.error('[agent] health report failed:', error.message); }
}

async function reportResult(commandId, result, status) {
  try { await post(`/api/agent/commands/${commandId}/result`, { ok: result?.ok !== false && !result?.error, result, status }); }
  catch (error) { console.error('[agent] result report failed:', error.message); }
}

const streaming = new Set();

async function execute(command) {
  const payload = command.payload || {};
  switch (command.type) {
    case 'tunnel.start': return startTunnelConnector(payload);
    case 'tunnel.stop': return stopTunnelConnector(payload);

    case 'instance.reprovision': {
      // Remove the previous container (if any) then recreate with the same
      // persistent volume paths. This is idempotent and data-preserving.
      await removeInstance(command.instanceId);
      return createInstance({ ...payload, instanceId: command.instanceId });
    }
    case 'instance.create': {
      const result = await createInstance({ ...payload, instanceId: command.instanceId });
      // If this is a Steam game, install it into the persistent volume first.
      if (payload.game && isSteamGame(payload.game, payload.image)) {
        try { await installSteamGame({ ...payload, instanceId: command.instanceId }); }
        catch (error) { return { ...result, warning: 'steam_install_failed', detail: error.message }; }
      }
      return result;
    }
    case 'instance.game.install': return installSteamGame({ ...payload, instanceId: command.instanceId });
    case 'instance.dependencies.inspect': return detectProject(command.instanceId);
    case 'instance.dependencies.install': {
      const detected = detectProject(command.instanceId);
      if (!detected.command) return { ok: false, reason: 'no_dependency_manifest', detail: 'No supported dependency manifest found in /home/container' };
      const result = await installDependencies({ instanceId: command.instanceId, image: payload.image, env: payload.env, command: payload.command || detected.command, packageManager: detected.packageManager });
      if (result.ok && detected.runtime === 'node') result.verification = verifyNodeModules(command.instanceId, detected.declared);
      return result;
    }
    case 'instance.game.info': return resolveGame(payload.game);
    case 'instance.mods.install': {
      const dir = path.join(config.dataRoot, 'instances', String(command.instanceId).replace(/[^A-Za-z0-9_-]/g, ''), 'mods');
      fs.mkdirSync(dir, { recursive: true });
      const results = [];
      for (const mod of (payload.mods || [])) {
        try {
          const url = String(mod.url || '');
          if (!/^https:\/\//.test(url) || !(await isPublicUrl(url))) { results.push({ name: mod.name, ok: false, reason: 'invalid_url' }); continue; }
          const res = await fetch(url);
          if (!res.ok) { results.push({ name: mod.name, ok: false, reason: 'download_' + res.status }); continue; }
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 200 * 1024 * 1024) { results.push({ name: mod.name, ok: false, reason: 'too_large' }); continue; }
          fs.writeFileSync(path.join(dir, String(mod.name).replace(/[^A-Za-z0-9._-]/g, '')), buf);
          results.push({ name: mod.name, ok: true, bytes: buf.length });
        } catch (e) { results.push({ name: mod.name, ok: false, reason: e.message }); }
      }
      return { ok: results.every((r) => r.ok), results, modpackId: payload.modpackId };
    }


    case 'instance.start': return startInstance(command.instanceId, payload.containerId);
    case 'instance.stop': return stopInstance(command.instanceId, payload.containerId);
    case 'instance.restart': return restartInstance(command.instanceId, payload.containerId);
    case 'instance.suspend': return suspendInstance(command.instanceId, payload.containerId);
    case 'instance.resume': return resumeInstance(command.instanceId, payload.containerId);
    case 'instance.remove': return removeInstance(command.instanceId, payload.containerId);
    case 'instance.reinstall': return reinstallInstance(command.instanceId, payload);
    case 'instance.minecraft.command': return minecraftCommand(command.instanceId, payload.command, payload.containerId);
    case 'instance.exec': return execCommand(command.instanceId, payload.command, payload.containerId);
    case 'instance.deploy': {
      if (payload.source === 'git' && payload.repoUrl) {
        const clone = await cloneRepository({ instanceId: command.instanceId, repoUrl: payload.repoUrl, ref: payload.ref, token: payload.token || '' });
        if (!clone.ok) throw new Error('git_clone_failed');
        const spec = validateBuildSpec({ runtime: payload.runtime || 'node', version: payload.version || '22', installCommand: payload.installCommand, buildCommand: payload.buildCommand });
        const built = await buildSource({ instanceId: command.instanceId, source: 'git', ...spec });
        if (!built.ok) throw new Error('build_failed: ' + built.logs.slice(-500));
        return { ok: true, source: 'git', commitSha: payload.commitSha || '', image: built.image, logs: built.logs.slice(-1000) };
      }
      return deployImage(command.instanceId, payload);
    }
    case 'instance.status': return containerStatus(command.instanceId);
    case 'instance.stats': return (await containerStats(command.instanceId, payload.containerId)) || {};
    case 'instance.files.list': return listFiles(command.instanceId, payload.path || '/');
    case 'instance.files.read': return readFile(command.instanceId, payload.path);
    case 'instance.files.write': return payload.op && payload.op !== 'write'
      ? fileOperation(command.instanceId, payload.op, payload.path, payload)
      : writeFile(command.instanceId, payload.path, payload.content);
    case 'instance.files.writeBinary': return writeBinary(command.instanceId, payload.path, payload.contentBase64);
    case 'instance.files.remove': return fileOperation(command.instanceId, 'delete', payload.path, payload);
    case 'instance.storage': return storageUsage(command.instanceId);
    case 'instance.backup': return createBackup(command.instanceId, payload.backupId);
    case 'instance.restore': return restoreBackup(command.instanceId, payload.location);
    case 'ping': return { ok: true, nodeId: config.nodeId };
    default: throw new Error(`unknown_command: ${command.type}`);
  }
}

async function pollCommands() {
  try {
    const response = await fetch(`${CONTROL}/api/agent/commands`, { headers: HEADERS });
    if (!response.ok) return;
    const data = await response.json().catch(() => ({}));
    for (const command of data.commands || []) {
      try {
        const ack = await fetch(`${CONTROL}/api/agent/commands/${command.id}/ack`, { method: 'POST', headers: HEADERS });
        const ackBody = await ack.json().catch(() => ({}));
        if (!ackBody.ok) continue; // claimed by another poll
        // Keep the command lease alive so long builds/installs are not re-queued.
        const lease = setInterval(() => {
          post(`/api/agent/commands/${command.id}/renew`, {}).catch(() => {});
        }, 15000);
        try {
          const result = await execute(command);
          await reportResult(command.id, result, result?.status);
        } finally { clearInterval(lease); }
      } catch (error) {
        await reportResult(command.id, { error: error.message }, 'error');
      }
    }
  } catch (error) {
    // Control plane temporarily unavailable.
  }
}

const logBuffers = new Map();
function enqueueLog(instanceId, entry) {
  if (!logBuffers.has(instanceId)) {
    logBuffers.set(instanceId, []);
    setTimeout(() => flushLogs(instanceId), 1500).unref();
  }
  const buffer = logBuffers.get(instanceId);
  buffer.push(entry);
  if (buffer.length >= 100) flushLogs(instanceId);
}
async function flushLogs(instanceId) {
  const buffer = logBuffers.get(instanceId);
  if (!buffer || !buffer.length) return;
  const batch = buffer.slice(0, 200);
  try {
    await post('/api/agent/logs', { instanceId, lines: batch });
    buffer.splice(0, batch.length); // only drop lines after a successful post
  } catch { /* keep buffered for the next flush */ }
}

async function startLogStreams() {
  try {
    const response = await fetch(`${CONTROL}/api/agent/instances`, { headers: HEADERS });
    if (!response.ok) return;
    const data = await response.json().catch(() => ({}));
    for (const instance of data.instances || []) {
      if (streaming.has(instance.id) || instance.status !== 'running') continue;
      const stream = await followLogs(instance.id, (line) => enqueueLog(instance.id, line));
      if (stream) {
        streaming.add(instance.id);
        stream.on('end', () => streaming.delete(instance.id));
        stream.on('error', () => streaming.delete(instance.id));
      }
    }
  } catch { /* best effort */ }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') {
    const backend = backendInfo();
    return send(res, backend.connected ? 200 : 503, {
      status: backend.connected ? 'ok' : 'degraded', service: 'trycord-light-node-agent',
      nodeId: config.nodeId, uptime: process.uptime(), backend, timestamp: Date.now(),
    });
  }
  return send(res, 404, { error: 'not_found' });
});

let timers = [];
function start() {
  ensureDirs();
  timers.push(startBackendMonitor(15000));
  server.listen(config.port, config.host, () => console.log(`[.light node] agent listening on http://${config.host}:${config.port} (node ${config.nodeId})`));
  timers.push(setInterval(heartbeat, 5000));
  timers.push(setInterval(pollCommands, 1000));
  timers.push(setInterval(startLogStreams, 10000));
  timers.push(setInterval(reportHealth, 20000));
  heartbeat();
  pollCommands();
  reportHealth();
  const shutdown = () => {
    timers.forEach(clearInterval);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
start();
