// Runs every simulator scenario without pictures: "good" keeps the rules and must pass, "bad" breaks them and must fail,
// "keys" drives with key presses and steering help and must pass (parking may fail), "tour" drives everything in one go.
// Needs playwright (NODE_PATH or PLAYWRIGHT=path). Usage: node tools/test-scenarios.mjs [id,id,...]
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {fileURLToPath} from 'url';
const R=path.dirname(path.dirname(fileURLToPath(import.meta.url))),rd=f=>fs.readFileSync(R+'/'+f,'utf8'),{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright');
const SIGNS=(await import(R+'/content/signs.js')).default,html=path.join(process.env.TMPDIR||'/tmp','test-scenarios.html');
fs.writeFileSync(html,`<!DOCTYPE html><meta charset=utf8><canvas id=c style="width:320px;height:200px"></canvas><script>${rd('assets/three.min.js')}</script><script>const SIGNS=${JSON.stringify(SIGNS)},ART=${rd('assets/signs.json').replace(/</g,'\\u003c')};const Sim=(()=>{${['engine','kit','scenarios','game'].map(f=>rd(`src/sim/${f}.js`)).join('\n')}})();</script>`);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const run=async how=>{const p=await b.newPage();p.on('pageerror',e=>console.log('page error',e.message));await p.goto('file://'+html);const r=await p.evaluate(([how,only])=>{const g=new Sim.Game(document.getElementById('c'),{shadows:false}),out=[],ids=Sim.DEFS.map(d=>d.id).filter(i=>!only||only.includes(i));
 if(how=='tour'){let t=0,end=0;g.o.onResult=(id,ok,why)=>{if(!ok)out.push(`tour ${id}: ${why}`)};g.o.onEnd=()=>end=1;g.bot='good';g.begin(ids,{mode:'tour'});while(t<3000&&!end){g.tick(1/60);t+=1/60}out.push(end?`tour finished after ${(t/60).toFixed(0)} min`:`tour STUCK at ${g.stage.id}`);return out}
 for(const id of ids){g.bot=how=='bad'?'bad':'good';g.hand=how=='keys'?'keys':null;g.begin([id]);let t=0;while(t<150&&!g.failed&&!g.passedNow){g.tick(1/60);t+=1/60}if(how=='bad'?!g.failed:!g.passedNow)out.push(`${how} ${id}: ${g.failed||(g.passedNow?'passed':'timeout')}`)}out.push(`${how}: ${ids.length} scenarios checked`);return out},[how,process.argv[2]?.split(',')]);console.log(r.join('\n'));await p.close()};
await Promise.all(['good','bad','keys','tour'].map(run));await b.close();
