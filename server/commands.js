import { getDb } from './db.js';
import { id, now } from './util.js';

const TIMEOUT_MS = 45000;

export function queueCommand(nodeId, type, payload = {}, instanceId = null) {
  const db = getDb();
  const cid = id('cmd');
  const ts = now();
  db.prepare('INSERT INTO node_commands (id, node_id, instance_id, type, payload, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(cid, nodeId, instanceId || null, type, JSON.stringify(payload), 'pending', ts, ts);
  return cid;
}

export async function dispatch(nodeId, type, payload = {}, instanceId = null) {
  if (!nodeId) throw Object.assign(new Error('no_node_assigned'), { status: 409 });
  const cid = queueCommand(nodeId, type, payload, instanceId);
  const db = getDb();
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    const row = db.prepare('SELECT status, result FROM node_commands WHERE id = ?').get(cid);
    if (!row || row.status === 'uncertain') throw Object.assign(new Error('Node outcome is unknown; inspect the service before retrying.'), { status: 503, code: 'node_outcome_unknown' });
    if (row.status === 'done' || row.status === 'failed') {
      let result = {};
      try { result = JSON.parse(row.result || '{}'); } catch { result = { error: row.result }; }
      if (row.status === 'failed') {
        // Translate infrastructure error codes into honest, customer-safe errors.
        const code = result?.code || result?.error || 'command_failed';
        const map = {
          docker_container_missing: ['container_missing', 503, 'The workload container is missing. Contact support.'],
          docker_unavailable: ['node_unavailable', 503, 'The infrastructure node is temporarily unavailable.'],
          container_not_found: ['container_missing', 503, 'The workload container is missing. Contact support.'],
          node_offline: ['node_unavailable', 503, 'The infrastructure node is temporarily unavailable.'],
          instance_not_running: ['instance_not_running', 409, 'The service is not running.'],
          minecraft_console_unavailable: ['minecraft_console_unavailable', 409, 'The Minecraft console is unavailable. Check that the server is ready and RCON is enabled.'],
        };
        const [errorCode, status, message] = map[code] || ['operation_failed', 502, 'The operation could not be completed.'];
        const err = new Error(message);
        err.code = errorCode; err.status = status; err.result = result;
        console.error('[command] failed', cid, code, JSON.stringify(result || {}).slice(0, 500));
        throw err;
      }
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  // A queued request may be cancelled, but a claimed command may already
  // have changed the workload. Never report that such a command was cancelled.
  if (cancelUnclaimedCommand(cid, nodeId)) {
    throw Object.assign(new Error('The node did not claim the request; it was cancelled.'), { status: 504, code: 'node_command_cancelled' });
  }
  throw Object.assign(new Error('The node may still be processing the request. Inspect the service before retrying.'), { status: 503, code: 'node_outcome_unknown' });
}

// Per-service FIFO, including commands created in the same millisecond.
const eligible = `(node_commands.instance_id IS NULL OR NOT EXISTS (
  SELECT 1 FROM node_commands prior
  WHERE prior.instance_id = node_commands.instance_id AND prior.id != node_commands.id
  AND (prior.status IN ('in_progress','uncertain') OR
    (prior.status = 'pending' AND (prior.created_at < node_commands.created_at OR
     (prior.created_at = node_commands.created_at AND prior.rowid < node_commands.rowid))))
))`;

export function pendingCommands(nodeId) {
  return getDb().prepare(`SELECT * FROM node_commands WHERE node_id = ? AND status = 'pending' AND ${eligible} ORDER BY created_at ASC, rowid ASC LIMIT 25`).all(nodeId);
}

// Atomically claim only the earliest eligible command.
export function claimCommand(commandId, nodeId) {
  return getDb().prepare(`UPDATE node_commands SET status = 'in_progress', updated_at = ? WHERE id = ? AND node_id = ? AND status = 'pending' AND ${eligible}`)
    .run(Date.now(), commandId, nodeId).changes > 0;
}

export function cancelUnclaimedCommand(commandId, nodeId) {
  return getDb().prepare("UPDATE node_commands SET status='failed', result=?, updated_at=? WHERE id=? AND node_id=? AND status='pending'")
    .run(JSON.stringify({code:'node_command_cancelled'}), Date.now(), commandId, nodeId).changes > 0;
}

// Agents renew a lease while executing long commands (builds, game installs).
// Only the owning node may renew its own in-progress command.
export function renewCommand(commandId, nodeId) {
  return getDb().prepare("UPDATE node_commands SET updated_at = ? WHERE id = ? AND node_id = ? AND status = 'in_progress'")
    .run(Date.now(), commandId, nodeId).changes > 0;
}

// A lost lease is not proof of failure. Never replay a possibly executed write.
// A delayed result can resolve this state; otherwise it requires node inspection.
export function recoverStaleCommands(nodeId) {
  getDb().prepare("UPDATE node_commands SET status = 'uncertain' WHERE node_id = ? AND status = 'in_progress' AND updated_at < ?")
    .run(nodeId, Date.now() - 15 * 60000);
}

export function completeCommand(commandId, nodeId, status, result) {
  return getDb().prepare("UPDATE node_commands SET status = ?, result = ?, updated_at = ? WHERE id = ? AND node_id = ? AND status IN ('in_progress','uncertain')")
    .run(status, typeof result === 'string' ? result : JSON.stringify(result || {}), now(), commandId, nodeId).changes > 0;
}
