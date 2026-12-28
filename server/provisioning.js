// .light — automatic provisioning from a paid order.
// The order's plan snapshot is the authoritative configuration. No browser
// values, live plan edits or infrastructure details are consulted.
import { getDb } from './db.js';
import config from './config.js';
import { id, now, str, json, conflict } from './util.js';
import { resolveRuntime } from './runtime-catalog.js';
import { pickNode } from './api/instances.js';
import { queueCommand } from './commands.js';
import { isCloudflareConfigured } from './cloudflare.js';
import { addOrderEvent, incrementAttempt, markOrderFailed, markOrderActive } from './orders.js';
import { teamUsage } from './plans.js';
import { packageForProvisioning } from './packages.js';

function systemAudit(userId, action, targetType, targetId, details = {}) {
  getDb().prepare('INSERT INTO audit_logs (team_id, user_id, action, target_type, target_id, details, ip, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(null, userId, action, targetType, targetId, JSON.stringify(details), 'system', now());
}

function checkCapacity(teamId, snapshot) {
  const usage = teamUsage(teamId);
  const instances = Number(snapshot.instances) || 1;
  const memory = Number(snapshot.memoryMb) || 512;
  const disk = Number(snapshot.diskGb) || 4;
  if (usage.instances + 1 > instances) throw conflict('plan_instance_limit');
  // Each granted instance receives the plan's per-instance memory/disk. The
  // team's total budget is therefore per-instance amount × instance count.
  // (Comparing against just `memory` meant the second service always failed.)
  if (usage.memoryMb + memory > memory * instances) throw conflict('plan_memory_exceeded');
  if (usage.diskGb + disk > disk * instances) throw conflict('plan_disk_exceeded');
}

/** Provision the service attached to a paid order. Safe to call repeatedly. */
export function provisionOrder(orderId) {
  const db = getDb();
  let order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) throw new Error('order_not_found');
  if (!order.paid_at) throw conflict('order_payment_required');
  if (['refunded','cancelled','terminated'].includes(order.status)) throw conflict('order_closed');
  if (order.instance_id) {
    const existing = db.prepare('SELECT * FROM instances WHERE id = ?').get(order.instance_id);
    if (existing) return { order, instance: existing, reused: true };
  }
  if (!['paid', 'queued', 'failed', 'provisioning'].includes(order.status)) {
    throw conflict(`order_not_provisionable_${order.status}`);
  }

  incrementAttempt(order.id);
  db.prepare("UPDATE orders SET status = 'provisioning', failure_reason = '', updated_at = ? WHERE id = ?").run(now(), order.id);
  addOrderEvent(order.id, 'queued', 'Order queued for provisioning');
  addOrderEvent(order.id, 'provisioning', 'Resolving purchased plan configuration');

  try {
    const snapshot = json(order.plan_snapshot, {});
    checkCapacity(order.team_id, snapshot);
    addOrderEvent(order.id, 'provisioning', 'Capacity reserved; selecting runtime');

    // The purchased software package determines the runtime and version.
    const software = order.package_id ? packageForProvisioning(order.package_id, order.package_version) : null;
    // The runtime catalogue is the single source of truth for the exact image.
    // The Trycord package auto-selects the custom `trycord` runtime; no special
    // image is hardcoded here. Image-based packages only leave the startup
    // command empty so Shade's installer supplies the absolute launch command.
    const imageBased = software?.installKind === 'trycord';
    const runtime = resolveRuntime(db, {
      environmentId: software?.runtimeId || order.environment_id,
      version: software?.runtimeVersion || order.runtime_version,
    });
    addOrderEvent(order.id, 'provisioning',
      software ? `Installing ${software.name} ${software.version} on ${runtime.environmentName} ${runtime.version}`
               : `Approved Debian runtime ${runtime.environmentName} ${runtime.version}`);

    const cpu = Math.max(1, Number(snapshot.cpuCores) || 1);
    const memory = Math.max(128, Number(snapshot.memoryMb) || 512);
    const disk = Math.max(1, Number(snapshot.diskGb) || 4);
    const node = pickNode(null, {cpu, memory, disk, onlineOnly:true});
    if (!node) throw conflict('no_capacity_available');
    addOrderEvent(order.id, 'provisioning', 'Infrastructure node selected; creating workload');
    // Image-based packages (Trycord) carry their app in the image; Shade's
    // package installer supplies the correct absolute startup command. Passing
    // a relative command here would execute it from the /home/container mount,
    // where the baked application does not live.
    const command = imageBased ? '' : (snapshot.command || (software?.startupTemplate
      ? software.startupTemplate.replace('${memoryMb}', String(memory)) : runtime.command) || '');
    const env = { ...(runtime.runtimeEnv || {}), ...(software ? json(order.package_config, {}) : {}) };
    // Minecraft images auto-download the exact version on boot via VERSION.
    // Never let the image default to "latest" (which can need a newer Java).
    if (software && /^minecraft-/.test(software.id || '') && software.version) {
      env.VERSION = software.version;
      env.EULA = 'TRUE';
    }
    const portSpecs = software?.ports?.length ? software.ports : runtime.exposedPorts;
    const portsFromCatalog = (portSpecs || []).map((p) => {
      const value = typeof p === 'object' ? String(p.container ?? p.port ?? '') : String(p);
      const m = value.match(/^(\d{1,5})(?:\/(tcp|udp))?$/);
      return m ? { container: Number(m[1]), host: 0, protocol: m[2] || 'tcp' } : null;
    }).filter(Boolean).slice(0, 20);

    const ts = now();
    const iid = id('ins');
    const price = Number(snapshot.priceMonthly || 0) || Number(snapshot.price || 0) || 0;

    const slug = String(order.service_name || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'app';
    const subdomain = `${slug}-${iid.slice(-6)}.${config.platformDomain}`;
    const domainId = id('dom');
    db.transaction(() => {
      // Entitlement: activate the purchased plan before the workload exists.
      db.prepare("UPDATE subscriptions SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE team_id = ? AND status = 'active'")
        .run(ts, ts, order.team_id);
      db.prepare(`INSERT INTO subscriptions (id, team_id, plan_id, status, source, custom_config, price_monthly, currency, started_at, created_at, updated_at)
        VALUES (?, ?, ?, 'active', 'order', ?, ?, ?, ?, ?, ?)`)
        .run(id('sub'), order.team_id, order.plan_id || null,
          order.plan_id ? '{}' : JSON.stringify(snapshot), price, order.currency, ts, ts, ts);

      db.prepare(`INSERT INTO instances (id, team_id, node_id, name, category, type, status, image, command, version,
        env_json, ports_json, volumes_json, cpu_cores, memory_mb, disk_gb, environment_id, environment_version,
        source, order_id, package_id, package_version, package_config, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, 'order', ?, ?, ?, ?, ?, ?)`)
        .run(iid, order.team_id, node.id, order.service_name || 'My service', software?.category || 'app',
          runtime.environmentName, runtime.imageRef, command, software?.version || runtime.version,
          JSON.stringify(env), JSON.stringify(portsFromCatalog), cpu, memory, disk,
          runtime.environmentId, software?.runtimeVersion || runtime.version,
          order.id, software?.id || null, software?.version || null, JSON.stringify(json(order.package_config, {})), ts, ts);

      db.prepare('UPDATE orders SET instance_id = ?, updated_at = ? WHERE id = ?').run(iid, ts, order.id);
      queueCommand(node.id, 'instance.create', {
      instanceId: iid, teamId: order.team_id, name: order.service_name || 'My service',
      image: runtime.imageRef, command: '', defaultCommand: command,
      env, ports: portsFromCatalog, volumes: [], cpu, memory, disk, version: software?.version || runtime.version,
      environmentId: runtime.environmentId, environmentVersion: software?.runtimeVersion || runtime.version,
      digest: runtime.digest, runtimeEnv: runtime.runtimeEnv || {}, workingDir: runtime.workingDir,
      healthcheck: runtime.healthcheck, security: runtime.security, orderId: order.id,
      // Product-aware package installation is handled by Shade.
      package: software ? { id: software.id, installKind: software.installKind,
        name: software.name, version: software.version, runtimeVersion: software.runtimeVersion,
        downloadUrl: software.downloadUrl, sha256: software.sha256,
        startupTemplate: software.startupTemplate, config: json(order.package_config, {}) } : null,
    }, iid);
      db.prepare("INSERT INTO domains (id, team_id, instance_id, domain, verified, ssl_status, tunnel_status, created_at) VALUES (?, ?, ?, ?, 1, 'pending', ?, ?)").run(domainId,order.team_id,iid,subdomain,isCloudflareConfigured()?'awaiting_service':'configuration_required',ts);
    })();
    addOrderEvent(order.id, 'provisioning', 'Service record created; handing off to Shade');

    systemAudit(order.user_id, 'order.provision.start', 'order', order.id, { instanceId: iid, environmentId: runtime.environmentId });
    order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    const instance = db.prepare('SELECT * FROM instances WHERE id = ?').get(iid);
    return { order, instance, reused: false };
  } catch (error) {
    markOrderFailed(order.id, error.message || String(error));
    systemAudit(order.user_id, 'order.provision.failed', 'order', order.id, { reason: error.message });
    return { order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id), error: error.message, reused: false };
  }
}

/** Called when Shade reports the result of the provisioning command. */
export function handleProvisionResult(command, ok, result) {
  const db = getDb();
  const instance = command.instance_id ? db.prepare('SELECT * FROM instances WHERE id = ?').get(command.instance_id) : null;
  const orderId = instance?.order_id || json(command.payload || '{}', {}).orderId || null;
  if (!orderId) return;
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order || !instance || order.instance_id !== instance.id || ['active', 'refunded', 'terminated','cancelled'].includes(order.status)) return;
  if (ok) {
    addOrderEvent(orderId, 'starting', 'Shade acknowledged the container start; health is reported separately');
    markOrderActive(orderId);
    systemAudit(order.user_id, 'order.provision.success', 'order', orderId, { instanceId: instance.id });
    db.prepare("INSERT INTO notifications (id, user_id, team_id, type, title, message, data, read, created_at) VALUES (?, ?, ?, 'success', ?, ?, ?, 0, ?)")
      .run(id('ntf'), order.user_id, order.team_id, 'Your service is ready',
        `${order.service_name} was provisioned. Check live health in your dashboard.`, JSON.stringify({ orderId, instanceId: instance.id }), now());
  } else {
    const reason = result?.error || 'provisioning_failed';
    markOrderFailed(orderId, reason);
    // Preserve the workspace and evidence for a retry; never queue removal after a failed start.
    db.prepare("INSERT INTO notifications (id, user_id, team_id, type, title, message, data, read, created_at) VALUES (?, ?, ?, 'danger', ?, ?, ?, 0, ?)")
      .run(id('ntf'), order.user_id, order.team_id, 'Provisioning failed', reason, JSON.stringify({ orderId }), now());
  }
}

/** Retry only paid/failed orders; never duplicates an existing service. */
export function retryOrder(orderId) {
  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) throw new Error('order_not_found');
  if (!order.paid_at) throw conflict('order_payment_required');
  if (order.instance_id) {
    const instance = db.prepare('SELECT * FROM instances WHERE id=? AND order_id=?').get(order.instance_id, order.id);
    if (!instance) throw conflict('order_instance_missing');
    if (order.status === 'active') return {order,instance,reused:true};
    const latest = db.prepare("SELECT * FROM node_commands WHERE instance_id=? AND type IN ('instance.create','instance.reprovision') ORDER BY created_at DESC, rowid DESC LIMIT 1").get(instance.id);
    if (latest && ['pending','in_progress'].includes(latest.status)) return {order,instance,reused:true};
    if (latest?.status === 'uncertain') throw conflict('node_outcome_unknown');
    if (order.status !== 'failed' || latest?.status !== 'failed') throw conflict('order_not_retryable');
    const payload = json(latest.payload, {});
    if (payload.instanceId !== instance.id || payload.teamId !== order.team_id) throw conflict('invalid_provision_snapshot');
    db.transaction(() => {
      incrementAttempt(order.id);
      db.prepare("UPDATE orders SET status='provisioning',failure_reason='',updated_at=? WHERE id=?").run(now(),order.id);
      db.prepare("UPDATE instances SET status='pending',updated_at=? WHERE id=?").run(now(),instance.id);
      queueCommand(instance.node_id, 'instance.create', payload, instance.id);
      addOrderEvent(order.id,'provisioning','Retry queued for the existing service');
    })();
    return {order:db.prepare('SELECT * FROM orders WHERE id=?').get(order.id),instance:db.prepare('SELECT * FROM instances WHERE id=?').get(instance.id),reused:true};
  }
  if (!['paid', 'failed','queued','provisioning'].includes(order.status)) throw conflict('order_not_retryable');
  db.prepare("UPDATE orders SET status = 'paid', failure_reason = '' WHERE id = ?").run(order.id);
  return provisionOrder(order.id);
}
