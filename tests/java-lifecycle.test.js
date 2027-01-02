import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import crypto from 'node:crypto';

test('Shade Java installation and Docker lifecycle', async t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'light-java-fixture-'));
  // use an isolated loopback TCP fixture
  let old=null, fresh=null, failImage=false, failStop=false, createBody, events=[];
  const oldName='/lt-java-fixture';
  const docker=http.createServer(async(req,res)=>{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const url=new URL(req.url,'http://fixture');
    const p=url.pathname; const data=chunks.length?JSON.parse(Buffer.concat(chunks)):null;
    const out=(status,obj)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(JSON.stringify(obj));};
    if(p.startsWith('/containers/')&&p.endsWith('/json')){
      const id=decodeURIComponent(p.split('/')[2]);
      const info=[old,fresh].find(v=>v&&(v.Id===id||v.Name==='/'+id));
      return info?out(200,info):out(404,{message:'missing'});
    }
    if(p.startsWith('/images/')&&p.endsWith('/json'))return failImage?out(404,{message:'missing'}):out(200,{Id:'fixture-image'});
    if(p==='/images/create')return out(500,{message:'fixture image pull failed'});
    if(p.startsWith('/networks/'))return out(200,{Id:'fixture-network'});
    if(p==='/containers/create'){
      events.push('create');createBody=data;
      fresh={Id:'new-id',Name:oldName,Config:{Labels:data.Labels},State:{Running:false},NetworkSettings:{Ports:{'25565/tcp':[{HostPort:'49152'}]}}};
      return out(201,{Id:fresh.Id,Warnings:[]});
    }
    if(p==='/containers/new-id/start'){events.push('start:new');fresh.State.Running=true;return out(204,{});}
    if(p==='/containers/old-id/stop'){
      events.push('stop:old:'+url.searchParams.get('t'));
      if(failStop)return out(500,{message:'fixture stop failed'});
      old.State.Running=false;return out(204,{});
    }
    if(p==='/containers/old-id'&&req.method==='DELETE'){events.push('remove:old');assert.equal(old.State.Running,false);old=null;return out(204,{});}
    if(p==='/containers/new-id/stop'){events.push('stop:new');fresh.State.Running=false;return out(204,{});}
    return out(500,{message:'unexpected '+req.method+' '+p});
  });
  await new Promise(resolve=>docker.listen(0,'127.0.0.1',resolve));
  Object.assign(process.env,{SHADE_DATA_DIR:root,SHADE_DOCKER_HOST:'tcp://127.0.0.1:'+docker.address().port,LIGHT_AUTO_DEPS:'false'});
  const {installPackage,javaStartup}=await import('../agent/packages.js');
  const {createInstance,reinstallInstance,stopInstance}=await import('../agent/docker.js');
  const originalFetch=globalThis.fetch;
  t.after(async()=>{globalThis.fetch=originalFetch;await new Promise(r=>docker.close(r));fs.rmSync(root,{recursive:true,force:true});});
  const jar=Buffer.from('fixture jar; not a real binary');
  const hash=crypto.createHash('sha256').update(jar).digest('hex');
  let hits=[],badHash=false,noStable=false;
  globalThis.fetch=async(url,options)=>{
    hits.push(String(url));assert.match(options.headers['User-Agent'],/trycord\.dev/);
    if(String(url).endsWith('/versions/26.3/builds'))return Response.json([{channel:'ALPHA',downloads:{'server:default':{url:'https://fixture.invalid/alpha'}}},...(!noStable?[{channel:'STABLE',downloads:{'server:default':{url:'https://fixture.invalid/stable',checksums:{sha256:badHash?'0'.repeat(64):hash}}}}]:[])]);
    if(url==='https://fixture.invalid/stable')return new Response(jar);
    throw Error('unexpected fixture URL '+url);
  };
  const pkg={installKind:'minecraft-paper',name:'Paper',version:'26.3',config:{eulaAccepted:true},startupTemplate:'java -Xmx${memoryMb}M -jar ${jar} nogui'};
  await t.test('stable, verified Paper artifact, real heap headroom and EULA',async()=>{
    const dir=path.join(root,'paper');
    await assert.rejects(installPackage({...pkg,config:{eulaAccepted:false}},dir,1024),/eula_required/);
    assert.deepEqual(hits,[]);
    const r=await installPackage(pkg,dir,1024);
    assert.equal(r.verified,true);assert.equal(r.startup,'exec java -Xms128M -Xmx768M -jar server.jar nogui');
    assert.deepEqual(fs.readFileSync(path.join(dir,'server.jar')),jar);
    assert.equal(fs.readFileSync(path.join(dir,'eula.txt'),'utf8'),'eula=true\n');
    assert.equal(hits.length,2);
    fs.writeFileSync(path.join(dir,'server.properties'),'motd=customer\n');
    await installPackage(pkg,dir,512);
    assert.equal(fs.readFileSync(path.join(dir,'server.properties'),'utf8'),'motd=customer\n');
    assert.equal(hits.length,2);assert.throws(()=>javaStartup(128),/too_low/);
  });
  await t.test('bad checksum and missing stable release fail before writing jar',async()=>{
    badHash=true;const dir=path.join(root,'bad');
    await assert.rejects(installPackage(pkg,dir,1024),/checksum/);
    assert.equal(fs.existsSync(path.join(dir,'server.jar')),false);
    badHash=false;noStable=true;
    await assert.rejects(installPackage(pkg,dir,1024),/package_build_unavailable/);
    noStable=false;
  });
  const payload={instanceId:'java-fixture',containerId:'old-id',teamId:'fixture',name:'Fixture',image:'eclipse-temurin:25-jre',environmentId:'java',command:'java -Xmx1024M -jar ${jar} nogui',memory:1024,cpu:1,ports:[{container:25565,host:0,protocol:'tcp'}],package:pkg};
  const reset=()=>{events=[];fresh=null;old={Id:'old-id',Name:oldName,Config:{Labels:{'lt.instance':'java-fixture'}},State:{Running:true}};};
  await t.test('replacement preparation failure leaves old workload running',async()=>{
    reset();failImage=true;
    await assert.rejects(reinstallInstance(payload.instanceId,payload));
    assert.deepEqual(events,[]);assert.equal(old.State.Running,true);
    failImage=false;
    await assert.rejects(reinstallInstance(payload.instanceId,{...payload,package:{...pkg,installKind:'minecraft-forge'}}),/installer_not_available/);
    assert.deepEqual(events,[]);assert.equal(old.State.Running,true);
  });
  await t.test('identity mismatch and unexpected live create never stop running container',async()=>{
    reset();await assert.rejects(reinstallInstance(payload.instanceId,{...payload,containerId:'other-id'}),/identity_mismatch/);
    await assert.rejects(createInstance(payload),/already_running/);
    assert.deepEqual(events,[]);assert.equal(old.State.Running,true);
  });
  await t.test('failed stop never removes a workload; successful replacement returns real identity and ports',async()=>{
    reset();failStop=true;
    await assert.rejects(reinstallInstance(payload.instanceId,payload));
    assert.deepEqual(events,['stop:old:60']);assert.equal(old.State.Running,true);
    failStop=false;events=[];
    const result=await reinstallInstance(payload.instanceId,payload);
    assert.deepEqual(events,['stop:old:60','remove:old','create','start:new']);
    assert.equal(result.containerId,'new-id');assert.equal(result.ports[0].host,49152);
    assert.equal(createBody.Cmd[2],'exec java -Xms128M -Xmx768M -jar server.jar nogui');
    assert.equal(createBody.HostConfig.Memory,1024*1024*1024);
    await stopInstance(payload.instanceId,result.containerId);
    assert.equal(fresh.State.Running,false);
  });
});
