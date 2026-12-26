// Independent control-plane lifecycle; routes and persisted domain adapters remain compatible.
import http from 'node:http';
import config from './config.js';
import { initDb, closeDb } from './db.js';
import { createApp } from './app.js';
import { runSchedules } from './api/schedules.js';
import { watch } from './crypto-payments.js';
import { markOrderPaid, addOrderEvent } from './orders.js';
import { provisionOrder } from './provisioning.js';
import { reconcileWorkloads } from './reconcile.js';
import { TaskLoop } from './task-loop.js';

initDb();
const server = http.createServer(createApp());
const loops = [
  new TaskLoop('schedules', 60000, runSchedules),
  new TaskLoop('reconcile', 120000, reconcileWorkloads),
  new TaskLoop('payments', 30000, () => watch(async (p, txHash) => {
    if (p.kind !== 'order') return;
    const paid = markOrderPaid(p.reference_id, { provider: 'crypto', reference: txHash || p.tx_hash || p.id });
    addOrderEvent(p.reference_id, 'paid', 'Crypto payment confirmed on-chain');
    await provisionOrder(paid.order.id);
  }))
];
server.listen(config.port, config.host, () => {
  console.log('[.light] control plane listening on port ' + config.port);
  for (const loop of loops) loop.start();
});
let stopping = false;
async function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  const drain = Promise.allSettled(loops.map(loop => loop.stop()));
  const httpClosed = new Promise(resolve => server.close(resolve));
  const timeout = setTimeout(() => process.exit(1), 15000);
  timeout.unref();
  await Promise.all([drain, httpClosed]);
  clearTimeout(timeout);
  closeDb();
  process.exit(code);
}
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
server.on('error', error => { console.error('[.light] listener:', error); shutdown(1); });
process.on('uncaughtException', error => { console.error(error); shutdown(1); });
process.on('unhandledRejection', error => console.error(error));
