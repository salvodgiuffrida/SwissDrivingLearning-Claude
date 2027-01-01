// Progress sync. Static files are served before this code runs, so only /api/ gets here.
// Each sync code has its own small database (a Durable Object). A row is key -> [value, time]; the newest time wins.
import {DurableObject} from 'cloudflare:workers';
const CODE=/^[0-9A-HJKMNP-TV-Z]{20}$/,MAX_BODY=300000,MAX_ROWS=6000;
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
// a: answer, s: simulator situation, r: lesson read, e: mock exam (key holds its time), tour: place in the long drive
function valid(k,v){
 if(/^[as]:[\w.: -]{1,60}$/.test(k))return v===0||v===1;
 if(/^r:[\w. -]{1,60}$/.test(k))return v===1;
 if(/^e:\d{12,14}$/.test(k))return Number.isInteger(v)&&v>=0&&v<1000;
 return k=='tour'&&(v===null||typeof v=='object'&&Array.isArray(v.ids)&&Number.isInteger(v.i)&&!!v.res&&typeof v.res=='object'&&JSON.stringify(v).length<20000);
}
export default{async fetch(req,env){
 const p=new URL(req.url).pathname;
 if(p!='/api/sync'&&p!='/api/sync/delete')return new Response('Not found',{status:404});
 if(req.method!='POST')return json({e:'method'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return json({e:'type'},415);
 if(+req.headers.get('content-length')>MAX_BODY)return json({e:'size'},413);
 const text=await req.text();if(text.length>MAX_BODY)return json({e:'size'},413);
 let b;try{b=JSON.parse(text)}catch{return json({e:'json'},400)}
 if(!b||typeof b.code!='string'||!CODE.test(b.code))return json({e:'unknown'},404);
 // the code itself is never stored, only its hash names the database
 const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.code)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const s=env.SYNC.get(env.SYNC.idFromName(h));
 const r=p.endsWith('delete')?await s.erase():await s.sync(b.rows&&typeof b.rows=='object'?b.rows:{},b.create===true);
 return json(r,{unknown:404,gone:410,size:413}[r.e]||200);
}};
export class SyncStore extends DurableObject{
 state(){const q=this.ctx.storage.sql;if(!q.exec("SELECT 1 FROM sqlite_master WHERE name='rows'").toArray().length)return 'none';return q.exec("SELECT 1 FROM rows WHERE k='gone'").toArray().length?'gone':'ok'}
 sync(rows,create){
  const st=this.state(),q=this.ctx.storage.sql,now=Date.now();
  if(st=='gone')return {e:'gone'};if(st=='none'&&!create)return {e:'unknown'};
  return this.ctx.storage.transactionSync(()=>{
   if(st=='none')q.exec('CREATE TABLE rows(k TEXT PRIMARY KEY,v TEXT NOT NULL,t INTEGER NOT NULL) WITHOUT ROWID');
   const have=new Map(q.exec('SELECT k,v,t FROM rows').toArray().map(r=>[r.k,r]));
   for(const k in rows){const r=rows[k];if(!Array.isArray(r)||!Number.isInteger(r[1])||r[1]<1||!valid(k,r[0]))continue;
    const v=JSON.stringify(r[0]),t=Math.min(r[1],now),o=have.get(k);
    // same time on both sides: the lower value, so a mistake stays on the list to repeat
    if(o?!(t>o.t||t==o.t&&v<o.v):have.size>=MAX_ROWS)continue;
    have.set(k,{k,v,t});q.exec('INSERT OR REPLACE INTO rows VALUES(?,?,?)',k,v,t)}
   const out={};for(const r of have.values())out[r.k]=[JSON.parse(r.v),r.t];
   return {now,rows:out}})}
 // keeps a marker, so that the other devices stop instead of uploading everything again
 erase(){if(this.state()!='ok')return {ok:1};const q=this.ctx.storage.sql;this.ctx.storage.transactionSync(()=>{q.exec('DELETE FROM rows');q.exec("INSERT INTO rows VALUES('gone','1',?)",Date.now())});return {ok:1}}
}
