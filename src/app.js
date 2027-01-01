const LANGS=['en','de','it'];
const KEY='ch-theory-v1';
let canSave=true;
const store=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})();
try{localStorage.setItem(KEY+'-t','1');localStorage.removeItem(KEY+'-t')}catch{canSave=false}
const S={lang:0,read:{},ans:{},exams:[],session:null,sim:{},tour:null,opt:{assist:true,sound:true},t:{},sync:null,...store};
if(store.lang===undefined){const n=(navigator.languages||[navigator.language||'']).map(l=>LANGS.indexOf(String(l).slice(0,2))).find(i=>i>=0);S.lang=n??0}
// a session from an older version may hold signs or questions that no longer exist
const gone=x=>!(x.id.startsWith('sg:')?[x.id.slice(3),...x.s]:[]).every(c=>SIGNS.some(r=>r[0]==c))||!x.id.startsWith('sg:')&&!QUESTIONS.some(q=>q.id==x.id);
if(S.session?.items?.some(gone))S.session=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{canSave=false}};

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const L=a=>esc(a[S.lang]);
const T=(k,v={})=>esc(UI[k][S.lang].replace(/\{(\w)\}/g,(_,x)=>v[x]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// Signs
const signBy=Object.fromEntries(SIGNS.map(r=>[r[0],{code:r[0],art:r[1],g:r[2],n:r[3],d:r[4]}]));
const urls={};
const signUrl=c=>urls[c]??='data:image/svg+xml,'+encodeURIComponent(ART[signBy[c].art]);
const signImg=(c,alt='')=>`<img src="${signUrl(c)}" alt="${alt}">`;
const twins=[['2.32','2.37'],['2.33','2.38'],['3.20','3.21'],['1.22','4.11'],['4.31','4.32'],['2.53','2.58'],['2.53','2.53.1'],['2.30','2.30.1'],['2.58','2.53.1'],['4.08','4.08.1'],['4.17','4.22'],['3.22','3.24'],['5.10','5.11'],['5.01','5.03'],['6.01','6.02'],['6.01','6.15'],['6.03','6.16'],['6.13','6.14'],['6.18','6.25'],['4.34','4.53']];
const kind=c=>/^(7\.|SSV 82)/.test(c)?'Dev':({s:'Plate',k:'Mark'})[signBy[c].g]||'Sign';
const isTwin=(a,b)=>twins.some(t=>t.includes(a)&&t.includes(b));

// Questions. A session stores only ids, so it survives a reload and a change of language.
const qBy=Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
function makeItem(id){
 if(!id.startsWith('sg:'))return {id,o:shuffle([0,1,2]),c:[]};
 const code=id.slice(3),pool=shuffle(SIGNS.filter(r=>r[2]==signBy[code].g&&r[0]!=code&&!isTwin(code,r[0]))).slice(0,2).map(r=>r[0]);
 return {id,k:Math.random()<.5?'name':'pick',s:shuffle([code,...pool]),c:[]};
}
function view(it){ // what to draw for an item
 if(it.s){const code=it.id.slice(3),n=signBy[code].n;
  return {sign:true,pick:it.k=='pick',fig:it.k=='name'?'sign:'+code:null,q:it.k=='name'?T('what'+kind(code)):T('which'+kind(code),{s:n[S.lang]}),a:it.s.map(c=>({h:it.k=='name'?L(signBy[c].n):signImg(c,c),ok:c==code})),e:L(signBy[code].d)}}
 const q=qBy[it.id];return {fig:q.fig,q:L(q.q),a:it.o.map(i=>({h:L(q.a[i]),ok:!!q.a[i][3]})),e:L(q.e),topic:q.c};
}
const errorsOf=it=>{const v=view(it);
 if(v.sign)return it.c.length&&v.a[it.c[0]].ok?0:it.c.length?2:1;
 return v.a.filter((a,i)=>a.ok!=it.c.includes(i)).length};
const record=it=>{const e=errorsOf(it);S.ans[it.id]=e?0:1;stamp('a:'+it.id);return e};
const mistakes=()=>Object.keys(S.ans).filter(id=>S.ans[id]===0&&(id.startsWith('sg:')?signBy[id.slice(3)]:qBy[id]));
const allSign=()=>SIGNS.map(r=>'sg:'+r[0]);

function begin(kind,ids,extra={}){S.session={kind,i:0,items:ids.map(makeItem),...extra};save();go('quiz')}
const starters={
 mix:()=>begin('practice',shuffle([...shuffle(QUESTIONS.map(q=>q.id)).slice(0,14),...shuffle(allSign()).slice(0,6)]),{again:'mix'}),
 signs:()=>begin('practice',shuffle(allSign()).slice(0,20),{again:'signs'}),
 mistakes:()=>mistakes().length&&begin('practice',shuffle(mistakes()).slice(0,20),{again:'mistakes'}),
 exam:()=>begin('exam',shuffle([...shuffle(QUESTIONS.map(q=>q.id)).slice(0,40),...shuffle(allSign()).slice(0,15)]),{end:Date.now()+45*60e3}),
};
const startTopic=id=>begin('practice',shuffle(QUESTIONS.filter(q=>q.c==id).map(q=>q.id)),{again:'t-'+id});
const topicScore=id=>{const q=QUESTIONS.filter(q=>q.c==id);return [q.filter(x=>S.ans[x.id]===1).length,q.length,q.some(x=>x.id in S.ans)]};

const fig=f=>!f?'':f.startsWith('sign:')?`<div class="fig one">${signImg(f.slice(5),f.slice(5))}</div>`:`<div class="fig">${figure(f,signUrl,T)}</div>`;
const go=h=>{if(location.hash=='#'+h)render();else location.hash=h};
const bar=(a,b)=>`<span class="bar"><i style="width:${b?a/b*100:0}%"></i></span>`;
const ARROW='<svg class="arr" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3L35 20H26V37H14V20H5Z"/></svg>';

const pages={
 home(){
  const nx=LESSONS.find(l=>!S.read[l.id])||LESSONS[0],any=LESSONS.some(l=>S.read[l.id]);
  const rows=LESSONS.map(l=>({l,s:topicScore(l.id)}));
  return `<section class="hero"><div class="scene" aria-hidden="true">${SCENE}</div>
  <div class="board"><h1>${T('app')}</h1>
   <a class="blue up" href="#lesson-${nx.id}">${ARROW}<span><b>${L(nx.t)}</b><small>${T(any?(S.read[nx.id]?'again':'cont'):'start')}</small></span></a>
   <a class="white left" href="#practice">${ARROW}<span><b>${T('practice')}</b><small>${T('nq',{n:QUESTIONS.length+SIGNS.length})}</small></span></a>
   <a class="white right" href="#signs"><span><b>${T('signs')}</b><small>${T('ns',{n:SIGNS.length})}</small></span>${ARROW}</a>
   <a class="yellow left" href="#drive">${ARROW}<span><b>${T('driveT')}</b><small>${T('ns2',{n:SC.length})}</small></span></a>
   <a class="green slant" href="#exam">${ARROW}<span><b>${T('exam')}</b><small>${T('examSub')}</small></span></a></div></section>
  <section class="wrap"><h2>${T('progress')}</h2>${rows.some(r=>r.s[2])?'':`<p>${T('prog0')}</p>`}
  <div class="topics">${rows.map(({l,s})=>`<button data-topic="${l.id}">${signImg(l.icon)}<span><b>${L(l.t)}</b>${bar(s[0],s[1])}<small>${T('known',{a:s[0],b:s[1]})}</small></span></button>`).join('')}</div>
  ${syHome()}<p class="note">${T('about')}</p>${canSave?'':`<p class="note">${T('nosave')}</p>`}</section>`},
 lessons(){return `<section class="wrap"><h1>${T('lessons')}</h1><ol class="list">${LESSONS.map(l=>`<li><a href="#lesson-${l.id}">${signImg(l.icon)}<span><b>${L(l.t)}</b><small>${l.s.map(s=>L(s.h)).join(', ')}</small></span>${S.read[l.id]?`<em>${T('done')}</em>`:''}</a></li>`).join('')}</ol></section>`},
 lesson(id){const i=LESSONS.findIndex(l=>l.id==id),l=LESSONS[i];if(!l)return pages.lessons();
  const nx=LESSONS[i+1];
  return `<article class="wrap lesson"><header>${signImg(l.icon)}<h1>${L(l.t)}</h1></header>
  ${l.s.map((s,k)=>`<section><div><h2>${L(s.h)}</h2><ul>${s.p.map(p=>`<li>${L(p)}</li>`).join('')}</ul></div>${s.fig||s.signs?`<aside>${fig(s.fig)}${s.signs?`<div class="mini">${s.signs.map(c=>`<button data-sign="${c}">${signImg(c)}<small>${L(signBy[c].n)}</small></button>`).join('')}</div>`:''}</aside>`:''}${lessonVideos(l.id,k)}</section>`).join('')}
  <p class="note">${T('legal')}: ${esc(S.lang==2?l.src.replace(/VRV/g,'ONC').replace(/SSV/g,'OSStr').replace(/SVG/g,'LCStr'):l.src)}</p>
  <div class="acts"><button class="btn" data-topic="${l.id}">${T('testMe')}</button><button class="btn alt" data-read="${l.id}" data-next="${nx?'lesson-'+nx.id:'lessons'}">${nx?T('markNext'):T('done')}</button></div></article>`},
 signs(){return `<section class="wrap"><h1>${T('signs')}</h1><div class="tools"><input id="q" type="search" placeholder="${T('search')}" aria-label="${T('search')}" value="${esc(signQ)}"><div class="chips">${['all','w','p','m','r','i','s','k'].map(g=>`<button data-g="${g}" aria-pressed="${g==signG}">${T(g)}</button>`).join('')}</div></div><div id="grid" class="grid">${signGrid()}</div></section>`},
 practice(){const m=mistakes().length;return `<section class="wrap"><h1>${T('practice')}</h1><div class="modes">
  <button data-start="mix">${signImg('1.30')}<span><b>${T('mix')}</b><small>${T('mixS')}</small></span></button>
  <button data-start="signs">${signImg('2.36')}<span><b>${T('sq')}</b><small>${T('sqS')}</small></span></button>
  <button data-start="mistakes" ${m?'':'disabled'}>${signImg('2.46')}<span><b>${T('mist')}</b><small>${m?T('mistS',{n:m}):T('mist0')}</small></span></button></div>
  <h2>${T('topic')}</h2><div class="topics">${LESSONS.map(l=>{const s=topicScore(l.id);return `<button data-topic="${l.id}">${signImg(l.icon)}<span><b>${L(l.t)}</b>${bar(s[0],s[1])}<small>${T('known',{a:s[0],b:s[1]})}</small></span></button>`}).join('')}</div></section>`},
 exam(){const run=S.session?.kind=='exam'&&!S.session.over;return `<section class="wrap narrow"><h1>${T('exam')}</h1><p class="big">${T('examIntro')}</p><p>${T('examIntro2')}</p><div class="acts"><button class="btn go" ${run?'data-go="quiz"':'data-start="exam"'}>${T(run?'resume':'startExam')}</button></div>
  ${S.exams.length?`<h2>${T('last')}</h2><ul class="hist">${S.exams.slice(-8).reverse().map(e=>`<li class="${e.n<=17?'ok':'no'}"><b>${T(e.n<=17?'passed':'failed')}</b><span>${new Date(e.t).toLocaleDateString(['en-GB','de-CH','it-CH'][S.lang])}</span><span>${T('errs',{n:e.n,m:17})}</span></li>`).join('')}</ul>`:''}</section>`},
 quiz(){const s=S.session;if(!s)return pages.practice();if(s.over)return result(s);
  const it=s.items[s.i],v=view(it),ex=s.kind=='exam',shown=!ex&&it.done,lastQ=s.i==s.items.length-1;
  const e=shown?errorsOf(it):0;
  return `<section class="wrap quiz ${v.fig?'has':''}"><div class="top"><span>${T('qof',{a:s.i+1,b:s.items.length})}</span>${ex?`<time id="clock" aria-label="${T('timeleft')}">${clock()}</time>`:''}<button class="txt" data-act="stop">${T(ex?'handin':'stop')}</button></div>
  ${bar(s.i+(shown||it.c.length?1:0),s.items.length)}
  ${asking?`<div class="ask" role="alertdialog"><p>${T('open',{n:s.items.filter(x=>!x.c.length).length})}</p><button class="btn" data-act="keep">${T('keep')}</button><button class="btn alt" data-act="finish">${T('handin')}</button></div>`:''}
  <div class="body">${fig(v.fig)}<div><h1 tabindex="-1">${v.q}</h1>${v.sign?'':`<p class="hint">${T('multi')}</p>`}
  <div class="ans ${v.pick?'pics':''}">${v.a.map((a,i)=>{const on=it.c.includes(i),c=shown?(a.ok?'ok':on?'no':''):'';return `<button data-a="${i}" aria-pressed="${on}" class="${v.sign?'rad':''} ${c}" ${shown?'disabled':''}><i></i><span>${a.h}${c?`<span class="sr"> ${T(a.ok?'right':'wrong')}</span>`:''}</span></button>`}).join('')}</div>
  ${shown?`<div class="fb ${e?'no':'ok'}" role="status"><b>${T(e?'wrong':'right')}</b><p>${v.e}</p></div>`:''}
  <div class="acts">${ex&&s.i?`<button class="btn alt" data-act="prev">${T('prev')}</button>`:''}${ex||shown?`<button class="btn" data-act="${lastQ?(ex?'stop':'finish'):'next'}">${T(lastQ?(ex?'handin':'fin'):'next')}</button>`:`<button class="btn" data-act="check" ${it.c.length?'':'disabled'}>${T('check')}</button>`}</div></div></div></section>`},
};
/*DRIVE*/
/*SYNC*/
function result(s){const items=s.kind=='exam'?s.items:s.items.filter(x=>x.done),bad=items.filter(errorsOf),n=items.reduce((a,x)=>a+errorsOf(x),0),ex=s.kind=='exam',ok=ex?n<=17:null;
 return `<section class="wrap narrow"><div class="res ${ex?(ok?'ok':'no'):''}"><h1>${ex?T(ok?'passed':'failed'):T('score',{a:items.length-bad.length,b:items.length})}</h1>${ex?`<p>${s.late?T('timeup')+' ':''}${T('errs',{n,m:17})} ${T('score',{a:items.length-bad.length,b:items.length})}.</p>`:''}</div>
 <div class="acts"><button class="btn" data-${ex?'start="exam"':'again="'+s.again+'"'}>${T(ex?'examAgain':'again2')}</button><button class="btn alt" data-go="${ex?'exam':'practice'}">${T(ex?'exam':'practice')}</button></div>
 ${bad.length?`<h2>${T('review')}</h2>${bad.map(it=>{const v=view(it);return `<div class="rev">${fig(v.fig)}<div><h3>${v.q}</h3><ul class="${v.pick?'pics':''}">${v.a.map((a,i)=>`<li class="${a.ok?'ok':it.c.includes(i)?'no':''}">${a.h}${it.c.includes(i)?` <small>(${T('your')})</small>`:''}</li>`).join('')}</ul><p>${v.e}</p></div></div>`}).join('')}`:items.length?`<p class="big">${T('allright')}</p>`:''}</section>`}

let signQ='',signG='all',asking=false;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function signGrid(){const q=norm(signQ.trim());
 const r=SIGNS.filter(x=>(signG=='all'||x[2]==signG)&&(!q||x[0].startsWith(q)||x[3].some(n=>norm(n).includes(q))||norm(x[4][S.lang]).includes(q)));
 return r.length?r.map(x=>`<button data-sign="${x[0]}">${signImg(x[0])}<b>${L(x[3])}</b></button>`).join(''):`<p>${T('none')}</p>`}
function openSign(c){const s=signBy[c],d=$('#dlg');d.innerHTML=`${signImg(c)}<h2>${L(s.n)}</h2><p>${L(s.d)}</p><small>${esc(c)} ${T(s.g)}${s.art.startsWith('x-')?'. '+T('simpl'):''}</small>${SC.filter(x=>x.signs.includes(c)).slice(0,2).map(x=>`<button class="btn alt" data-go="sim-${x.id}">${T('driveIt')}: ${L(SCENARIOS[x.id].t)}</button>`).join('')}<button class="btn" data-close>${T('close')}</button>`;d.showModal()}
const clock=()=>{const t=Math.max(0,Math.ceil((S.session.end-Date.now())/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function finish(late=false){const s=S.session;asking=false;
 if(s.kind=='exam'){const n=s.items.reduce((a,x)=>a+errorsOf(x),0);s.items.forEach(record);S.exams.push({t:Date.now(),n});if(S.sync)S.sync.dirty=1}
 s.over=true;s.late=late;save();go('quiz');scrollTo(0,0)}
setInterval(()=>{const s=S.session;if(s?.kind!='exam'||s.over)return;if(Date.now()>=s.end)return finish(true);const c=$('#clock');if(c)c.textContent=clock()},500);

function render(focus){
 const h=location.hash.slice(1)||'home',[p,id]=h.startsWith('lesson-')?['lesson',h.slice(7)]:h.startsWith('sync-')?['sync',h.slice(5)]:h.startsWith('sim-')?['sim',h.slice(4)]:[h];
 const page=pages[p]?p:'home';if(page!='sim')Drive.close();document.body.classList.toggle('insim',page=='sim');
 document.documentElement.lang=LANGS[S.lang];document.title=UI.app[S.lang];
 $('#main').innerHTML=pages[page](id);if(page=='sim')Drive.open(id);
 $('#nav').innerHTML=['home','lessons','drive','signs','practice','exam'].map(k=>`<a href="#${k}" ${k==page||(k=='lessons'&&page=='lesson')||(page=='quiz'&&k==(S.session?.kind||'practice'))?'aria-current="page"':''}>${ICONS[k]}<span>${T(k=='exam'?'examS':k)}</span></a>`).join('');
 $('#langs').setAttribute('aria-label',UI.lang[S.lang]);
 $('#langs').innerHTML=LANGS.map((l,i)=>`<button data-lang="${i}" aria-pressed="${i==S.lang}" lang="${l}">${l.toUpperCase()}</button>`).join('');
 if(focus)$('.quiz h1')?.focus({preventScroll:true});
}
addEventListener('hashchange',()=>{asking=false;closeDlg();render();scrollTo(0,0)});
addEventListener('input',e=>{if(e.target.id=='q'){signQ=e.target.value;$('#grid').innerHTML=signGrid()}});
addEventListener('click',e=>{
 if(e.target.id=='dlg')return closeDlg();
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=S.session;
 if('close' in d)closeDlg();
 else if(d.sync)syActs[d.sync]();
 else if(d.video)openVideo(d.video);
 else if(d.lang){S.lang=+d.lang;save();render()}
 else if(d.sign)openSign(d.sign);
 else if(d.topic)startTopic(d.topic);
 else if(d.start)starters[d.start]();
 else if(d.again)d.again.startsWith('t-')?startTopic(d.again.slice(2)):(d.again=='mistakes'&&!mistakes().length?go('practice'):starters[d.again]());
 else if(d.go)go(d.go);
 else if(d.read){S.read[d.read]=1;stamp('r:'+d.read);save();go(d.next)}
 else if(d.g){signG=d.g;render()}
 else if(d.a){const it=s.items[s.i],i=+d.a;it.c=it.s?[i]:it.c.includes(i)?it.c.filter(x=>x!=i):[...it.c,i];save();render();$(`[data-a="${i}"]`)?.focus({preventScroll:true})}
 else if(d.act=='check'){const it=s.items[s.i];it.done=1;record(it);save();render();$('.fb')?.scrollIntoView({block:'nearest'});$('[data-act]:not(.txt)')?.focus({preventScroll:true})}
 else if(d.act=='next'||d.act=='prev'){s.i+=d.act=='next'?1:-1;save();render(true);scrollTo(0,0)}
 else if(d.act=='stop'){if(s.kind=='exam'&&s.items.some(x=>!x.c.length)){asking=true;render();scrollTo(0,0);$('.ask button').focus()}else if(s.kind!='exam'&&!s.items.some(x=>x.done)){S.session=null;save();go('practice')}else finish()}
 else if(d.act=='keep'){asking=false;render()}
 else if(d.act=='finish')finish();
});
render();
