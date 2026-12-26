import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { TaskLoop } from '../server/task-loop.js';

test('control plane isolates tenants and enforces MFA on both login paths', async t => {
  const dir=mkdtempSync(path.join(tmpdir(),'light-reconstruction-'));
  Object.assign(process.env,{DATA_DIR:dir,DATABASE_PATH:path.join(dir,'test.db'),EMAIL_ENABLED:'false',LT_MODE:'control',JWT_SECRET:'test-only-not-a-production-secret',BOOTSTRAP_ADMIN_EMAIL:'admin@test.invalid',BOOTSTRAP_ADMIN_PASSWORD:'local-test-password-2026'});
  const {initDb,closeDb,getDb}=await import('../server/db.js');
  const {createApp}=await import('../server/app.js');
  const {setup,generateSecret}=await import('../server/twofactor.js');
  const {createOrder}=await import('../server/orders.js');
  initDb();const server=http.createServer(createApp());
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));closeDb();rmSync(dir,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port;
  const call=async(route,body,token)=>{let r=await fetch(base+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return [r.status,await r.json()];};
  const cred={email:'one@test.invalid',password:'long-test-password',name:'One'};
  const [a,one]=await call('/api/auth/register',cred);assert.equal(a,201);
  const [b,two]=await call('/api/auth/register',{...cred,email:'two@test.invalid',name:'Two'});assert.equal(b,201);
  await t.test('both clients load and authenticated listing works',async()=>{
    assert.equal((await fetch(base+'/console')).status,200);
    assert.equal((await fetch(base+'/login')).status,200);
    assert.equal((await call('/api/instances',undefined,one.token))[0],200);
  });
  await t.test('unpaid failed order and cross-tenant retry rejected',async()=>{
    const order=createOrder({teamId:one.user.teamId,userId:one.user.id,input:{planId:'free',environmentId:'node',serviceName:'fixture',idempotencyKey:'fixture-1'}}).order;
    getDb().prepare("UPDATE orders SET status='failed', total=1000 WHERE id=?").run(order.id);
    assert.equal((await call('/api/checkout/'+order.id+'/retry',{},two.token))[0],404);
    assert.equal((await call('/api/checkout/'+order.id+'/retry',{},one.token))[0],409);
    assert.equal(getDb().prepare('SELECT paid_at FROM orders WHERE id=?').get(order.id).paid_at,null);
  });
  await t.test('MFA challenge, backup code single-use, setup cannot bypass enrollment',async()=>{
    setup(one.user.id,generateSecret());
    getDb().prepare("UPDATE two_factor SET enabled=1, backup_codes=? WHERE user_id=?").run(JSON.stringify(['fixturecode']),one.user.id);
    for(const route of ['/api/auth/login','/api/features/2fa/login']){
      const [status,body]=await call(route,cred);assert.equal(status,401);assert.equal(body.error,'two_factor_required');assert.equal(body.token,undefined);
    }
    assert.equal((await call('/api/features/2fa/setup',{},one.token))[0],409);
    const [status,body]=await call('/api/auth/login',{...cred,code:'fixturecode'});assert.equal(status,200);assert.ok(body.token);
    assert.equal((await call('/api/features/2fa/login',{...cred,code:'fixturecode'}))[0],401);
  });
});
test('task loops are non-overlapping and stop cleanly',async()=>{
  let active=0,peak=0,total=0;
  let loop=new TaskLoop('fixture',5,async()=>{active++;peak=Math.max(peak,active);total++;await new Promise(r=>setTimeout(r,20));active--;});
  loop.start();await new Promise(r=>setTimeout(r,70));await loop.stop();const stopped=total;
  await new Promise(r=>setTimeout(r,25));assert.equal(peak,1);assert.equal(active,0);assert.equal(total,stopped);assert.ok(total>0);
});
test('crypto matching requires exact values, fresh successful transfer and correct recipient',async()=>{
 const {atomicAmount,eligibleTransfer}=await import('../server/crypto-payments.js');
 assert.equal(atomicAmount('12.34',6),12340000n);
 assert.equal(atomicAmount('12.345',2),null);
 const cfg={network:'polygon',token:'USDC',contract:'0xabc',confirmations:12};
 const pay={expected_raw:'12.34',network:'polygon',token:'USDC',address:'0xdef',created_at:Date.now()-10000};
 const transfer={hash:'0x'+'a'.repeat(64),value:'12340000',timeStamp:Math.floor(Date.now()/1000),to:'0xdef',contractAddress:'0xabc',tokenDecimal:'6',confirmations:'12'};
 assert.equal(eligibleTransfer(transfer,pay,cfg),true);
 assert.equal(eligibleTransfer({...transfer,value:'12340001'},pay,cfg),false);
 assert.equal(eligibleTransfer({...transfer,to:'0xother'},pay,cfg),false);
 assert.equal(eligibleTransfer({...transfer,timeStamp:1},pay,cfg),false);
 assert.equal(eligibleTransfer({...transfer,isError:'1'},pay,cfg),false);
});
