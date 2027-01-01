// node build.mjs  ->  dist/swiss-driving-theory.html (one file, works offline) and docs/ (installable website, served by GitHub Pages)
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import crypto from 'crypto';
const R=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(R,f),'utf8'),b64=f=>fs.readFileSync(path.join(R,f)).toString('base64');
const imp=async f=>(await import('./content/'+f+'.js')).default;
const [SIGNS,LESSONS,QUESTIONS,UI]=await Promise.all(['signs','lessons','questions','ui'].map(imp));
const all=JSON.parse(rd('assets/signs.json')),ART={};
for(const r of SIGNS){if(!all[r[1]])throw Error('no artwork '+r[1]);ART[r[1]]=all[r[1]]}
const codes=new Set(SIGNS.map(r=>r[0]));
for(const [n,l] of [['sign',SIGNS.map(r=>r[0])],['question',QUESTIONS.map(q=>q.id)],['lesson',LESSONS.map(l=>l.id)]]){const d=l.filter((x,i)=>l.indexOf(x)!=i);if(d.length)throw Error(`${n} used twice: ${d}`)}
for(const q of QUESTIONS)if(!LESSONS.find(l=>l.id==q.c)||q.a.length!=3||!q.a.some(a=>a[3]))throw Error('question '+q.id);
for(const c of [...LESSONS.flatMap(l=>[l.icon,...l.s.flatMap(s=>s.signs||[])]),...QUESTIONS.flatMap(q=>q.fig?.startsWith('sign:')?[q.fig.slice(5)]:[])])if(!codes.has(c))throw Error('unknown sign '+c);
// simulator: three.js and src/sim, kept as text until the simulator is opened
const {SCENARIOS,REASONS}=await import('./content/scenarios.js');
const simJs=rd('assets/three.min.js')+`\nwindow.__sim=(SIGNS,ART)=>{${['engine','look','kit','scenarios','game'].map(f=>rd(`src/sim/${f}.js`)).join('\n')}};`;
const w0={};new Function('window',simJs+';window.THREE=THREE')(w0);const SC=w0.__sim([],{}).DEFS.map(d=>({id:d.id,l:d.l,signs:d.signs}));
for(const s of SC){const [a,b]=s.l.split(':');if(!LESSONS.find(l=>l.id==a)?.s[b])throw Error('no lesson section '+s.l);if(!SCENARIOS[s.id])throw Error('no text '+s.id);for(const c of s.signs)if(!codes.has(c))throw Error('unknown sign '+c)}
// videos made by tools/make-videos.mjs
const VD=R+'/assets/videos/',vids=fs.existsSync(VD+'index.json')?JSON.parse(fs.readFileSync(VD+'index.json')):{},VIDEOS={},THUMBS={};
for(const s of SC)if(vids[s.id]){const b=fs.readFileSync(VD+s.id+'.mp4'),h=crypto.createHash('sha1').update(b).digest('hex').slice(0,8);VIDEOS[s.id]={k:vids[s.id].k,f:`videos/${s.id}.${h}.mp4`};THUMBS[s.id]='data:image/webp;base64,'+b64(`assets/videos/${s.id}.webp`)}
// textures and models of the simulator (tools/make-assets.mjs)
const SB=fs.readFileSync(R+'/assets/sim.bin'),SIMBIN=`sim.${crypto.createHash('sha1').update(SB).digest('hex').slice(0,8)}.bin`;
const js=(n,v)=>`const ${n}=${JSON.stringify(v).replace(/</g,'\\u003c')};\n`;
const SCENE=rd('src/scene.svg'),ICONS=JSON.parse(rd('src/icons.json'));
const data=js('SIGNS',SIGNS)+js('LESSONS',LESSONS)+js('QUESTIONS',QUESTIONS)+js('UI',UI)+js('ART',ART)+js('SCENE',SCENE)+js('ICONS',ICONS)+js('SC',SC)+js('SCENARIOS',SCENARIOS)+js('REASONS',REASONS)+js('SIMBIN',SIMBIN)+js('VIDEOS',VIDEOS)+js('THUMBS',THUMBS);
const font=[400,700].map(w=>`@font-face{font-family:Istok;font-weight:${w};src:url(data:font/woff2;base64,${b64(`assets/istok-${w}.woff2`)}) format("woff2")}`).join('\n');
const put=(s,k,v)=>s.replace(k,()=>v);
let html=put(put(put(put(rd('src/template.html'),'/*FONT*/',font),'/*CSS*/',rd('src/style.css')),'/*DATA*/',data),'/*APP*/','const figure=(()=>{'+rd('src/figures.js').replace('export function','function')+'return figure})();\n'+put(put(rd('src/app.js'),'/*DRIVE*/',rd('src/drive.js')),'/*SYNC*/',rd('assets/qrcode.min.js')+'\n'+rd('src/sync.js')));
html=put(html,'/*SIM*/',simJs.replace(/<\/script/g,'<\\/script').replace(/<!--/g,'<\\!--'));
const out=path.join(R,'dist'),web_=path.join(R,'docs');for(const d of [out,web_])fs.mkdirSync(d,{recursive:true});
fs.writeFileSync(out+'/swiss-driving-theory.html',put(html,'<!--VIDEOS-->',`<script type="text/plain" id="simbin">${SB.toString('base64')}</script>\n`+Object.keys(VIDEOS).map(i=>`<script type="text/plain" id="v-${i}">${b64(`assets/videos/${i}.mp4`)}</script>`).join('\n')));
for(const f of fs.readdirSync(web_))if(/^sim\..*\.bin$/.test(f))fs.rmSync(web_+'/'+f);fs.writeFileSync(web_+'/'+SIMBIN,SB);
fs.rmSync(web_+'/videos',{recursive:true,force:true});fs.mkdirSync(web_+'/videos');for(const i in VIDEOS)fs.copyFileSync(VD+i+'.mp4',web_+'/'+VIDEOS[i].f);
const web=put(put(html,'<!--HEAD-->','<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">'),'<!--SW-->',"<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>");
fs.writeFileSync(web_+'/index.html',web);
const v=crypto.createHash('sha1').update(web).digest('hex').slice(0,10);
fs.writeFileSync(web_+'/sw.js',`const V='theory-${v}',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','${SIMBIN}'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('theory-')&&x!=V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{if(e.request.method=='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
`);
fs.writeFileSync(web_+'/manifest.webmanifest',JSON.stringify({name:'Swiss driving theory',short_name:'Theory CH',start_url:'./',scope:'./',display:'standalone',background_color:'#1558a3',theme_color:'#1558a3',icons:[192,512].map(s=>({src:`icon-${s}.png`,sizes:`${s}x${s}`,type:'image/png',purpose:'any maskable'}))},null,1));
for(const s of [192,512])if(fs.existsSync(`${R}/assets/icon-${s}.png`))fs.copyFileSync(`${R}/assets/icon-${s}.png`,`${web_}/icon-${s}.png`);
console.log('built',(html.length/1024).toFixed(0)+' KB',SIGNS.length,'signs',QUESTIONS.length,'questions',SC.length,'scenarios',Object.keys(VIDEOS).length,'videos');
