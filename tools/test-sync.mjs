// Tests progress sync: the service's rules, then two separate browsers against a local copy of the website and its service.
// Needs playwright (NODE_PATH or PLAYWRIGHT=path) and wrangler (WRANGLER=path, otherwise npx). Run the build first.
import {spawn} from 'child_process';import {createRequire} from 'module';import path from 'path';import fs from 'fs';import os from 'os';import {fileURLToPath} from 'url';
const R=path.dirname(path.dirname(fileURLToPath(import.meta.url))),{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright'),port=8799,U=process.env.SITE||`http://localhost:${port}/`;
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async f=>{for(let i=0;i<80;i++){if(await f().catch(()=>0))return true;await sleep(150)}return false};
let srv,tmp;if(!process.env.SITE){tmp=fs.mkdtempSync(os.tmpdir()+'/sync-');const a=['dev','--port',port,'--persist-to',tmp],o={cwd:R,stdio:'ignore',detached:true,env:{...process.env,WRANGLER_SEND_METRICS:'false',CI:'1'}};srv=process.env.WRANGLER?spawn(process.env.WRANGLER,a,o):spawn('npx',['--yes','wrangler',...a],o);if(!await until(async()=>(await fetch(U)).ok)&&!await until(async()=>(await fetch(U)).ok)){console.log('server did not start');process.exit(1)}}
const call=async(p,b,h={})=>{const r=await fetch(U+p,{method:'POST',headers:{'content-type':'application/json',...h},body:typeof b=='string'?b:JSON.stringify(b)});return {s:r.status,j:await r.json().catch(()=>null)}};
const mk=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(x=>'0123456789ABCDEFGHJKMNPQRSTVWXYZ'[x&31]).join('');
const used=[];let b;
try{
 // service
 const c=mk();used.push(c);const t=Date.now()-1e6,S=(rows,create)=>call('api/sync',{code:c,rows,create});
 ok('unknown code is refused',(await S({})).s==404);
 let r=await S({'a:b1':[1,t],'a:b2':[0,1],'e:1767225600000':[3,t],'x:bad':[1,t],'a:b3':[7,t],'a:SSV 72':[1,t]},true);
 ok('creates, drops invalid rows',r.s==200&&Object.keys(r.j.rows).sort().join()=='a:SSV 72,a:b1,a:b2,e:1767225600000',JSON.stringify(r));
 r=await S({'a:b1':[0,t-5],'a:b2':[1,1]});ok('older result loses, equal time keeps the mistake',r.j.rows['a:b1'][0]===1&&r.j.rows['a:b2'][0]===0);
 r=await S({'a:b1':[0,t+5],'a:b2':[0,Date.now()+9e9]});ok('newer result wins, future times are capped',r.j.rows['a:b1'][0]===0&&r.j.rows['a:b2'][1]<=r.j.now);
 const all={};for(const [f,m] of [['questions',q=>'a:'+q.id],['signs',s=>'a:sg:'+s[0]],['lessons',l=>'r:'+l.id]])for(const x of (await import(R+`/content/${f}.js`)).default)all[m(x)]=[1,t];for(const i in (await import(R+'/content/scenarios.js')).SCENARIOS)all['s:'+i]=[1,t];
 r=await S(all);const lost=Object.keys(all).filter(k=>!r.j.rows?.[k]);ok(`all ${Object.keys(all).length} questions, signs, lessons and situations are accepted`,!lost.length,lost.slice(0,5).join());
 ok('bad requests are refused',(await call('api/sync','{')).s==400&&(await call('api/sync',{code:'abc'})).s==404&&(await call('api/sync','{}',{'content-type':'text/plain'})).s==415&&(await call('api/sync','"'+'x'.repeat(400000)+'"')).s==413);
 ok('other addresses give 404',(await fetch(U+'api/other')).status==404&&(await fetch(U+'nothing')).status==404);
 await call('api/sync/delete',{code:c});ok('deleted code stays deleted',(await S({'a:b1':[1,t]},true)).s==410);
 // two devices
 b=await chromium.launch();const errs=[];
 const dev=async old=>{const x=await b.newContext({locale:'en-GB',viewport:{width:390,height:800},serviceWorkers:'block'});const p=await x.newPage();p.on('pageerror',e=>errs.push(e.message));if(old)await x.addInitScript(o=>{if(location.protocol!='about:'&&!localStorage.getItem('ch-theory-v1'))localStorage.setItem('ch-theory-v1',JSON.stringify(o))},old);await p.goto(U);return p};
 const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ch-theory-v1')||'{}'));
 // progress saved before sync existed
 const A=await dev({lang:0,ans:{b1:1,b2:0},read:{basics:1},exams:[{t:1767225600000,n:4}],sim:{},tour:null}),B=await dev({lang:1,ans:{b2:1,b4:1},read:{},exams:[{t:1767225700000,n:20}],sim:{},tour:null});
 await A.goto(U+'#sync');await A.click('[data-sync=new]');await A.waitForSelector('.qr svg');const code=(await st(A)).sync.code;used.push(code);
 await B.goto(U+'#sync');await B.fill('#sycode','0000-0000-0000-0000-0000');await B.click('#syform button');ok('mistyped code is explained',await until(async()=>/gibt es nicht/.test(await B.textContent('#syst'))));
 await B.goto(U+'#sync-'+code);await B.click('#syform button');await B.waitForSelector('.qr svg');
 ok('link leaves no code in the address',!B.url().includes(code));
 await A.click('[data-sync=now]');ok('old progress of both devices is joined',await until(async()=>{const [x,y]=[await st(A),await st(B)];return [x,y].every(s=>s.ans.b1===1&&s.ans.b2===0&&s.ans.b4===1&&s.exams.length==2)}),JSON.stringify([await st(A),await st(B)]));
 ok('language stays separate',(await st(A)).lang===0&&(await st(B)).lang===1);
 // answer on A through the real screen, arrives on B
 await A.goto(U+'#practice');await A.click('[data-start=signs]');const id=await A.evaluate(()=>JSON.parse(localStorage.getItem('ch-theory-v1')).session.items[0].id);await A.click('[data-a="0"]');await A.click('[data-act=check]');const v=(await st(A)).ans[id];
 ok('an answer syncs by itself',await until(async()=>(await st(A)).sync.dirty===0));await B.goto(U+'#home');await B.reload();ok('and arrives on the other device',await until(async()=>(await st(B)).ans[id]===v));
 // offline on B, newer result later wins on A
 await B.context().setOffline(true);await B.evaluate(()=>{location.hash='#lesson-'+document.querySelector('[data-topic]').dataset.topic});await B.click('[data-read]');const rd=Object.keys((await st(B)).read).length;
 ok('offline work is saved and waits',await until(async()=>(await st(B)).sync.dirty===1)&&rd>0);await sleep(4500);await B.goto('about:blank').catch(()=>{});await B.context().setOffline(false);await B.goto(U);
 ok('it is sent when back online',await until(async()=>(await st(B)).sync.dirty===0));await A.goto(U+'#sync');await A.reload();ok('and reaches the other device',await until(async()=>Object.keys((await st(A)).read).length>=rd));
 // simulator results and the long drive
 const C=await dev();await C.goto(U+'#sync-'+code);await C.click('#syform button');await C.waitForSelector('.qr svg');await C.goto(U+'#sim-newtour');ok('long drive place is synced',await until(async()=>(await st(C)).tour&&(await st(C)).sync.dirty===0));
 await A.reload();ok('and can be continued elsewhere',await until(async()=>(await st(A)).tour?.ids.length>50));
 // pictures
 if(process.env.SHOTS){const sh=(p,n)=>p.screenshot({path:`${process.env.SHOTS}/${n}.png`,fullPage:true});await A.goto(U+'#sync');await sh(A,'linked');await B.goto(U+'#home');await sh(B,'home-de');await A.setViewportSize({width:1200,height:800});await sh(A,'linked-wide');const D=await dev({lang:2});await D.goto(U+'#sync');await sh(D,'new-it')}
 // delete
 await A.goto(U+'#sync');await A.click('[data-sync=ask]');await A.click('[data-sync=del]');ok('delete unlinks this device, progress stays',await until(async()=>{const s=await st(A);return s.sync===null&&s.ans.b1===1}));
 await B.goto(U+'#sync');await B.reload();ok('and the others, which keep theirs',await until(async()=>{const s=await st(B);return s.sync===null&&s.ans.b1===1}));
 const F=await b.newPage();F.on('pageerror',e=>errs.push(e.message));if(fs.existsSync(R+'/dist/swiss-driving-theory.html')){await F.goto('file://'+R+'/dist/swiss-driving-theory.html');ok('single file shows no sync',!await F.$('[data-go=sync]')&&!!await F.$('.board'))}
 ok('no script errors',!errs.length,errs.join(' | '));
}catch(e){bad++;console.log('FAIL',e.message)}
for(const c of used)await call('api/sync/delete',{code:c}).catch(()=>{});
await b?.close();if(srv)try{process.kill(-srv.pid)}catch{}if(tmp)fs.rmSync(tmp,{recursive:true,force:true});
console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
