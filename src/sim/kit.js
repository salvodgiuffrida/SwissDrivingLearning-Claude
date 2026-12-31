// Building kit for scenarios: roads, signs, lights, traffic, and the checks that decide pass or fail.
const LANE=1.75,FRONT=2.2;
const TAR=tint(0x67696b,'tar'),TAR2=tint(0x74767a,'tar'),WALK=Object.assign(tint(0xa3a19b,'walk'),{y:.05}),KERB=tint(0xb7b4ac,'stone'),WHITE=tint(0xeceded,'mark'),YEL=tint(0xf0ae14,'mark'),GRASS=tint(0x768c4a,'grass'),REDT=tint(0xb5483c,'tar'),RAIL=tint(0xa3a9ad,'rail'),GRAVEL=tint(0x8a8379,'gravel');
class Stage{
 constructor(def,seed=1){this.def=def;this.id=def.id;this.R=rng(seed*977+13);this.group=new THREE.Group();this.rb=new Batch();this.mb=new Batch();this.sb=new Batch();this.npcs=[];this.checks=[];this.finals=[];this.holds=[];this.roads=[];this.lanes=[];this.limits=[[0,50]];this.auto={};this.lightsObj=[];this.solids=[];this.v0=0;this.half=3.5;this.style='town';this.weather='day';this.nav=[];this.cam={};this.dark=null;this.keepOut=[];this.gaps=[];this.walkGaps=[];this.entry='two';this.exitP='two';this.houses=true;this.trees_=[];
  def.build(this);this.finish()}
 // -- roads
 road(path,o={}){this.M=typeof path=='number'?Path.from().line(path).end:path.end||path;Object.assign(this,o);return this.M}
 get lane(){return this.half/2}
 J(s,arms='ENW',o={}){const c=this.M.at(s),half=o.half??3.5,out=o.out??{},j={s,c,half,arms,paths:{}};
  for(const a of arms)if(a!='N'){const h=c.h+(a=='E'?PI/2:-PI/2),L=out[a]??115,p=Path.from(c.x,c.z,h).line(L).end;j.paths[a]=p;this.roads.push([p,half]);this.ribbon(p,{half,s0:this.half,s1:L,centre:o.centre??'dash',walk:o.walk??this.walk,from:this.half+4,edge:o.edge})}
  if(arms.includes('N'))j.paths.N=this.M;
  const T=!arms.includes('N');j.T=T;this.gaps.push([s-half-.5,T?s+99:s+half+.5]);this.walkGaps.push([s-half-4,T?s+99:s+half+4,arms]);
  // rounded corners
  const F=(x,z)=>{const f=fwd(c.h),r=rgt(c.h);return [c.x+r[0]*x-f[0]*z,c.z+r[1]*x-f[1]*z]},walk=o.walk??this.walk;
  for(const [sx,sz,A,B] of [[1,1,'E','S'],[-1,1,'W','S'],[1,-1,'E','N'],[-1,-1,'W','N']]){if(!arms.includes(A)||(B=='N'&&T))continue;const cx=sx*(this.half+4),cz=sz*(half+4),arc=R=>{const q=[];for(let i=0;i<=6;i++){const t=i/6*PI/2;q.push(F(cx-sx*Math.cos(t)*R,cz-sz*Math.sin(t)*R))}return q};
   (this.late||=[]).push(()=>{this.rb.flat([F(sx*this.half,sz*half),...arc(4)],TAR);if(walk){const a=arc(4),b=arc(2.1);for(let i=0;i<6;i++)this.rb.flat([a[i],a[i+1],b[i+1],b[i]],WALK);const e=arc(3.84);for(let i=0;i<6;i++)this.kerb(a[i],a[i+1],e[i+1],e[i])}})}
  if(T)this.late.push(()=>{this.rb.flat([F(-this.half-4,half),F(this.half+4,half),F(this.half+4,-half),F(-this.half-4,-half)],TAR);const a=F(-this.half-4,-half),b=F(this.half+4,-half);if(walk){this.rb.flat([a,b,F(this.half+4,-half-2),F(-this.half-4,-half-2)],WALK);this.kerb(a,b,F(this.half+4,-half-.18),F(-this.half-4,-half-.18))}});
  if(T&&this.M.len>s)this.M=new Path(this.M.p.slice(0,Math.round(s)+1));
  j.path=(from,turn,inn,out2,lane=LANE,R)=>{const h=c.h+{S:0,E:-PI/2,N:PI,W:PI/2}[from],f=fwd(h),r=rgt(h),b=Path.from(c.x-f[0]*inn+r[0]*lane,c.z-f[1]*inn+r[1]*lane,h);
   if(turn=='s')b.line(inn+out2);else if(turn=='r'){R??=5.5;b.line(inn-lane-R).arc(R,90).line(out2-lane-R)}else{R??=7.5;b.line(inn+lane-R).arc(R,-90).line(out2-R+lane)}return b.end};
  j.end=(from,turn,inn)=>({r:inn-LANE,l:inn+LANE,s:inn})[turn];
  this.j=j;return j}
 // the player's way: 's' straight, or a turn at junction j
 route(turn='s',j=this.j,out=70){const mk=t=>t=='s'?this.M.off(this.lane):this.M.off(this.lane,0,Math.round(j.s)-24).plus(j.path('S',t,24,out,this.lane));
  this.turn=turn;this.way=turn.p?turn:mk(turn);
  if(!turn.p&&j){for(const [t,a] of [['s','N'],['l','W'],['r','E']])if(j.arms.includes(a)){const p=mk(t);p.turn=t;this.lanes.push(p)}}else this.lanes.push(this.way);
  if(turn=='s'||turn.p){const e=this.M.at(this.M.len);this.exit=e}else{const p=j.paths[turn=='r'?'E':'W'];this.exit=p.at(out);
   const a=j.s-10;this.turnS=a;this.autoInd=[Math.max(2,j.s-45),j.s+(turn=='r'?6:14),turn=='r'?1:-1];this.nav.push([j.s-3,turn])}
  if(turn=='s'&&j)this.nav.push([j.s,'s']);
  return this.way}
 ribbon(p,{half,s0=0,s1=p.len,centre='dash',walk,edge,from=s0,gaps=[],wgaps=[],c=TAR}){const rb=this.rb,mb=this.mb;
  rb.strip(p,-half,half,s0,s1,c,4);
  const cut=(a,b,g,f)=>{let s=a;for(const [x,y] of [...g].sort((m,n)=>m[0]-n[0])){if(x>s)f(s,Math.min(x,b));s=Math.max(s,y)}if(s<b)f(s,b)};
  if(walk)for(const sd of [-1,1]){const G=wgaps.filter(g=>!g[2]||g[2].includes(sd>0?'E':'W')||g[2].includes('*'));cut(from,s1,G,(a,b)=>{rb.strip(p,sd>0?half:-half-2,sd>0?half+2:-half,a,b,WALK,4);let u=null;for(let s=a;;s=Math.min(s+4,b)){const m=p.side(s,sd*half),n=p.side(s,sd*(half+.18));if(u)this.kerb(...u,[n.x,n.z],[m.x,m.z],1);u=[[m.x,m.z],[n.x,n.z]];if(s>=b)break}})}
  const spans=Array.isArray(centre)?centre:[[s0,s1,centre]];
  for(const [a,b,t] of spans)cut(Math.max(a,from-3),Math.min(b,s1),gaps,(x,y)=>{if(t=='solid')mb.strip(p,-.08,.08,x,y,WHITE,4);else if(t=='double'){mb.strip(p,-.2,-.08,x,y,WHITE,4);mb.strip(p,.08,.2,x,y,WHITE,4)}else if(t=='dash')this.dash(p,0,x,y,3,6);else if(t=='warn')this.dash(p,0,x,y,6,3)});
  if(edge)for(const sd of [-1,1])cut(from,s1,gaps,(a,b)=>mb.strip(p,sd*(half-.25)-.07,sd*(half-.25)+.07,a,b,WHITE,4))}
 // kerb stone: a-b is the edge on the road, d-c the one on the pavement
 kerb(a,b,c,d,q){if(q)[a,b,c,d]=[a,d,c,b];const H=.062,L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[[0,0],[L,0],[L,.18],[0,.18]];this.sb.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],H,b[1]],[a[0],H,a[1]],KERB,null,t);this.sb.quad([a[0],H,a[1]],[b[0],H,b[1]],[c[0],H,c[1]],[d[0],H,d[1]],KERB,[0,1,0],t)}
 dash(p,l,a,b,on,off,c=WHITE,w=.075){for(let s=a;s<b-.5;s+=on+off)this.mb.strip(p,l-w,l+w,s,Math.min(b,s+on),c,3)}
 line(s,t,o={}){const p=o.path||this.M,h=o.half??this.half,a=o.left??0.12;if(t=='stop')this.mb.strip(p,a,h-.2,s-.5,s,WHITE);else for(let x=a+.15;x<h-.3;x+=.75){const q=p.side(s-.6,x),r=p.side(s-.6,x+.55),u=p.side(s,x+.275);// triangles point at the driver
   const A=p.side(s,x),B=p.side(s,x+.55),C=p.side(s-.75,x+.275);this.mb.flat([[A.x,A.z],[B.x,B.z],[C.x,C.z]],WHITE)}}
 armLine(j,a,t){const p=j.paths[a].rev();const s=p.len-j.half-1.2-(a=='N'?0:0);this.line(s,t,{path:a=='N'?this.M.rev():p,half:j.half,...(a=='N'?{}:{})})}
 zebra(s,p=this.M,h=this.half){for(let x=-h+.3;x<h-.4;x+=1)this.mb.strip(p,x,x+.5,s-1.7,s+1.7,YEL)}
 // -- furniture
 pole(x,z,h,c=0x9aa1a6,r=.045){this.sb.cone(x,0,z,r,h,c,6,r)}
 sign(code,s,o={}){const p=(o.path||this.M),l=o.lat??(o.side??1)*(this.half+(this.walk?.75:1.5)),q=p.side(s,l),t=o.tex||svgTex(code),H=o.h??(t.userData.r>1.2?.95:t.userData.r<.8?1.25:1.05),y=o.y??(o.plate?2.25:2.05),g=signMesh(t,code,H*(o.k??1)),h=q.h+(o.face??0)+(o.back?PI:0);
  g.position.set(q.x,y+H/2,q.z);g.rotation.y=-h+(o.yaw??-.06*(o.side??1));this.group.add(g);if(o.plate){const u=svgTex(o.plate),m=signMesh(u,o.plate,.5);m.position.set(q.x,y-.3,q.z);m.rotation.copy(g.rotation);this.group.add(m)}
  if(!o.nopole){const f=fwd(h);this.pole(q.x+f[0]*.06,q.z+f[1]*.06,y+H*.9)}this.solids.push({x:q.x,z:q.z,h:0,len:.2,wid:.2});return g}
 light(s,state,o={}){const p=o.path||this.M,q=p.side(s,o.lat??this.half+.6),h=q.h+(o.back?PI:0),g=new THREE.Group();const b=new Batch();b.box(0,0,.12,.1,3.4,.1,0x40474c);b.box(0,2.35,0,.34,1.02,.24,0x17191b);if(o.arrow)b.box(.36,2.35,0,.34,.36,.24,0x17191b);g.add(b.mesh(mats().solid));
  const L=['r','y','g'].map((n,i)=>{const m=new THREE.Mesh(GEO.lens||=new THREE.CircleGeometry(.125,16),new THREE.MeshBasicMaterial({color:0x222222}));m.position.set(0,3.2-i*.33,.125);g.add(m);const gl=glowSprite([0xff2a1f,0xffb000,0x20e070][i],.9);gl.position.set(0,3.2-i*.33,.2);g.add(gl);return [m,gl]});
  g.position.set(q.x,0,q.z);g.rotation.y=-h;this.group.add(g);const l={s,state,cur:'r',t:0,upd:(dt,G)=>{l.t+=dt;const c=l.cur=state(G,l.t),bl=(performance.now()%1000)<500,on=[c=='r'||c=='ry',c=='y'||c=='ry'||(c=='fy'&&(G.time%1<.5)),c=='g'];L.forEach(([m,gl],i)=>{m.material.color.set(on[i]?[0xff3b2f,0xffc21a,0x2bff88][i]:[0x3a0d0b,0x3a2c08,0x0b331c][i]);gl.visible=on[i]})}};this.lightsObj.push(l);return l}
 box(...a){this.sb.box(...a)}
 block(s,lat,w,h,d,c,p=this.M){const q=p.side(s,lat);this.sb.box(q.x,0,q.z,w,h,d,c,-q.h);const o={x:q.x,z:q.z,h:q.h,len:d,wid:w};this.solids.push(o);return o}
 parked(type,s,lat,c,o={}){return this.npc(type,(o.path||this.M).off(lat,Math.max(0,s-15),s+15),{s:Math.min(15,s),vT:0,v:0,color:c,keep:1,blind:1,...o})}
 npc(type,path,o){const n=new Npc(this,type,path,o);this.group.add(n.mesh);this.npcs.push(n);return n}
 // -- checks. G.s is the player's position along the way, G.front its bumper.
 chk(f){this.checks.push(f)}
 limit(...l){this.limits=l;}
 hold(s,until,o={}){this.holds.push({s,until,...o})}
 stopLine(s){let ok=false,t=0;this.line(s,'stop');this.chk((G,dt)=>{if(G.v<.15&&G.front>s-5&&G.front<s+.9)ok=true;if(!ok&&G.front>s+1.1)G.fail('stop')})}
 stopFor(s,clear,key){this.chk(G=>{if(G.front>s+.6&&G.front<s+4&&!clear(G))G.fail(key)})}
 red(l,s){let y=0;this.chk((G,dt)=>{if(l.cur!='y')y=0;else y+=dt;const x=G.front>s+.4&&G.front<s+3;if(x&&(l.cur=='r'||l.cur=='ry'))G.fail('red');if(x&&l.cur=='y'&&G.stoppable)G.fail('yellow')});this.chk(G=>{if(l.cur!='y')G.stoppable=s-G.front>G.v*1+G.v**2/9})}
 signal(side,s0,s1,key='signal'){let t=0,d=false;const turn=key=='signal'&&(this.turn=='r'||this.turn=='l');this.chk((G,dt)=>{if(d)return;if(G.s>s0&&G.ind==side)t+=dt;const now=turn?angd(G.h,this.M.at(this.j.s-20).h)*side>.3&&G.s>s0:G.s>=s1;if(now){d=true;if(t<.5)G.fail(key)}})}
 noCross(s0,s1,key='line'){this.chk(G=>{if(G.sM>s0&&G.sM<s1&&G.latM<.75)G.fail(key)})}
 speedMax(s0,s1,kmh,key='speed',grace=.3){let t=0;this.chk((G,dt)=>{if(G.s>s0&&G.s<s1&&G.v*3.6>kmh+3){t+=dt;if(t>grace)G.fail(key)}else t=0})}
 hesitate(s0,s1,n=3.5){let t=0;this.chk((G,dt)=>{if(G.s>s0&&G.s<s1&&G.v<1.4){t+=dt;if(t>n)G.fail('hesitate')}})}
 forbid(j,arm,key){const p=j.paths[arm],e=j.half+1.5;this.chk(G=>{const q=arm=='N'?{s:G.sM-j.s,lat:G.latM}:p.proj(G.x,G.z);if(q.s>e&&q.s<60&&Math.abs(q.lat)<j.half+1)G.fail(key)})}
 crossing(s,list,o={}){ // people who want to cross the player's road. list: [side, delay, kind, colour]
  const w=this.half+1,P=this.M;if(o.zebra!==false)this.zebra(s);const ps=list.map(([sd,dl=0,kind,c,back=0])=>{const a=P.side(s+(dl%1)*1.5-.4,sd*(w+back)),h=a.h-sd*PI/2,path=Path.from(a.x,a.z,h).line(2*w+back+4).end;let t=0;
   const n=this.npc(kind=='child'?'child':'ped',path,{kind,color:c,vT:o.v??1.5,v:0,on:G=>{if((G.v<2.2&&s-G.s<28&&s-G.s>0)||G.s>s+4)t+=1/60;return t>.25+dl}});n.clear=sd>0?back+w+.6:back+2*w-1;n.safe=G=>n.s>n.clear;return n});
  const ok=()=>ps.every(n=>n.safe()),e=s-(o.zebra===false?1:2);this.chk(G=>{if(G.front>e&&G.front<s+3&&!ok())G.fail(o.key||'ped')});this.hold(e-1.5,ok);return ps}
 final(f){this.finals.push(f)}
 // -- landscape
 finish(){const {M,half,walk}=this;this.roads.push([M,half+(this.extraR||0)]);if(!this.customRoad)this.ribbon(M,{half,centre:this.centre??'dash',walk,edge:this.edge,gaps:this.gaps,wgaps:this.walkGaps});
  this.late?.forEach(f=>f());this.end??=this.way.len-14;
  const R=this.R,used=[],free=(x,z,r)=>{for(const [p,h] of this.roads)for(let i=0;i<p.p.length;i+=3){const q=p.p[i];if((q[0]-x)**2+(q[1]-z)**2<(h+r+1.5)**2)return false}for(const u of used)if((u[0]-x)**2+(u[1]-z)**2<(u[2]+r)**2)return false;for(const [a,b,r2] of this.keepOut)if((a-x)**2+(b-z)**2<(r+r2)**2)return false;return true};
  let town=this.style=='town';const sb=this.sb,snow=this.weather=='snow',mount=this.style=='mount',walls=[0xefe6d2,0xe4d6bd,0xf1ede4,0xdcc0ae,0xd3d9d6,0xe9d3a2,0xc9b79a],roofs=[0x8f4a35,0x75402f,0xa05a40,0x4d4b4a],shut=[0x3f6148,0x7a3a2e,0x5c6a74,0x8a7a62,0x2f4a63],tufts_=[];
  const tree=(x,z,big=1)=>{const k=mount||snow?(R()<.88?'pine':'ash'):['oak','ash','ash','oak','aspen','pine'][R()*6|0],H=AS?AS.meta.trees.trees[k].h:8;this.trees_.push({k,x,z,r:R()*6.28,s:(k=='pine'?9.5:7.2)*(.75+R()*.6)*big/H})};
  const house=(x,z,ry,w,d,h,front='f')=>{const wall=tint(walls[R()*walls.length|0],'plaster'),old=R()<.72,rf=snow?tint(0xe9eef2,'snow'):tint(roofs[R()*roofs.length|0],R()<.8?'roof':'slate'),C=Math.cos(ry),S=Math.sin(ry),W=w/2,D=d/2,P=(a,b,e)=>[x+a*C+e*S,b,z-a*S+e*C],shc=tint(shut[R()*shut.length|0],'plain'),wood=tint(0x6a5140,'dash');
   sb.box(x,0,z,w,h,d,wall,ry);sb.box(x,0,z,w+.08,.45,d+.08,tint(0x9d9a92,'stone'),ry);
   const rh=Math.min(w,d)*(old?.46:.3),o=.65,ov=.7,sl=Math.hypot(D+o,rh+.25*0+o*rh/D),ye=h-o*rh/D,up=[0,.16];// roof: two slopes with a visible edge
   for(const sd of [1,-1]){const q=t=>[P(-W-ov,ye+t,sd*(D+o)),P(W+ov,ye+t,sd*(D+o)),P(W+ov,h+rh+t,0),P(-W-ov,h+rh+t,0)],T=[[0,sl],[w+2*ov,sl],[w+2*ov,0],[0,0]],a=q(.16),b=q(0);if(sd>0){sb.quad(...a,rf,null,T);sb.quad(b[3],b[2],b[1],b[0],wood)}else{sb.quad(a[1],a[0],a[3],a[2],rf,null,T);sb.quad(b[2],b[3],b[0],b[1],wood)}
    sb.quad(b[0],b[1],a[1],a[0],wood);sb.quad(b[0],a[0],a[3],b[3],wood);sb.quad(b[1],b[2],a[2],a[1],wood);const g1=P(-W-ov,ye+.05,sd*(D+o+.05)),g2=P(W+ov,ye+.05,sd*(D+o+.05));tube(sb,g1,g2,.06,STEEL,6)}
   sb.tri(P(W,h,D),P(W,h,-D),P(W,h+rh,0),wall);sb.tri(P(-W,h,-D),P(-W,h,D),P(-W,h+rh,0),wall);
   {const c=P(-W*.4,0,-D*.35);sb.box(c[0],h,c[2],.7,rh*.62+1.1,.7,tint(0x8d6a5a,'stone'),ry);sb.box(c[0],h+rh*.62+1.1,c[2],.86,.1,.86,tint(0x8b8a86,'stone'),ry)}
   const at=(F,a,y,e)=>F=='f'?P(a,y,D+e):F=='b'?P(-a,y,-D-e):F=='r'?P(W+e,y,-a):P(-W-e,y,a),A={f:0,b:PI,r:PI/2,l:-PI/2};
   const face=(F,a,y,w,h,e,k,t)=>sb.quad(at(F,a-w/2,y,e),at(F,a+w/2,y,e),at(F,a+w/2,y+h,e),at(F,a-w/2,y+h,e),k,null,t),fb=(F,a,y,w,h,e,k)=>{const c=at(F,a,y,e/2);sb.box(c[0],y,c[2],w,h,e,k,ry+A[F])};
   const win=(F,a,y,ww=1.05,hh=1.35)=>{const i=R()*60|0,j=R()*60|0;face(F,a,y,ww,hh,.025,WHITEP,[[i,j+.999],[i+.999,j+.999],[i+.999,j+.001],[i,j+.001]].map(v=>v));sb.l.splice(-6,6,...Array(6).fill(LAY.window.i));fb(F,a,y-.09,ww+.24,.08,.16,tint(0xc9c5bb,'stone'));fb(F,a,y+hh,ww+.2,.12,.05,tint(0xc9c5bb,'stone'));if(old)for(const s of [-1,1]){fb(F,a+s*(ww/2+.29),y-.03,.5,hh+.08,.05,shc)}};
   const balc=R()<.6;for(let y=.95,fl=0;y<h-1.5;y+=2.8,fl++){for(const F of ['f','b','r','l']){const L=F=='f'||F=='b'?w:d,n=Math.max(1,Math.floor((L-1)/2.5));for(let i=0;i<n;i++){const a=(i-(n-1)/2)*(L-.6)/n;if(fl==0&&F==front&&i==(n>>1)){face(F,a,.12,1.02,2.12,.03,tint(0x4d3a2c,'dash'));face(F,a,1.4,.6,.6,.04,GLASS);fb(F,a,0,1.7,.14,1.1,tint(0xa9a69c,'stone'));fb(F,a,2.45,1.9,.08,1.1,wood);continue}win(F,a,y)}
     if(balc&&fl>0&&F==front){const l=L*.55;fb(F,0,y-.75,l,.14,1.3,tint(0xc2bfb6,'stone'));const c=at(F,0,0,1.27),r=ry+A[F];sb.box(c[0],y+.25,c[2],l,.05,.05,STEEL,r);for(let q=-l/2;q<=l/2+.01;q+=l/14){const e=at(F,q,0,1.27);sb.box(e[0],y-.62,e[2],.025,.9,.025,STEEL,r)}}}}
   if(!snow&&R()<.8)for(let i=0;i<3;i++){const c=at(front,(R()-.5)*w*.95,0,.7+R()*.5),q=.45+R()*.4;blob(sb,c[0],q*.55,c[2],q,tint([0x4c6a2e,0x5d7a35,0x3f5c2c][i],'grass'),R)}};
  const bump=(p,s,lat,L)=>{if(L<1)return;const a=p.side(s,lat);sb.box(a.x,0,a.z,.7,.95+R()*.25,L,tint(0x435f28,'field'),-a.h)};
  if(!this.bare)for(const [p,h] of [...this.roads])for(const sd of [-1,1]){for(let s=town?6:4;s<p.len;s+=town?13+R()*7:9+R()*15){if(this.townAt)town=this.townAt(s);
   if(this.way&&this.noHouse&&s>this.noHouse[0]&&s<this.noHouse[1])continue;
   if(town&&(this.houses||this.townAt)){const w=9+R()*5,d=8+R()*3,l=h+(walk?3.5:4)+d/2+R()*4,q=p.side(s,sd*l),r=Math.max(w,d)*.62;if(free(q.x,q.z,r)){used.push([q.x,q.z,r]);house(q.x,q.z,-q.h+PI/2,w,d,5.6+(R()*3|0)*2.8,sd>0?'b':'f');const u=p.side(s,sd*(h+(walk?2.7:3)));if(l-d/2-h>4.6&&R()<.6&&free(u.x,u.z,.2))bump(p,s-w*.3,sd*(h+(walk?2.6:3)),w*.42);continue}}
   const q=p.side(s,sd*(h+(walk?4:3.5)+R()*(town?5:22)));if(free(q.x,q.z,1.8)&&R()<(this.trees??.8)){used.push([q.x,q.z,1.8]);tree(q.x,q.z)}
   else if(!town&&R()<.12){const u=p.side(s,sd*(h+24+R()*18));if(free(u.x,u.z,9)){used.push([u.x,u.z,9]);house(u.x,u.z,R()*3,12,9,5.6)}}}
   // woods in the distance, grass on the verge, street lamps
   if(!town||this.townAt)for(let s=0;s<p.len;s+=16+R()*26){const q=p.side(s,sd*(h+34+R()*70));if(free(q.x,q.z,3)){const n=1+R()*5|0;for(let i=0;i<n;i++)tree(q.x+(R()-.5)*16,q.z+(R()-.5)*16,1.1)}}
   if(!snow&&!LOW)for(let s=0;s<p.len;s+=town?.6:.34){if(this.tun&&s>this.tun[0]-4&&s<this.tun[1]+4)continue;const lat=sd*(h+(walk?2.25:.35)+R()**2*(town?1.6:4)),q=p.side(s+R(),lat);let ok=true;for(const [o,e] of this.roads){if(o===p)continue;const j=o.proj(q.x,q.z);if(j.s>-6&&j.s<o.len+3&&Math.abs(j.lat)<e+(walk?2.1:.3)){ok=false;break}}for(const [a,b,e] of this.keepOut)if((a-q.x)**2+(b-q.z)**2<e*e)ok=false;if(ok&&Math.abs(q.x)+Math.abs(q.z)>=0)tufts_.push([q.x,q.z,R()*6.28,.38+R()*.5])}
   if(walk&&this.style=='town'&&sd>0)for(let s=14;s<p.len;s+=31){const q=p.side(s,sd*(h+2.3));if(!free(q.x,q.z,.01))continue;const f=rgt(q.h);tube(sb,[q.x,0,q.z],[q.x,6.6,q.z],.06,STEEL,8);tube(sb,[q.x,6.55,q.z],[q.x-f[0]*sd*1.7,6.85,q.z-f[1]*sd*1.7],.04,STEEL,6);sb.box(q.x-f[0]*sd*1.9,6.8,q.z-f[1]*sd*1.9,.75,.09,.28,tint(0x8d9498,'metal'),-q.h)}}
  // repairs and covers in the road
  if(!this.customRoad)for(let s=12;s<M.len-6;s+=11+R()*24){const l=(R()-.5)*(half*2-1.6),w=.5+R()*.7,L=1+R()*5;if(R()<.55)this.rb.strip(M,l-w,l+w,s,s+L,tint([0x5b5d60,0x707274,0x626467][R()*3|0],'tar'),2);else if(this.style=='town'){const q=M.side(s,l),n=[];for(let i=0;i<16;i++)n.push([q.x+Math.cos(i/8*PI)*.34,q.z+Math.sin(i/8*PI)*.34]);this.rb.flat(n,tint(0x3c3e40,'stone'))}}
  if(tufts_.length&&AS)this.group.add(tufts(tufts_));
  const g=this.group,m=mats();const a=this.rb.mesh(m.flat,1),b=this.mb.mesh(m.flat,2);a.receiveShadow=b.receiveShadow=true;const c=this.sb.mesh(m.solid);c.castShadow=c.receiveShadow=true;g.add(a,b,c);
  if(this.glow){g.add(this.glow.mesh(m.glow))}
  g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.frustumCulled=o!==a&&o!==b});}
 dispose(){const keep=new Set(Object.values(GEO));this.group.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();else if(o.shared)o.dispose();else if(o.isMesh&&!keep.has(o.geometry))o.geometry.dispose()});this.group.removeFromParent()}
}
