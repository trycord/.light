// .light — on-chain crypto payments (decentralized, no KYC).
// No private keys, no custody: we publish a receiving address and watch the
// public explorer for a transfer of the exact expected amount. Once confirmed,
// the referenced order/subscription is activated.
import { getDb } from './db.js';
import { get } from './settings.js';
import { id, now } from './util.js';

export function config() {
  return {
    enabled: String(get('CRYPTO_ENABLED', 'false')) === 'true',
    network: get('CRYPTO_NETWORK', 'polygon'),
    token: get('CRYPTO_TOKEN', 'USDC'),
    contract: String(get('CRYPTO_TOKEN_CONTRACT', '') || '').trim(),
    wallet: String(get('CRYPTO_WALLET', '') || '').trim(),
    explorer: String(get('CRYPTO_EXPLORER_API', '') || '').replace(/\/$/, ''),
    apiKey: String(get('CRYPTO_API_KEY', '') || '').trim(),
    confirmations: Math.max(1, Number(get('CRYPTO_CONFIRMATIONS', 12)) || 12),
  };
}

/** Unique amount in token units with a 2-digit cents suffix to disambiguate. */
function expectedAmount(cents) {
  // cents -> token units with unique fraction, e.g. 999 -> 9.99 + 0.000099
  const base = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, '0');
  return `${base}.${frac}`.replace(/^0\./, '.');
}

export function createPayment({ teamId, userId, kind, referenceId, amountCents }) {
  const c = config();
  if (!c.enabled || !c.wallet || !c.explorer) throw Object.assign(new Error('Crypto payments are not configured.'), { status: 400 });
  const pid = id('crypto');
  const ts = now();
  const expected = expectedAmount(amountCents);
  getDb().prepare(`INSERT INTO crypto_payments (id, team_id, user_id, kind, reference_id, amount, token, network, address, expected_raw, status, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(pid, teamId, userId, kind, referenceId, amountCents, c.token, c.network, c.wallet, expected, 'awaiting', ts, ts);
  return {
    id: pid, address: c.wallet, amount: expected, token: c.token, network: c.network,
    note: `Send exactly ${expected} ${c.token} on ${c.network}. Payments are verified on-chain — no account or KYC required.`,
  };
}

async function explorer(path) {
  const c = config();
  const url = `${c.explorer}${path}${c.apiKey ? (path.includes('?') ? '&' : '?') + 'apikey=' + encodeURIComponent(c.apiKey) : ''}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`explorer_${r.status}`);
  return r.json();
}

/** Fetch recent transfers into the wallet from the public explorer. */
export async function fetchIncoming() {
  const c = config();
  if (!c.wallet) return [];
  if (c.contract) {
    const j = await explorer(`/api?module=account&action=tokentx&address=${c.wallet}&contractaddress=${c.contract}&sort=desc`);
    return (j.result || []).filter(t => (t.to || '').toLowerCase() === c.wallet.toLowerCase());
  }
  const j = await explorer(`/api?module=account&action=txlist&address=${c.wallet}&sort=desc`);
  return (j.result || []).filter(t => (t.to || '').toLowerCase() === c.wallet.toLowerCase());
}

/** Convert a decimal token amount to exact atomic units without floating point. */
export function atomicAmount(amount, decimals) {
  const match=String(amount).match(/^(\d*)\.?(\d*)$/);
  if (!match || !(match[1] || match[2]) || !Number.isInteger(decimals) || decimals < 0 || decimals > 36 || match[2].length > decimals) return null;
  try { return BigInt((match[1] || '0') + match[2].padEnd(decimals,'0')); } catch { return null; }
}
export function eligibleTransfer(t, payment, config) {
  if (!t.hash || !/^0x[0-9a-f]{64}$/i.test(t.hash) || !/^\d+$/.test(String(t.value))) return false;
  if (String(t.to || '').toLowerCase() !== String(payment.address).toLowerCase()) return false;
  if (String(payment.network) !== String(config.network) || String(payment.token) !== String(config.token)) return false;
  if (config.contract && String(t.contractAddress || '').toLowerCase() !== config.contract.toLowerCase()) return false;
  if (String(t.isError || '0') !== '0' || String(t.txreceipt_status || '1') !== '1') return false;
  const stamp=Number(t.timeStamp)*1000;
  if (!Number.isFinite(stamp) || stamp < payment.created_at || stamp > now()+30000) return false;
  if (Number(t.confirmations || 0) < config.confirmations) return false;
  const expected=atomicAmount(payment.expected_raw,config.contract?Number(t.tokenDecimal):18);
  return expected !== null && expected > 0n && BigInt(t.value) === expected;
}
/** Automate only unambiguous transfers; ambiguous funds need operator review. */
export async function watch(onConfirmed) {
  const c=config();
  if (!c.enabled || !c.wallet || !c.explorer) return [];
  const db=getDb();
  const pending=db.prepare("SELECT * FROM crypto_payments WHERE status='awaiting' AND created_at > ?").all(now()-24*3600*1000);
  if (!pending.length) return [];
  const txs=await fetchIncoming().catch(()=>[]);
  const confirmed=[];
  for(const p of pending) {
    const matches=txs.filter(t=>eligibleTransfer(t,p,c) && !db.prepare('SELECT id FROM crypto_payments WHERE tx_hash=?').get(t.hash));
    if(matches.length!==1) continue;
    const match=matches[0];
    if(pending.filter(candidate=>eligibleTransfer(match,candidate,c)).length!==1) continue;
    const changed=db.prepare("UPDATE crypto_payments SET status='confirmed', tx_hash=?, confirmations=?, updated_at=? WHERE id=? AND status='awaiting'").run(match.hash,Number(match.confirmations),now(),p.id);
    if(!changed.changes) continue;
    confirmed.push(p);
    if(onConfirmed) {try { await onConfirmed(p,match.hash); } catch(e) { console.error('[crypto] confirm hook:',e.message); }}
  }
  return confirmed;
}

export function history(teamId) {
  return getDb().prepare('SELECT id, kind, reference_id, amount, token, network, address, expected_raw, status, tx_hash, confirmations, created_at FROM crypto_payments WHERE team_id=? ORDER BY created_at DESC LIMIT 50').all(teamId);
}

export function view(p) { return getDb().prepare('SELECT * FROM crypto_payments WHERE id=?').get(p); }
