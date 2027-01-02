import api from './api.js';
const root = document.querySelector('#app');
let user, generation = 0, currentService, currentTab;
const e = (tag, cls, value) => {const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=String(value);return node;};
const append=(parent,...nodes)=>{nodes.flat().filter(Boolean).forEach(n=>parent.append(n));return parent;};
const link=(text, href, cls='')=>{let a=e('a',cls,text);a.href=href;return a;};
const btn=(text, run, cls='')=>{let b=e('button',cls,text);b.type='button';b.addEventListener('click',run);return b;};
const p=(text)=>e('p','muted',text);
const badge=(state)=>e('span','badge '+String(state||'').replace(/[^a-z_-]/gi,''),state||'Unknown');
const panel=(title,...nodes)=>append(e('section','panel'),e('h2','',title),...nodes);
const row=(...nodes)=>append(e('div','row',...[]),...nodes);
const empty=(text)=>panel('Nothing here yet',p(text));
const error=(parent,err,retry)=>append(parent,append(e('div','error'),e('p','',err.message||'Unable to load'),retry&&btn('Retry',retry)));
const brand=()=>{let a=link('','/','brand');let img=e('img');img.src='/assets/logos/light-mark.svg';img.alt='';return append(a,img,append(e('div','','.light'),e('small','','POWERED BY TRYCORD')));};
function field(label,name,type='text',value=''){let i=e('input');i.name=name;i.type=type;i.value=value;i.autocomplete=type==='password'?'current-password':'off';return append(e('label','field'),e('span','',label),i);}
function area(label,name,value=''){let i=e('textarea');i.name=name;i.value=value;return append(e('label','field'),e('span','',label),i);}
function submitForm(form,run){const b=form.querySelector('button[type=submit],button:not([type])');form.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;const feedback=form.querySelector('.form-feedback');feedback?.replaceChildren();try{await run(Object.fromEntries(new FormData(form)),feedback);}catch(err){error(feedback||form,err);}finally{b.disabled=false;}};}
async function fileBrowser(content,s,valid){
 const box=e('div','panel');append(content,box);
 let folder='/', request=0;
 const display=async(path)=>{const ticket=++request;box.replaceChildren(e('h2','','Files'),p('Reading service files…'));try{
   const result=await api.files(s.id,path);if(!valid()||ticket!==request)return;folder=path;box.replaceChildren(e('h2','','Files'),p(result.path||path));
   let controls=row(btn('Refresh',()=>display(folder)),link('Full file manager','/files?instance='+encodeURIComponent(s.id),'button'));if(folder!=='/')append(controls,btn('Parent directory',()=>display(folder.split('/').slice(0,-1).join('/')||'/')));append(box,controls);
   const list=e('div','list');for(const file of result.entries||[]){const child=folder.replace(/\/$/,'')+'/'+file.name;append(list,append(e('div','service'),e('span','muted',file.type==='dir'?'DIR':'FILE'),e('span','meta',file.name),e('span','muted',file.type==='dir'?'':file.size+' B'),btn(file.type==='dir'?'Open':'Edit',async()=>{if(file.type==='dir')return display(child);try{const data=await api.readFile(s.id,child);if(!valid()||folder!==path||ticket!==request)return;const editor=area('File contents','content',data.content);let save=e('button','primary','Save changes');let form=append(e('form'),e('h3','',data.path||child),editor,e('div','form-feedback'),row(save,btn('Cancel',()=>display(folder))));box.replaceChildren(form);submitForm(form,async(values,feedback)=>{await api.writeFile(s.id,{path:child,content:values.content});append(feedback,e('div','notice','Changes saved.'));});}catch(err){error(box,err);}})));}
   append(box,list);if(!result.entries?.length)append(box,p('This directory is empty.'));
 }catch(err){if(valid()&&ticket===request){box.replaceChildren(e('h2','','Files'));error(box,err,()=>display(folder));}}};
 await display('/');
}
function login(){generation++;user=null;root.replaceChildren();let form=e('form','panel');let email=field('Email or username','email');email.lastChild.required=true;let password=field('Password','password','password');password.lastChild.required=true;let code=field('Authenticator or backup code (if enabled)','code');code.lastChild.autocomplete='one-time-code';let feedback=e('div'),submit=e('button','primary','Sign in');submit.type='submit';append(form,brand(),e('h1','','Welcome back'),p('Sign in to manage your services.'),email,password,code,feedback,submit,e('p'),row(link('Create account','/register','muted-link'),link('Recover password','/login','muted-link')));
form.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;feedback.replaceChildren();try{const r=await api.login(Object.fromEntries(new FormData(form)));api.setToken(r.token);user=(await api.me()).user;render();}catch(err){error(feedback,err);}finally{submit.disabled=false;}};append(root,append(e('main','login'),form));}
const nav=[['Overview','#overview'],['Services','#services'],['Order history','#orders'],['Billing','#billing'],['Support','#support'],['Browse hosting','/hosting'],['Account settings','/login#/settings']];
function shell(title,subtitle){root.replaceChildren();let [route]=location.hash.slice(1).split('/');let rail=append(e('aside','rail'),brand());let n=e('nav','nav');nav.forEach(([label,href])=>append(n,link(label,href,(href==='#'+route||!route&&href==='#overview')?'active':'')));if(user.role==='admin')append(n,link('Shade infrastructure','#infrastructure',route==='infrastructure'?'active':''),link('Administration','/admin'));append(rail,n,e('div','spacer'),link('Previous dashboard','/login#/overview','muted-link'));let top=append(e('header','topbar'),row(btn('Menu',()=>rail.classList.toggle('open'),'mobile-toggle'),e('span','muted','Control centre')),row(e('span','user',user.name||user.email),btn('Sign out',async()=>{try{await api.logout();}finally{api.setToken('');login();}})));let content=append(e('main','content'),e('div','eyebrow','Workspace'),e('h1','',title),p(subtitle));content.id='workspace';append(root,append(e('div','shell'),rail,append(e('div','main'),top,content)));return content;}
const money=(value,currency='USD')=>new Intl.NumberFormat(undefined,{style:'currency',currency}).format((Number(value)||0)/100);
const date=value=>value?new Date(value).toLocaleString():'—';
const runtimePanels=s=>{
 const role=s.category;
 const detail=role==='game'?['Game server','Game version',s.packageVersion||s.version,'Player connections use the published host port.']:role==='database'?['Database','Engine version',s.packageVersion||s.version,'Use your assigned network port and configured database credentials.']:role==='web'?['Web hosting','Web runtime',s.version,'Connect a domain in Network and publish content using Files or Deployments.']:['Application runtime','Runtime version',s.version,'Inspect startup logs and configure your environment before deployment.'];
 return panel(detail[0],p(detail[1]+': '+(detail[2]||'Not reported')),p(detail[3]),s.packageId&&p('Software package: '+s.packageId));
};
const serviceType=s=>({game:'Game server',web:'Website',app:'Application',database:'Database',bot:'Bot'}[s.category]||s.type||'Custom workload');
function serviceList(list){const d=e('div','list');for(const s of list){append(d,append(link('','#service/'+encodeURIComponent(s.id),'service'),e('div','service-icon',(s.category||'W').slice(0,1).toUpperCase()),append(e('div','meta'),e('h3','',s.name),p(serviceType(s)+' · '+(s.nodeName||'No assigned node'))),badge(s.status),e('span','muted','Open ›')));}return list.length?d:empty('Deploy your first service from the hosting catalogue.');}
function numberCard(title,n,subtitle){return append(e('div','panel metric'),p(title),e('strong','',n),p(subtitle));}
function table(headers,items){let t=e('table','table'),head=e('tr');headers.forEach(h=>append(head,e('th','',h)));append(t,append(e('thead'),head));let body=e('tbody');items.forEach(values=>append(body,append(e('tr'),values.map(v=>e('td','',v??'—')))));return append(e('div','scroll'),append(t,body));}
async function render(){if(!user)return login();const serial=++generation;const [route='overview',encoded,tab='overview']=location.hash.slice(1).split('/');let content;const valid=()=>serial===generation;try{
if(route==='service'){currentService=decodeURIComponent(encoded||'');currentTab=tab;content=shell('Service','Loading service details…');const {instance:s}=await api.instance(currentService);if(!valid())return;content=shell(s.name,serviceType(s)+' · '+(s.nodeName||'No assigned node'));append(content,row(badge(s.status),badge(s.healthStatus),link('All services','#services','button')));const tabs=e('div','tabs');for(const [id,name] of [['overview','Overview'],['console',s.gameConsole?'Game console':'Console'],...(s.gameConsole?[['terminal','Container terminal']]:[]),['files','Files'],['backups','Backups'],['network','Network'],['configuration','Configuration'],['deployments','Deployments']])append(tabs,link(name,'#service/'+encoded+'/'+id,id===tab?'active':''));append(content,tabs);const busy=['pending','creating','deploying'].includes(s.status);const actions=row();for(const action of ['start','stop','restart']){let b=btn(action[0].toUpperCase()+action.slice(1),async()=>{if(action!=='start'&&!confirm(action+' '+s.name+'?'))return;b.disabled=true;try{await api.action(s.id,action);render();}catch(err){error(content,err);b.disabled=false;}});b.disabled=busy;append(actions,b);}append(actions,btn('Refresh status',render));append(content,actions);if(busy)append(content,p('Shade is processing this service. Refresh status to check completion.'));
if(tab==='overview'){const {metrics}=await api.metrics(s.id);if(!valid())return;const latest=metrics.at(-1);append(content,append(e('div','grid'),numberCard('CPU allocation',s.cpuCores+' cores',latest?'Last sample: '+latest.cpu+'%':'No telemetry received'),numberCard('Memory allocation',s.memoryMb+' MB',latest?'Last sample: '+latest.mem:'No telemetry received'),numberCard('Storage allocation',s.diskGb+' GB',latest?'Last sample: '+latest.disk:'No telemetry received')),runtimePanels(s),panel('Runtime image',p(s.image||'No image configured')));}
else if(tab==='console'||tab==='terminal'){
 const native=tab==='console'&&s.gameConsole==='minecraft-java';
 const {logs}=await api.logs(s.id,200);if(!valid())return;
 const pre=e('pre','console',logs.map(l=>l.line??l.message??l.text??JSON.stringify(l)).join('\n')||'No logs reported.');
 const input=field(native?'Minecraft command':'Shell command','command');
 input.lastChild.required=true;input.lastChild.maxLength=native?512:8000;
 input.lastChild.placeholder=native?'list, say Hello, whitelist list':'pwd';
 const output=e('pre','console','Command output will appear here.');
 const form=append(e('form'),input,e('div','form-feedback'),e('button','primary','Send command'));
 const quick=row();if(native)for(const cmd of ['list','whitelist list','difficulty'])append(quick,btn(cmd,()=>{input.lastChild.value=cmd;form.requestSubmit();}));
 const controls=panel(native?'Minecraft Java console':'Container terminal',p(native?'Send game commands through local RCON. No public RCON port is required.':'Commands run in the container shell, not the game server.'),quick,form,output);
 append(content,panel('Server logs',pre,row(btn('Refresh logs',async()=>{try{const data=await api.logs(s.id,200);if(valid())pre.textContent=(data.logs||[]).map(l=>l.line??l.message??l.text??JSON.stringify(l)).join('\n')||'No logs reported.';}catch(err){error(content,err);}}))),controls);
 submitForm(form,async({command},feedback)=>{
   const result=await (native?api.gameConsole(s.id,command):api.console(s.id,command));
   if(!valid())return;output.textContent=result.output||'(No output returned.)';input.lastChild.value='';
   append(feedback,e('div','notice','Command completed.'));
 });
}
else if(tab==='files'){await fileBrowser(content,s,valid);}
else if(tab==='backups'){let {backups}=await api.backups(s.id);if(!valid())return;let b=btn('Create backup',async()=>{b.disabled=true;try{await api.createBackup(s.id,'Manual '+new Date().toISOString());render();}catch(err){error(content,err);b.disabled=false;}},'primary');append(content,panel('Backups',b,backups.length?append(e('div','list'),backups.map(x=>append(e('div','service'),e('span','meta',x.name),badge(x.status),x.status==='ready'&&btn('Restore',async ev=>{if(!confirm('Restore this backup? Current service files may be overwritten.'))return;ev.target.disabled=true;try{await api.restoreBackup(s.id,x.id);render();}catch(err){error(content,err);ev.target.disabled=false;}})))):p('No backups yet.')));}
else if(tab==='configuration'){
 const managedJava=['minecraft-vanilla','minecraft-paper','minecraft-purpur'].includes(s.packageId);
 const startup=managedJava?null:area('Startup command','command',s.command||'');
 const form=append(e('form'),field('Service name','name','text',s.name),startup,area('Environment variables (JSON)','env',JSON.stringify(s.env||{},null,2)),e('div','form-feedback'),e('button','primary','Save configuration'));
 append(content,panel('Service configuration',p('Resource allocations are controlled by your plan. Persistent service files are retained.'),managedJava&&p('Managed Minecraft Java startup uses '+Math.floor(s.memoryMb*.75)+' MB maximum heap. The rest is reserved for Java and the runtime.'),form));
 const apply=btn('Apply configuration',async ev=>{if(!confirm('Recreate the service container with its saved configuration?'))return;ev.target.disabled=true;try{await api.reprovision(s.id);render();}catch(err){error(content,err);ev.target.disabled=false;}});
 apply.disabled=busy;
 append(content,panel('Apply saved configuration',p('Recreating the container interrupts service. Save changes first and make a backup before applying.'),apply));
 if(managedJava){
   const recreate=btn('Reinstall container',async ev=>{if(!confirm('Recreate the Minecraft container? Existing world, server.jar and configuration are retained.'))return;ev.target.disabled=true;try{await api.reinstall(s.id);render();}catch(err){error(content,err);ev.target.disabled=false;}},'button');
   recreate.disabled=busy;
   append(content,panel('Repair Minecraft runtime',p('Recreate the runtime while keeping the existing server files. Shade confirms the operation when it finishes; this does not update the Minecraft JAR.'),recreate));
 }
 submitForm(form,async(values,feedback)=>{let env;try{env=JSON.parse(values.env);}catch{throw Error('Environment variables must be valid JSON.');}if(!env||typeof env!=='object'||Array.isArray(env))throw Error('Environment variables must be an object.');const result=await api.updateInstance(s.id,{name:values.name,...(managedJava?{}:{command:values.command}),env});append(feedback,e('div','notice',result.restartRequired?'Saved to the control plane. Apply configuration to recreate the container.':'Saved.'));});
}
else if(tab==='deployments'){
 let {deployments}=await api.deployments();if(!valid())return;deployments=(deployments||[]).filter(d=>(d.instanceId||d.instance_id)===s.id);
 append(content,panel('Deployment history',deployments.length?table(['Reference','Status'],deployments.map(d=>[d.id,d.status])):p('No deployments recorded.'),btn('Deploy current configuration',async ev=>{if(!confirm('Deploy the current service configuration?'))return;ev.target.disabled=true;try{await api.deploy(s.id,{});render();}catch(err){error(content,err);ev.target.disabled=false;}})));
}
else if(tab==='network'){
 const result=await api.domains();if(!valid())return;
 append(content,panel('Port allocations',s.ports?.length?table(['Container','Host','Protocol'],s.ports.map(x=>[x.container??x.containerPort,x.host||'Awaiting Shade',x.protocol])):p('No ports assigned.')));
 if(s.category==='web'||s.category==='app'){
 const domains=(result.domains||[]).filter(d=>d.instance_id===s.id);
 const list=e('div','list');
 for(const d of domains){const card=append(e('div','record'),e('h3','',d.domain),row(badge(d.verified?'verified':'unverified'),badge(d.tunnel_status||'pending')));
 if(!d.verified){append(card,p('Add a TXT record at _light.'+d.domain),e('code','dns-token','lt-verify='+d.id),btn('Check DNS ownership',async ev=>{ev.target.disabled=true;try{const r=await api.verifyDomain(d.id);if(!r.verified){append(card,p('TXT record not found yet. Check DNS and try again.'));ev.target.disabled=false;}else render();}catch(err){error(card,err);ev.target.disabled=false;}}));}
 append(list,card);}
 const form=append(e('form'),field('Hostname','domain'),e('div','form-feedback'),e('button','primary','Add domain'));form.elements.domain.required=true;
 append(content,panel('Custom domains',p('DNS ownership verification is required. Routing availability depends on the platform’s configured DNS zone.'),domains.length?list:p('No domains attached.'),form));
 submitForm(form,async values=>{await api.createDomain({domain:values.domain,instanceId:s.id});render();});
 }
}

return;}
if(route==='infrastructure'&&user.role==='admin'){
 content=shell('Shade infrastructure','Enroll nodes, monitor reservations and inspect uncertain operations.');
 const [{nodes},{operations}]=await Promise.all([api.nodes(),api.nodeOperations()]);if(!valid())return;
 const list=e('div','list');for(const n of nodes){let card=append(e('div','record'),e('h3','',n.name),row(badge(n.status),badge(n.availability)),p(n.cpu_cores+' cores · '+n.memory_mb+' MB · '+n.disk_gb+' GB'),p('Last heartbeat: '+date(n.last_heartbeat)));
 append(card,row(btn(n.availability==='active'?'Drain node':'Allow allocations',async ev=>{if(!confirm('Change allocation availability for '+n.name+'? Existing services are not moved.'))return;ev.target.disabled=true;try{if(n.availability==='active')await api.drainNode(n.id);else await api.updateNode(n.id,{availability:'active'});render();}catch(err){error(card,err);ev.target.disabled=false;}})));
 append(list,card);}
 append(content,panel('Registered nodes',nodes.length?list:p('No Shade nodes registered.'),btn('Refresh',render)));
 const form=append(e('form'),field('Node name','name'),field('Node host','host'),field('Region','region','text','local'),e('div','form-feedback'),e('button','primary','Register node'));
 form.elements.name.required=true;form.elements.host.required=true;
 append(content,panel('Enroll Shade',p('This creates a node identity. Install Shade on the host and enter the returned token to connect; registration alone does not make a node online.'),form));
 submitForm(form,async(values,feedback)=>{const r=await api.createNode(values);append(feedback,e('strong','','Node registered. Copy this token now:'),e('code','dns-token',r.token),btn('Hide token and refresh',render));form.querySelector('button').hidden=true;});
 append(content,panel('Command queue',p('Uncertain commands are never replayed automatically. Inspect the node before resolving a lost operation.'),operations.length?table(['Node','Service','Operation','State','Last update'],operations.map(x=>[x.node_name,x.service_name,x.type,x.status,date(x.updated_at)])):p('No outstanding operations.')));return;
}
if(route==='orders'||route==='billing'||route==='support'){
 content=shell({orders:'Order history',billing:'Billing',support:'Support'}[route],'Manage your workspace.');
 if(route==='support'&&encoded){
 const {ticket:t}=await api.ticket(decodeURIComponent(encoded));if(!valid())return;
 const log=e('div','list');for(const m of t.messages||[])append(log,append(e('article','record'),row(e('strong','',m.isStaff?'Support':m.author?.name||'Customer'),p(date(m.createdAt))),e('p','message',m.message)));
 append(content,row(link('All tickets','#support','button'),badge(t.status)),panel(t.subject,log));
 if(t.status!=='closed'){const form=append(e('form'),area('Your reply','message'),e('div','form-feedback'),e('button','primary','Send reply'));form.elements.message.required=true;append(content,panel('Reply',form));submitForm(form,async values=>{await api.replyTicket(t.id,values.message);render();});}return;
 }
 if(route==='orders'&&encoded){
 const {order:o}=await api.order(decodeURIComponent(encoded));if(!valid())return;
 append(content,row(link('All orders','#orders','button'),badge(o.status)),panel(o.serviceName||'Order',p(money(o.total,o.currency)),p(o.paidAt?'Payment recorded '+date(o.paidAt):'Awaiting payment'),o.failureReason&&p(o.failureReason),o.instanceId&&link('Open service','#service/'+encodeURIComponent(o.instanceId),'button')));
 append(content,panel('Provisioning timeline',table(['Time','Status','Details'],(o.events||[]).map(x=>[date(x.ts),x.status,x.message]))));
 if(o.status==='failed'&&o.paidAt)append(content,btn('Retry provisioning',async ev=>{ev.target.disabled=true;try{await api.retryOrder(o.id);render();}catch(err){error(content,err);ev.target.disabled=false;}}));return;
 }
 const result=await ({orders:api.orders,billing:api.invoices,support:api.tickets}[route])();if(!valid())return;
 const values=result.orders||result.invoices||result.tickets||[];
 if(route==='support'){const form=append(e('form'),field('Subject','subject'),area('Message','message'),e('div','form-feedback'),e('button','primary','Create ticket'));form.elements.subject.required=true;form.elements.message.required=true;append(content,panel('New support ticket',form));submitForm(form,async data=>{await api.createTicket(data);render();});}
 if(route==='billing'){const {subscription:s,plan}=await api.subscription();if(!valid())return;append(content,panel('Current subscription',p(plan?.name||s?.planId||'Custom plan'),badge(s?.status),p(money(s?.priceMonthly,s?.currency)+' / month'),link('Browse available plans','/hosting','button')));}
 const records=route==='billing'?table(['Invoice','Amount','Status','Issued'],values.map(x=>[x.number||x.id,money(x.amount,x.currency),x.status,date(x.issued_at)])):append(e('div','list'),values.map(x=>append(link('','#'+route+'/'+encodeURIComponent(x.id),'service'),e('span','meta',x.serviceName||x.subject||x.id),badge(x.status),e('span','muted','Open ›'))));
 append(content,panel('Records',values.length?records:p('No records available.'),route==='billing'&&link('Billing history','/login#/billing','button')));return;
}

content=shell(route==='services'?'Your services':'Your infrastructure',route==='services'?'All workloads in this workspace.':'Every service, one place.');const [{instances},stats]=await Promise.all([api.instances(),api.stats()]);if(!valid())return;if(route!=='services')append(content,append(e('div','grid'),numberCard('Total services',instances.length,'In this workspace'),numberCard('Running',instances.filter(s=>s.status==='running').length,'Reported by the control plane'),numberCard('Online nodes',stats.nodes?.online??0,'Available infrastructure')));append(content,append(e('div','row between'),e('h2','','Services'),link('Deploy a service','/hosting','button primary')),serviceList(instances));
}catch(err){if(valid()&&content)error(content,err,render);}}
addEventListener('hashchange',render);addEventListener('lt:unauthorized',login);
(async()=>{if(!api.token())return login();try{user=(await api.me()).user;render();}catch{login();}})();
