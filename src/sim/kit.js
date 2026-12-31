// Building kit for scenarios: roads, signs, lights, traffic, and the checks that decide pass or fail.
const LANE=1.75,FRONT=2.2;
const TAR=col(0x5d6368),TAR2=col(0x666c71),WALK=col(0xb9b6ae),KERB=col(0xd8d6cf),WHITE=col(0xf4f4f0),YEL=col(0xf6bd16),GRASS=col(0x7fae5a),REDT=col(0xb5483c),RAIL=col(0x8d959b),GRAVEL=col(0x8c8478);
class Stage{
 constructor(def,seed=1){this.def=def;this.id=def.id;this.R=rng(seed*977+13);this.group=new THREE.Group();this.rb=new Batch();this.mb=new Batch();this.sb=new Batch();this.npcs=[];this.checks=[];this.finals=[];this.holds=[];this.roads=[];this.lanes=[];this.limits=[[0,50]];this.auto={};this.lightsObj=[];this.solids=[];this.v0=0;this.half=3.5;this.style='town';this.weather='day';this.nav=[];this.cam={};this.dark=null;this.keepOut=[];this.gaps=[];this.walkGaps=[];this.entry='two';this.exitP='two';this.houses=true;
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
   (this.late||=[]).push(()=>{this.rb.flat([F(sx*this.half,sz*half),...arc(4)],TAR);if(walk){const a=arc(4),b=arc(2.1);for(let i=0;i<6;i++)this.rb.flat([a[i],a[i+1],b[i+1],b[i]],WALK)}})}
  if(T)this.late.push(()=>{this.rb.flat([F(-this.half-4,half),F(this.half+4,half),F(this.half+4,-half),F(-this.half-4,-half)],TAR);const a=F(-this.half-4,-half),b=F(this.half+4,-half);if(walk)this.rb.flat([a,b,F(this.half+4,-half-2),F(-this.half-4,-half-2)],WALK)});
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
  if(walk)for(const sd of [-1,1]){const G=wgaps.filter(g=>!g[2]||g[2].includes(sd>0?'E':'W')||g[2].includes('*'));cut(from,s1,G,(a,b)=>{rb.strip(p,sd>0?half:-half-2,sd>0?half+2:-half,a,b,WALK,4);rb.strip(p,sd>0?half:-half-.18,sd>0?half+.18:-half,a,b,KERB,4)})}
  const spans=Array.isArray(centre)?centre:[[s0,s1,centre]];
  for(const [a,b,t] of spans)cut(Math.max(a,from-3),Math.min(b,s1),gaps,(x,y)=>{if(t=='solid')mb.strip(p,-.08,.08,x,y,WHITE,4);else if(t=='double'){mb.strip(p,-.2,-.08,x,y,WHITE,4);mb.strip(p,.08,.2,x,y,WHITE,4)}else if(t=='dash')this.dash(p,0,x,y,3,6);else if(t=='warn')this.dash(p,0,x,y,6,3)});
  if(edge)for(const sd of [-1,1])cut(from,s1,gaps,(a,b)=>mb.strip(p,sd*(half-.25)-.07,sd*(half-.25)+.07,a,b,WHITE,4))}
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
  let town=this.style=='town';const sb=this.sb,walls=[0xf3ead7,0xe9dcc3,0xf6f2ea,0xe6cfc0,0xdfe5e3,0xf0dcae],roofs=[0x9c4a34,0x7d4636,0x5e5550,0xa85a3c],mount=this.style=='mount',snow=this.weather=='snow';
  const tree=(x,z,big=1)=>{const pine=mount||snow||R()<.3,h=(pine?7:5.5)*(.7+R()*.6)*big,c=pine?[0x2f5d3a,0x3a6b41,0x27523a][R()*3|0]:[0x5c9140,0x6fa448,0x4f8240][R()*3|0];sb.cone(x,0,z,.22,h*.3,0x6b4d33,5,.18);if(pine){for(let i=0;i<3;i++)sb.cone(x,h*(.16+i*.24),z,h*(.27-i*.065),h*.42,snow&&i==2?0xf1f5f7:c,7)}else{sb.cone(x,h*.24,z,h*.16,h*.24,c,7,h*.34);sb.cone(x,h*.48,z,h*.34,h*.27,c,7,h*.24);sb.cone(x,h*.75,z,h*.24,h*.2,c,7,h*.06)}};
  const house=(x,z,ry,w,d,h)=>{const wall=walls[R()*walls.length|0],rf=snow?0xf1f5f7:roofs[R()*roofs.length|0],C=Math.cos(ry),S=Math.sin(ry),P=(a,b,e)=>[x+a*C+e*S,b,z-a*S+e*C];sb.box(x,0,z,w,h,d,wall,ry);
   const rh=Math.min(w,d)*.42,o=.55,k=col(rf),kw=col(wall),W=w/2,D=d/2;const e=[P(-W-o,h-.25,D+o),P(W+o,h-.25,D+o),P(W+o,h-.25,-D-o),P(-W-o,h-.25,-D-o)],r1=P(-W-o,h+rh,0),r2=P(W+o,h+rh,0);sb.quad(e[0],e[1],r2,r1,k);sb.quad(e[2],e[3],r1,r2,k);sb.tri(e[1],e[2],P(W+o-.02,h+rh,0),kw);sb.tri(e[3],e[0],P(-W-o+.02,h+rh,0),kw);
   const win=(a,y,ed,sd,ww=1)=>{const q=sd=='f'?[a,y,ed]:null;for(const [cc,m,off] of [[0xffffff,.12,.015],[this.dark>.4&&R()<.6?0xffd98a:0x44586a,0,.03]]){const K=col(cc),A=ww/2+m,B=1.25+m*2;if(sd=='f'){const g=Math.sign(ed),e2=ed+g*off,p=[P(a-g*A,y-m,e2),P(a+g*A,y-m,e2),P(a+g*A,y-m+B,e2),P(a-g*A,y-m+B,e2)];sb.quad(...p,K)}else{const g=Math.sign(ed),e2=ed+g*off,p=[P(e2,y-m,a+g*A),P(e2,y-m,a-g*A),P(e2,y-m+B,a-g*A),P(e2,y-m+B,a+g*A)];sb.quad(...p,K)}}};
   for(let y=1;y<h-1.5;y+=2.8){for(let a=-W+1.5;a<W-1;a+=2.4)for(const s of [-1,1])win(a,y,s*D,'f');for(let a=-D+1.6;a<D-1.1;a+=2.6)for(const s of [-1,1])win(a,y,s*W,'s')}};
  if(!this.bare)for(const [p,h] of [...this.roads])for(const sd of [-1,1])for(let s=town?6:4;s<p.len;s+=town?13+R()*7:9+R()*15){if(this.townAt)town=this.townAt(s);
   if(this.way&&this.noHouse&&s>this.noHouse[0]&&s<this.noHouse[1])continue;
   if(town&&(this.houses||this.townAt)){const w=9+R()*5,d=8+R()*3,l=h+(walk?3.5:4)+d/2+R()*4,q=p.side(s,sd*l);if(free(q.x,q.z,Math.max(w,d)*.62)){used.push([q.x,q.z,Math.max(w,d)*.62]);house(q.x,q.z,-q.h+PI/2,w,d,5.6+(R()*3|0)*2.8);continue}}
   const q=p.side(s,sd*(h+(walk?4:3.5)+R()*(town?5:22)));if(free(q.x,q.z,1.8)&&R()<(this.trees??.8)){used.push([q.x,q.z,1.8]);tree(q.x,q.z)}
   else if(!town&&R()<.12){const u=p.side(s,sd*(h+24+R()*18));if(free(u.x,u.z,9)){used.push([u.x,u.z,9]);house(u.x,u.z,R()*3,12,9,5.6)}}}
  const g=this.group,m=mats();const a=this.rb.mesh(m.flat,1),b=this.mb.mesh(m.flat,2);a.receiveShadow=b.receiveShadow=true;const c=this.sb.mesh(m.solid);c.castShadow=c.receiveShadow=true;g.add(a,b,c);
  if(this.glow){g.add(this.glow.mesh(m.glow))}
  g.traverse(o=>{if(o.isMesh)o.frustumCulled=o!==a&&o!==b});}
 dispose(){this.group.traverse(o=>{if(o.isMesh&&!Object.values(GEO).includes(o.geometry))o.geometry.dispose()});this.group.removeFromParent()}
}
