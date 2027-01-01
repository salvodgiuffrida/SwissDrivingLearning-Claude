// Progress sync between devices (website only; the service is worker/sync.js). Progress is always saved on the device first.
// S.t holds when each entry last changed. Entries from before sync existed have no time and count as the oldest.
const SYNC=/^https?:/.test(location.protocol)&&!!document.querySelector('link[rel=manifest]'),C32='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const MAPS={a:'ans',s:'sim',r:'read'};
let syMsg='',syBusy=false,syAgain=false,syTimer=0,syAsk=false;
const stamp=k=>{S.t[k]=Date.now()+(S.sync?.off||0);if(S.sync){S.sync.dirty=1;clearTimeout(syTimer);syTimer=setTimeout(syncNow,4000)}};
const cleanCode=s=>String(s).toUpperCase().replace(/^.*#SYNC-/,'').replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
const showCode=c=>c.replace(/(.{4})(?=.)/g,'$1-');
function syRows(){const r={};
 for(const p in MAPS)for(const id in S[MAPS[p]]){const k=p+':'+id;r[k]=[S[MAPS[p]][id],S.t[k]||1]}
 for(const e of S.exams)r['e:'+e.t]=[e.n,e.t];
 if(S.tour||S.t.tour)r.tour=[S.tour,S.t.tour||1];return r}
function syApply(rows,sent){const cur=syRows(),J=JSON.stringify;let n=0;
 for(const k in rows){const [v,t]=rows[k];
  // changed here while the request was under way: keep ours, the next sync sends it
  if(J(cur[k])==J(rows[k])||J(cur[k])!=sent[k])continue;
  if(k=='tour'){if(document.body.classList.contains('insim'))continue;S.tour=v}
  else if(k.startsWith('e:')){const e=S.exams.find(x=>x.t==k.slice(2));if(e)e.n=v;else S.exams.push({t:+k.slice(2),n:v})}
  else{const m=MAPS[k[0]];if(!m)continue;S[m][k.slice(2)]=v}
  if(!k.startsWith('e:'))S.t[k]=t;n++}
 S.exams.sort((a,b)=>a.t-b.t);return n}
async function syCall(path,body,keepalive=false){const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),keepalive});const j=await r.json();if(!r.ok)throw Object.assign(Error(j.e),{e:j.e});return j}
async function syRun(code,create,keepalive){const rows=syRows(),sent={};for(const k in rows)sent[k]=JSON.stringify(rows[k]);
 const r=await syCall('api/sync',{code,create,rows},keepalive);return {r,n:()=>syApply(r.rows,sent),same:()=>{const c=syRows();return Object.keys(c).every(k=>JSON.stringify(c[k])==JSON.stringify(r.rows[k]))}}}
const syShow=()=>{const p=location.hash.slice(1).split('-')[0]||'home';if(['home','lessons','drive','practice','exam','sync'].includes(p)&&!$('#dlg').open&&document.activeElement?.tagName!='INPUT')render()};
async function syncNow(leaving=false){clearTimeout(syTimer);if(!SYNC||!S.sync)return;if(syBusy){syAgain=true;return}
 const code=S.sync.code;syBusy=true;syStat();
 try{const x=await syRun(code,true,leaving===true);
  if(S.sync?.code==code){const n=x.n();S.sync.off=x.r.now-Date.now();S.sync.at=Date.now();S.sync.dirty=x.same()?0:1;syMsg='';save();if(n)syShow()}
 }catch(e){if(S.sync?.code==code){if(e.e=='gone'){S.sync=null;syMsg='syGone';save();syShow()}else{syMsg='syWait';syTimer=setTimeout(syncNow,60000)}}}
 syBusy=false;syStat();if(syAgain){syAgain=false;syTimer=setTimeout(syncNow,500)}}
async function syLink(code,create){if(syBusy)return;syBusy=true;syMsg='syWork';syStat();
 try{if(code.length!=20)throw {e:'unknown'};const x=await syRun(code,create);x.n();S.sync={code,off:x.r.now-Date.now(),at:Date.now(),dirty:0};syMsg='';save();syBusy=false;if(location.hash!='#sync')history.replaceState(null,'','#sync');render();scrollTo(0,0)}
 catch(e){syBusy=false;syMsg=e.e=='unknown'?'syBad':e.e=='gone'?'syGone':'syOff';syStat()}}
function newCode(){const a=crypto.getRandomValues(new Uint8Array(20));return [...a].map(x=>C32[x&31]).join('')}
const syStatus=()=>syMsg?T(syMsg):S.sync?T(syBusy?'syWork':'syAt',{t:new Date(S.sync.at).toLocaleString(['en-GB','de-CH','it-CH'][S.lang],{dateStyle:'short',timeStyle:'short'})}):'';
function syStat(){const e=$('#syst');if(e)e.innerHTML=syStatus()}
function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x+4} ${y+4}h1v1h-1z`;return `<svg viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="${T('syQr')}"><path fill="#fff" d="M0 0h${n+8}v${n+8}H0z"/><path d="${p}" shape-rendering="crispEdges"/></svg>`}
const syHome=()=>SYNC?`<h2>${T('sync')}</h2><p>${S.sync?`<span id="syst">${syStatus()}</span>`:T('syHome')}</p><button class="btn alt" data-go="sync">${T(S.sync?'syMore':'sySet')}</button>`:'';
pages.sync=given=>{if(!SYNC)return pages.home();const g=cleanCode(given||''),on=S.sync&&(!g||g==S.sync.code);
 const join=`<form id="syform"><label for="sycode">${T('syHave')}</label><div><input id="sycode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="120" value="${esc(showCode(g))}" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"><button class="btn">${T('syJoin')}</button></div></form>`;
 return `<section class="wrap narrow sync"><h1>${T('sync')}</h1>${on?`<p class="big">${T('syOn')}</p>
 <div class="syc"><div class="qr">${qrSvg(location.origin+location.pathname+'#sync-'+S.sync.code)}</div><div><p>${T('syHow')}</p><code>${showCode(S.sync.code)}</code><button class="btn alt" data-sync="copy">${T('syCopy')}</button></div></div>
 <p class="note">${T('syIos')}</p><p class="note">${T('sySecret')}</p>
 <p id="syst" role="status">${syStatus()}</p><div class="acts"><button class="btn" data-sync="now">${T('syNow')}</button><button class="btn alt" data-sync="off">${T('syStop')}</button></div>
 ${syAsk?`<div class="ask" role="alertdialog"><p>${T('syDelQ')}</p><button class="btn" data-sync="keep">${T('syNo')}</button><button class="btn alt" data-sync="del">${T('syDel')}</button></div>`:`<p><button class="txt" data-sync="ask">${T('syDel')}</button></p>`}`
 :`<p class="big">${T(g?'syGiven':'syIntro')}</p>${S.sync&&g?`<p>${T('sySwitch')}</p>`:''}${g?join:`<div class="acts"><button class="btn go" data-sync="new">${T('syNew')}</button></div>${join}`}<p id="syst" role="status">${syStatus()}</p><p class="note">${T('syMerge')}</p>`}</section>`};
const syActs={new:()=>syLink(newCode(),true),now:()=>syncNow(),ask(){syAsk=true;render();$('.ask button').focus()},keep(){syAsk=false;render()},
 off(){S.sync=null;syMsg='syLeft';syAsk=false;save();render()},
 copy(){navigator.clipboard.writeText(showCode(S.sync.code)).then(()=>{$('[data-sync=copy]').textContent=UI.syCopied[S.lang]}).catch(()=>{const r=document.createRange();r.selectNodeContents($('.sync code'));getSelection().removeAllRanges();getSelection().addRange(r)})},
 async del(){syAsk=false;const code=S.sync.code;try{await syCall('api/sync/delete',{code});S.sync=null;syMsg='syGone';save()}catch{syMsg='syOff'}render()}};
if(SYNC){
 addEventListener('submit',e=>{if(e.target.id!='syform')return;e.preventDefault();syLink(cleanCode($('#sycode').value),false)});
 addEventListener('hashchange',()=>{syAsk=false;if(syMsg!='syWait')syMsg=''},true);
 addEventListener('online',()=>syncNow());
 document.addEventListener('visibilitychange',()=>{if(!S.sync)return;if(!document.hidden)syncNow();else if(S.sync.dirty)syncNow(true)});
 setTimeout(syncNow,0);
}
