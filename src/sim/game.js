// The drive: player car, camera, cockpit, scenario sequence.
const WEATHER={day:{sky:0xa9d4f0,top:0x5f9fd8,fog:0xcfe2ec,near:140,far:900,sun:2.4,hemi:1.5,ground:0x7fae5a,dark:0},fog:{sky:0xc3c9cc,top:0xb4bbbf,fog:0xc3c9cc,near:4,far:78,sun:.35,hemi:1.7,ground:0x82a06a,dark:.45},night:{sky:0x0b1424,top:0x050a14,fog:0x0b1424,near:30,far:420,sun:.10,hemi:.24,ground:0x55803f,dark:1},snow:{sky:0xd5dde3,top:0xb3c1cc,fog:0xdbe2e7,near:60,far:480,sun:1.0,hemi:1.7,ground:0xeef2f5,dark:.2}};
class Game{
 constructor(canvas,o={}){this.o=o;this.canvas=canvas;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:o.aa??true,powerPreference:'high-performance',preserveDrawingBuffer:!!o.capture});r.outputColorSpace=THREE.SRGBColorSpace;r.shadowMap.enabled=o.shadows??true;r.shadowMap.type=THREE.PCFShadowMap;r.autoClear=false;
  const S=this.scene=new THREE.Scene();S.fog=new THREE.Fog(0xffffff,100,900);this.cam=new THREE.PerspectiveCamera(68,1.6,.08,1400);S.add(this.cam);
  this.sun=new THREE.DirectionalLight(0xfff1dc,2.4);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:200});this.sun.shadow.bias=-.0012;this.sun.shadow.normalBias=.05;S.add(this.sun,this.sun.target);
  this.hemi=new THREE.HemisphereLight(0xdcefff,0x8f9a76,1.5);S.add(this.hemi);
  const gm=new THREE.MeshLambertMaterial({color:0x7fae5a,depthWrite:false});this.ground=new THREE.Mesh(new THREE.PlaneGeometry(2600,2600).rotateX(-PI/2),gm);this.ground.renderOrder=0;this.ground.receiveShadow=true;S.add(this.ground);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(1000,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(0.,.55,h)),1.);\n#include <colorspace_fragment>\n}'}));this.sky.renderOrder=-3;S.add(this.sky);
  const mt=drawTex('alps',2048,256,(g,w,h)=>{const R=rng(5);for(const [c,base,amp,sn] of [['#8fb0c6',120,95,1],['#6f97a6',165,55,0],['#6b9a72',205,28,0]]){const pts=[];const N=46;for(let i=0;i<=N;i++)pts.push([i/N*w,base-(i%2?1:.25)*amp*(.45+R()*.55)]);pts[N][1]=pts[0][1];g.fillStyle=c;g.beginPath();g.moveTo(0,h);pts.forEach(p=>g.lineTo(...p));g.lineTo(w,h);g.fill();if(sn){g.fillStyle='#f3f8fb';for(let i=1;i<N;i+=2){const [x,y]=pts[i],[a,b]=pts[i-1],[c2,d]=pts[i+1],t=.42;g.beginPath();g.moveTo(x,y);g.lineTo(lerp(x,a,t),lerp(y,b,t));g.lineTo(lerp(x,a,t*.45),lerp(y,b,t*.8));g.lineTo(x,lerp(y,(b+d)/2,t*.62));g.lineTo(lerp(x,c2,t*.45),lerp(y,d,t*.85));g.lineTo(lerp(x,c2,t),lerp(y,d,t));g.fill()}}}});
  mt.wrapS=THREE.RepeatWrapping;mt.repeat.set(2,1);this.alps=new THREE.Mesh(new THREE.CylinderGeometry(900,900,190,48,1,true),new THREE.MeshBasicMaterial({map:mt,side:THREE.BackSide,alphaTest:.5,depthWrite:false,depthTest:false,fog:false}));this.alps.renderOrder=-2;S.add(this.alps);
  this.spot=new THREE.SpotLight(0xfff0d0,0,120,.5,.6,1.1);S.add(this.spot,this.spot.target);
  if(1){const g=new THREE.BufferGeometry(),n=700,p=new Float32Array(n*3),R=rng(9);for(let i=0;i<n;i++){p[i*3]=(R()-.5)*36;p[i*3+1]=R()*14;p[i*3+2]=(R()-.5)*36}g.setAttribute('position',new THREE.BufferAttribute(p,3));this.flakes=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.07,transparent:true,opacity:.9}));this.flakes.frustumCulled=false;this.flakes.visible=false;S.add(this.flakes)}
  this.body=vehicle('car',0x1663b0);{const q=this.body.userData.lamps.glow;[q[0],q[2]].forEach(x=>x.material.opacity=0)}S.add(this.body);this.w={...WEATHER.day};this.wc={};
  this.cockpit();this.rt=new THREE.WebGLRenderTarget(384,112,{samples:0});this.rt.texture.colorSpace=THREE.SRGBColorSpace;this.mir.material.map=this.rt.texture;this.mcam=new THREE.PerspectiveCamera(22,384/112,.5,1400);
  this.frame=0;this.look=0;this.lookT=0;this.drag=0;this.input={};this.time=0;this.cine=!!o.cine;this.mirrorOn=!o.capture;this.assist=true;this.reset();this.resize()}
 cockpit(){const c=this.cs=new THREE.Scene();this.cc=new THREE.PerspectiveCamera(68,1.6,.03,10);c.add(new THREE.HemisphereLight(0xffffff,0x5a5f66,1.7));const d=new THREE.DirectionalLight(0xffffff,1.2);d.position.set(1,3,1);c.add(d);this.cl=c.children.slice();
  const b=new Batch(),k=0x2b2f34,k2=0x1d2024;// eye at the origin, wheel in front of it, passenger side to the right
  const quad=(a,e,f,g,q)=>b.quad(a,e,f,g,col(q));
  quad([-.75,-.36,-.62],[1.35,-.36,-.62],[1.35,-.29,-1.05],[-.75,-.29,-1.05],k);quad([-.75,-.8,-.55],[1.35,-.8,-.55],[1.35,-.36,-.62],[-.75,-.36,-.62],k2);
  // instrument hood
  for(let i=0;i<8;i++){const a=PI-i/8*PI,e=PI-(i+1)/8*PI,X=q=>Math.cos(q)*.21,Y=q=>-.36+Math.sin(q)*.115;quad([X(a),Y(a),-.6],[X(e),Y(e),-.6],[X(e),Y(e),-.86],[X(a),Y(a),-.86],0x34393f)}
  // bonnet
  quad([-.55,-.31,-1.05],[1.2,-.31,-1.05],[1.05,-.37,-1.95],[-.4,-.37,-1.95],0x1b5ea6);
  // pillars and roof edge
  quad([-.76,-.3,-.78],[-.71,-.3,-.82],[-.61,.46,-.45],[-.66,.46,-.41],k2);quad([1.26,-.3,-.82],[1.34,-.3,-.78],[1.24,.46,-.41],[1.16,.46,-.45],k2);quad([-.75,.4,-.47],[1.35,.4,-.47],[1.35,.55,-.2],[-.75,.55,-.2],k2);
  // doors
  quad([-.76,-.9,-.8],[-.76,-.9,1],[-.76,-.32,1],[-.76,-.32,-.8],k);quad([1.36,-.9,1],[1.36,-.9,-.8],[1.36,-.32,-.8],[1.36,-.32,1],k);quad([-.78,-.32,.55],[-.78,-.32,.35],[-.7,.5,.3],[-.7,.5,.5],k2);
  // centre screen
  b.box(.42,-.42,-.63,.26,.16,.02,0x0e1114);
  const m=b.mesh(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));c.add(m);
  const w=this.wheel=new THREE.Group(),wm=new THREE.MeshLambertMaterial({color:0x17191b}),ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.016,8,32),wm);w.add(ring);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.03,16).rotateX(PI/2),wm);w.add(hub);for(const [x,y,a,l] of [[-.1,0,0,.12],[.1,0,0,.12],[0,-.1,PI/2,.12]]){const s=new THREE.Mesh(new THREE.BoxGeometry(l,.03,.014),wm);s.position.set(x,y,0);s.rotation.z=a;w.add(s)}
  const wg=new THREE.Group();wg.position.set(0,-.435,-.44);wg.rotation.x=-.38;wg.add(w);c.add(wg);
  this.dashC=document.createElement('canvas');this.dashC.width=256;this.dashC.height=128;this.dashT=new THREE.CanvasTexture(this.dashC);this.dashT.colorSpace=THREE.SRGBColorSpace;const dm=new THREE.Mesh(new THREE.PlaneGeometry(.21,.105),new THREE.MeshBasicMaterial({map:this.dashT,transparent:true}));dm.position.set(0,-.288,-.59);dm.rotation.x=-.2;dm.visible=!this.o.touch;c.add(dm);
  const f=new THREE.Mesh(new THREE.BoxGeometry(.27,.09,.02),new THREE.MeshLambertMaterial({color:0x17191b}));this.mirF=f;f.scale.setScalar(.82);f.position.set(.38,.315,-.62);f.rotation.y=-.42;c.add(f);const g=new THREE.PlaneGeometry(.25,.073),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));this.mir=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff}));this.mir.position.set(0,0,.0115);f.add(this.mir)}
 resize(w,h){const c=this.canvas;w??=c.clientWidth;h??=c.clientHeight;if(!w||!h)return;this.r.setPixelRatio(this.o.pr??Math.min(devicePixelRatio||1,this.lowq?1:1.6));this.r.setSize(w,h,false);const a=w/h,f=a<1?82:a<1.3?74:64;for(const k of [this.cam,this.cc]){k.aspect=a;k.fov=f;k.updateProjectionMatrix()}this.mirF.position.x=a<1.1?.1:this.o.touch?.03:.27}
 reset(){Object.assign(this,{x:0,z:0,h:0,v:0,steer:0,ind:0,lights:0,hazard:false,len:4.4,wid:1.78,s:0,sM:0,latM:0,lat:0,front:0,still:0,failed:null,passedNow:false,over:false,time:0,time0:0,off:0,engineOff:false,tunnel:false,acc:0,indT:0,stoppable:false,turned:false,curLane:null,revT:0,cut:0})}
 // -- scenario sequence
 begin(ids,o={}){this.clear();this.ids=ids;this.i=o.at||0;this.mode=o.mode||'single';this.load(this.i,true)}
 clear(){for(const s of [this.stage,this.next,this.old])s?.dispose();this.stage=this.next=this.old=null}
 make(id,pose){const d=DEFS.find(d=>d.id==id),s=new Stage(d,DEFS.indexOf(d)+1);s.group.position.set(pose.x,0,pose.z);s.group.rotation.y=-pose.h;s.pose=pose;this.scene.add(s.group);return s}
 load(i,fresh){const id=this.ids[i];if(fresh){this.clear();this.stage=this.make(id,{x:0,z:0,h:0});const v=this.mode=='tour'&&this.stage.style!='mway'?this.stage.v0*.6:this.stage.v0;this.reset();const p=this.stage.way.at(0);Object.assign(this,{x:p.x,z:p.z,h:p.h,v:v*KMH,lights:this.stage.startLights||0});this.snap=true}
  this.prep();this.i=i;this.o.onScenario?.(id)}
 prep(){const k=this.stage;Object.assign(this,{s:k.way.proj(this.x,this.z,0,40).s,failed:null,passedNow:false,over:false,time0:0,off:0,stoppable:false,curLane:null,turned:false,overT:0,done:false,engineOff:false,tunnel:false,still:0});this.speedT=0;this.way=k.way;if(k.siren&&this.o.onSiren)this.o.onSiren(null)}
 get def(){return this.stage.def}
 fail(key){if(this.failed||this.passedNow||this.ghost)return;this.failed=key;this.o.onResult?.(this.stage.id,false,key)}
 pass(){if(this.failed||this.passedNow)return;this.passedNow=true;this.o.onResult?.(this.stage.id,true)}
 finishStage(){const k=this.stage;if(!this.failed&&!this.passedNow){for(const f of k.finals){const r=f(this);if(r!==true&&r){this.fail(r);break}}this.pass()}}
 compose(a,b){const f=fwd(a.h),r=rgt(a.h);return {x:a.x+r[0]*b.x-f[0]*b.z,z:a.z+r[1]*b.x-f[1]*b.z,h:a.h+b.h}}
 inv(a,p){const dx=p.x-a.x,dz=p.z-a.z,f=fwd(a.h),r=rgt(a.h);return {x:dx*r[0]+dz*r[1],z:-(dx*f[0]+dz*f[1]),h:p.h-a.h}}
 advance(){ // on to the next scenario of the long drive
  const n=this.i+1;if(n>=this.ids.length){this.done=true;this.o.onEnd?.();return}
  if(!this.next){this.o.onCut?.();this.load(n,true);return}
  this.old?.dispose();this.old=this.stage;const w=this.compose(this.stage.pose,this),nx=this.next,l=this.inv(nx.pose,w);this.stage=nx;this.next=null;Object.assign(this,{x:l.x,z:l.z,h:angd(l.h,0)});this.load(n,false)}
 fits(a,b){return a.exitP==b.entry&&!b.cut&&!DEFS.find(d=>d.id==b.id).cutBefore}
 prepareNext(){const id=this.ids[this.i+1];if(!id||this.next||this.noNext==id)return;const s=this.make(id,this.compose(this.stage.pose,this.stage.exit));if(!this.fits(this.stage,s)||s.cut){s.dispose();this.noNext=id;return}this.next=s}
 // -- one step of time
 tick(dt){const k=this.stage;if(!k||this.paused)return;this.time+=dt;this.time0+=dt;if(this.bot)this.drive(dt);this.physics(dt);
  const p=k.way.proj(this.x,this.z,this.s);this.s=p.s;this.lat=p.lat;const m=k.M.proj(this.x,this.z,this.sM==null?null:undefined);this.sM=m.s;this.latM=m.lat;this.front=this.s+FRONT;this.still=this.v<.12?this.still+dt:0;
  k.lightsObj.forEach(l=>l.upd(dt,this));k.npcs.forEach(n=>n.update(dt,this));if(this.old&&this.s<70){const g=this.ghost;this.ghost=true;this.old.npcs.forEach(n=>{if(n.on===true)n.update(dt,{...this,x:1e5,z:1e5,ghost:true,fail(){},pass(){},dark:this.dark})});this.ghost=g}else if(this.old){this.old.dispose();this.old=null}
  if(k.siren){const a=k.siren;this.o.onSiren?.(a.on===true&&!a.gone&&a.v>0?clamp(1-Math.abs(a.s-this.sM)/110,0,1):0)}
  for(const c of k.checks)c(this,dt);
  // general rules: limit, collisions, leaving the road or the way
  let lim=50;for(const [s,v] of k.limits)if(this.s>=s)lim=v;this.limit=lim;if(this.v*3.6>lim+7){this.speedT+=dt;if(this.speedT>1.3)this.fail('speed')}else this.speedT=0;
  if(this.mode!='video')for(const n of k.npcs)if(!n.gone&&n.mesh.visible&&Math.abs(n.x-this.x)<60&&n.type!='ball'&&overlap(this,n)&&(this.v>.4||n.v>.5)){this.hit=n.type+n.s.toFixed(0);this.fail('crash');this.crash(n)}
  for(const o of k.solids)if(Math.abs(o.x-this.x)<9&&overlap(this,o)){this.hit='solid';this.fail('crash');this.crash(o)}
  let on=false;for(const [r,h] of k.roads){const q=r.proj(this.x,this.z);if(Math.abs(q.lat)<h+.6&&q.s>-8&&q.s<r.len+8){on=true;break}}
  this.off=on?0:this.off+dt;if(this.off>.35)this.fail('offroad');if(!on&&this.v>8)this.v-=5*dt;
  if(Math.abs(this.lat)>(k.style=='mway'?16:12))this.fail('wrongway');
  if(this.ind){this.indT+=dt;if(this.ind&&Math.abs(this.steer)>.12&&Math.sign(this.steer)==this.ind)this.turned=true;if(this.turned&&Math.abs(this.steer)<.03){this.ind=0;this.turned=false}}else{this.indT=0;this.turned=false}
  if(!this.done){if(this.s>=k.end)this.finishStage();
   if(this.mode=='tour'){if(this.s>k.way.len-95)this.prepareNext();if(this.s>=k.way.len-1){if(this.failed||this.passedNow)this.advance()}
    else if(this.failed&&(Math.abs(this.lat)>8.5||this.off>1.2||this.stuck>2.5||this.failed=='crash')){this.overT=(this.overT||0)+dt;if(this.overT>2.2){this.advanceCut()}}
    this.stuck=this.failed&&this.v<.3?(this.stuck||0)+dt:0}
   else if((this.failed||this.passedNow)&&!this.over){this.overT=(this.overT||0)+dt;if(this.overT>(this.failed?1.1:.5)){this.over=true;this.o.onOver?.(!this.failed,this.failed)}}}}
 advanceCut(){this.next?.dispose();this.next=null;const n=this.i+1;this.overT=0;if(n>=this.ids.length){this.done=true;this.o.onEnd?.();return}this.o.onCut?.();this.load(n,true)}
 crash(o){const d=Math.sign((o.x-this.x)*Math.sin(this.h)-(o.z-this.z)*Math.cos(this.h))||1;this.x-=Math.sin(this.h)*.12*d;this.z+=Math.cos(this.h)*.12*d;this.v=0;if(this.o.onCrash&&!this.cT){this.o.onCrash();this.cT=1;setTimeout(()=>this.cT=0,700)}}
 physics(dt){const k=this.stage,I=this.input,g=(k.grip??1);let th=I.gas||0,br=I.brake||0,v=this.v;if(this.engineOff)th=0;
  if(this.v<.15&&br&&!th){this.revT+=dt}else if(!br)this.revT=0;const rev=this.revT>.5&&br&&!this.bot;
  if(rev)v=Math.max(-2.2,v-1.5*dt);else{const mx=k.weather=='snow'?1.4:lerp(3.9,1.0,clamp(v/40,0,1));let a=th*mx-(v>0?.25+v*v*.00045+(this.engineOff?.35:0):0);if(v<0){v=Math.min(0,v+(th?4:3)*dt);a=th?1:0}if(br&&v>0)a=-br*7.6*g;const nv=v+a*dt;v=v>0&&nv<0?0:nv;if(!th&&!br&&v>0&&v<.05)v=0}
  this.acc=(v-this.v)/dt;this.v=v;
  const vv=Math.max(1,Math.abs(v)),grip=5.8*Math.min(1,g*1.15),mxs=Math.min(.62,Math.atan(2.7*grip/(vv*vv)));let tgt;
  if(this.hand&&this.bot){/* tests: key presses and steering help instead of the exact driver */const w=clamp(this.botSteer,-mxs,mxs),d=w-this.steer;I.steer=this.hand=='keys'&&Math.abs(this.latWant-this.lat)>.15&&Math.abs(d)>Math.min(mxs*.2,.02)?Math.sign(d):0}const bot=this.bot&&!this.hand;
  if(I.steer!=null&&Math.abs(I.steer)>.02&&!bot){tgt=I.steer*Math.min(mxs,.62);this.manual=.35}else if(bot){tgt=clamp(this.botSteer,-mxs,mxs)}else{this.manual=Math.max(0,(this.manual||0)-dt);tgt=0;if(this.assist)tgt=clamp(this.assistSteer()*(1-this.manual),-mxs,mxs)}
  const rate=(bot?2.5:Math.abs(I.steer||0)>.02?lerp(1.15,.32,clamp(vv/30,0,1)):1.5)*dt;this.steer+=clamp(tgt-this.steer,-rate,rate);this.steer=clamp(this.steer,-mxs*1.05,mxs*1.05);
  this.h+=this.v/2.7*Math.tan(this.steer)*dt;const f=fwd(this.h);this.x+=f[0]*this.v*dt;this.z+=f[1]*this.v*dt}
 pursue(path,s,lat){const L=clamp(3+Math.abs(this.v)*.55,4,18),q=typeof lat=='function'?path.side(s+L,lat(s+L)):path.side(s+L,lat||0),dx=q.x-this.x,dz=q.z-this.z,f=fwd(this.h),r=rgt(this.h),X=dx*r[0]+dz*r[1],Y=dx*f[0]+dz*f[1];return Math.atan(2*2.7*X/Math.max(4,X*X+Y*Y))}
 assistSteer(){ // steering help: keeps the lane and takes the turn that is signalled
  const k=this.stage;let best=null,bc=1e9;for(const p of k.lanes){const q=p.proj(this.x,this.z);if(q.s>p.len-1.5||q.s<-6)continue;const dh=Math.abs(angd(q.h,this.h));if(dh>1.1)continue;let c=Math.abs(q.lat)+dh*5;const rd=k.def.id.startsWith('round');if(rd){const i='rsl'.indexOf(p.turn);c+=(this.ind==1?i:2-i)*.6}
   const tj=k.turnAt??=k.j?k.j.s-(k.j.half+9):1e9;if(!rd&&p.turn&&this.s<tj+3){const w=this.ind==1?'r':this.ind==-1?'l':'s';c+=p.turn==w?0:p.turn=='s'?.4:.9}if(p===this.curLane)c-=.35;if(c<bc){bc=c;best=[p,q.s,q.lat]}}
  if(!best||bc>6)return 0;if(this.manual>0||this.curLane!==best[0])this.offs=Math.abs(best[2])<.35||Math.abs(best[2])>1.15||this.curLane!==best[0]&&!(this.manual>0)?0:clamp(best[2],-.95,.95);this.curLane=best[0];return clamp(this.pursue(best[0],best[1],this.offs||0),-.5,.5)}
 // -- driver used for videos and tests: keeps every rule, or breaks it as told
 drive(dt){const k=this.stage,A=k.auto,bad=this.bot=='bad',b=bad?(this.botMode||k.def.bad||'naive'):null,naive=bad&&!['nosignal','fast','close','highbeam','left','tight','nobrake'].includes(b),G=this;let lim=50;for(const [s,v] of k.limits)if(this.s+(bad?0:Math.max(0,(this.v*this.v-(v*KMH)**2)/3.4+4))>=s)lim=v;let vt=lim*KMH*(bad?1:.96);
  const way=bad&&k.bad0||bad&&k.badWay&&k.lanes.find(l=>l.turn==k.badWay)||k.way,ws=way===k.way?this.s:way.proj(this.x,this.z).s;
  if(b!='nobrake')for(let d=0;d<45;d+=3){const c=way.curv(ws+d);if(c>.003)vt=Math.min(vt,Math.sqrt((2.5*(k.grip?.35:1))/c+2*1.6*Math.max(0,d-3)))}
  let stop=1e9;if(!naive){for(const h of k.holds)if(!h.ok&&!((h.ok=h.until(this)&&h.latch)||h.until(this))){const d=h.s-this.front;if(d>-2)stop=Math.min(stop,d)}}
  if(!naive||b=='stop'||b=='ignore'||b=='bus')for(const n of k.npcs){if(n.gone||!n.mesh.visible)continue;const q=k.way.proj(n.x,n.z,this.s+20,70);if(Math.abs(angd(n.h,q.h))<.6&&Math.abs(q.lat-(this.latWant||0))<1.7&&q.s>this.s&&!n.walk&&n!==k.siren){const gap=q.s-this.s-(n.len+4.4)/2;if(n===k.gapTo){if(b!='close')vt=Math.min(vt,Math.max(0,n.v+(gap-2.1*this.v-2)*.35));else vt=Math.min(vt,n.v+(gap-6)*.4);continue}if(n.v>1.5)vt=Math.min(vt,Math.max(0,n.v+(gap-1.6*this.v-3)*.4));else stop=Math.min(stop,Math.max(0,gap-4))}}
  if(A.v&&!naive){const v=A.v(this);if(v!=null)vt=Math.min(b?999:vt,v)}if(b=='bus'&&this.latWant>1)stop=1e9;
  if(b=='stop'&&k.badStop&&this.time0<60)stop=Math.min(stop,Math.max(0,k.badStop-this.front));if(bad&&k.badHold&&this.front<k.badHold+.5)stop=Math.min(stop,Math.max(0,k.badHold-this.front));if(b=='fast'){vt=110*KMH}if(bad&&k.badV)vt=Math.min(vt,k.badV*KMH);
  if(stop<.8)vt=0;else if(stop<1e8)vt=Math.min(vt,Math.sqrt(2*(k.grip?1.1:2.6)*Math.max(0,stop-.25)));const a=(vt-this.v)/.25;this.input={gas:a>0?clamp(a/3,0,1):0,brake:a<-.6?clamp(-a/7,0,1):vt<.05?1:0};if(vt<.05&&this.v<.4)this.input={gas:0,brake:1};
  let lat=A.lat&&!['ignore','stop','naive'].includes(b)?A.lat(this):0;if(k.autoLatK&&!naive){const K=k.autoLatK;let i=0;while(i<K.length-1&&this.s>K[i+1][0])i++;const [s0,l0]=K[i],[s1,l1]=K[Math.min(i+1,K.length-1)];lat=this.s<K[0][0]?0:s1>s0?lerp(l0,l1,clamp((this.s-s0)/(s1-s0),0,1)):l1}
  if(b=='pass')lat=this.s>40?-3.5:0;if(b=='left')lat=k.style=='mway'?(this.s>60?L1-L2:0):this.s>70?-3.4:0;if(b=='bus')lat=this.s>75?3.5:0;if(b=='tight'&&k.npcs[0])lat=k.npcs[0].s-this.s<20?-.95:0;if(b=='pushin')lat=this.s>40?0:0;
  const mr=(k.style=='mway'?2.2:1.9)*dt;this.latWant=(this.latWant||0);if(this.time0<.05)this.latWant=0;this.latWant+=clamp(lat-this.latWant,-mr,mr);this.botSteer=this.pursue(way,ws,this.latWant);
  let ind=0;if((b=='naive'||b=='pushin')&&k.autoInd&&this.s>k.autoInd[0]&&this.s<k.autoInd[1])ind=k.autoInd[2];if(!naive&&b!='nosignal'){if(k.autoInd&&this.s>k.autoInd[0]&&this.s<k.autoInd[1])ind=k.autoInd[2];if(A.ind)ind=A.ind(this)||ind}this.ind=ind;this.hazard=!naive&&!!A.hz?.(this);this.lights=b=='highbeam'?2:!naive&&A.light?A.light(this):k.startLights||0}
 // -- picture
 blend(dt){const k=this.stage,T=WEATHER[k.weather],w=this.w,s=this.snap?1:1-Math.exp(-dt*1.2);for(const n of ['near','far','sun','hemi','dark'])w[n]=lerp(w[n],T[n],s);for(const n of ['sky','top','fog','ground']){const c=this.wc[n]||=new THREE.Color(T[n]);c.lerp(new THREE.Color(T[n]),s)}
  const tn=this.tunnel?1:0;this.tn=this.snap?tn:lerp(this.tn||0,tn,1-Math.exp(-dt*3));const S=this.scene;S.fog.color.copy(this.wc.fog);S.fog.near=w.near;S.fog.far=w.far;this.sky.material.uniforms.a.value.copy(this.wc.sky);this.sky.material.uniforms.b.value.copy(this.wc.top);this.sun.intensity=w.sun*(1-this.tn);this.hemi.intensity=w.hemi*lerp(1,.42,this.tn);this.ground.material.color.copy(this.wc.ground);this.alps.visible=w.far>250;this.alps.material.color.setScalar(1-w.dark*.9);this.dark=Math.max(w.dark,this.tn*.8);
  this.flakes.visible=k.weather=='snow';this.cl[0].intensity=1.7*lerp(1,.22,this.dark);this.cl[1].intensity=1.2*(1-this.dark);this.snap=false}
 render(dt=1/60){const k=this.stage;if(!k)return;this.frame++;this.blend(dt);const p=this.compose(k.pose,this),f=fwd(p.h),r=rgt(p.h),B=this.body;B.position.set(p.x,0,p.z);B.rotation.y=-p.h;B.visible=this.cine;lampState(B,{ind:this.hazard?2:this.ind,brake:this.input.brake>0,t:this.time,night:this.lights>0});
  this.sun.position.set(p.x+38,62,p.z+26);this.sun.target.position.set(p.x+f[0]*18,0,p.z+f[1]*18);this.sun.position.x+=f[0]*18;this.sun.position.z+=f[1]*18;this.ground.position.set(p.x,0,p.z);this.sky.position.set(p.x,0,p.z);this.alps.position.set(p.x,78,p.z);
  const L=this.lights,dk=this.dark;this.spot.intensity=dk<.05?0:L==2?260*dk:L==1?110*dk:0;this.spot.distance=L==2?170:70;this.spot.angle=L==2?.42:.55;this.spot.position.set(p.x+f[0]*2.2,.9,p.z+f[1]*2.2);const td=L==2?45:16;this.spot.target.position.set(p.x+f[0]*td,L==2?.4:-.2,p.z+f[1]*td);
  if(this.flakes.visible){this.flakes.position.set(p.x+f[0]*10,0,p.z+f[1]*10);const a=this.flakes.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*2.2;if(y<0)y+=14;a.setY(i,y)}a.needsUpdate=true}
  const c=this.cam,R=this.r;
  if(this.cine){const C={back:11,up:5.5,ahead:12,...k.cam},t=this.cp||={...p};const h=(this.ch==null||this.frame<2)?p.h:this.ch+angd(p.h,this.ch)*(1-Math.exp(-dt*1.6));this.ch=h;const g=fwd(h);let up=C.up,bk=C.back;if(k.tun&&this.s>k.tun[0]-16&&this.s<k.tun[1]+6){up=3.0;bk=8}this.cu=this.cu==null?up:lerp(this.cu,up,1-Math.exp(-dt*2));this.cb=this.cb==null?bk:lerp(this.cb,bk,1-Math.exp(-dt*2));c.position.set(p.x-g[0]*this.cb,this.cu,p.z-g[1]*this.cb);c.lookAt(p.x+g[0]*C.ahead,.8,p.z+g[1]*C.ahead)}
  else{const I=this.input,want=I.back?PI:(I.look||0)*1.35+(this.drag||0);this.look=lerp(this.look,want,1-Math.exp(-dt*10));const bob=Math.sin(this.time*9)*Math.min(.006,Math.abs(this.v)*.0004);c.position.set(p.x-r[0]*.37+f[0]*-.1,1.24+bob,p.z-r[1]*.37+f[1]*-.1);c.rotation.set(0,0,0);c.rotation.order='YXZ';c.rotation.y=-(p.h+this.look);c.rotation.x=-.035-clamp(this.acc*-.0022,-.02,.02)}
  if(!this.cine&&this.mirrorOn&&this.frame%(this.lowq?3:2)==0){const m=this.mcam;m.position.set(p.x-f[0]*2.4,1.3,p.z-f[1]*2.4);m.rotation.set(0,-(p.h+PI),0);const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(this.rt);R.clear();R.render(this.scene,m);R.setRenderTarget(null);R.shadowMap.autoUpdate=sh}
  R.clear();R.render(this.scene,c);
  if(!this.cine){this.cc.rotation.set(-.035,-this.look,0,'YXZ');this.wheel.rotation.z=-this.steer*(4.2);this.dash();R.clearDepth();R.render(this.cs,this.cc)}}
 dash(){const v=Math.round(Math.abs(this.v*3.6)),bl=this.time%.8<.45,l=bl&&(this.hazard||this.ind==-1),r=bl&&(this.hazard||this.ind==1),key=[v,l,r,this.lights,this.v<-.1,this.engineOff].join();if(key==this.dk)return;this.dk=key;const g=this.dashC.getContext('2d');g.fillStyle='#0b0e11';g.fillRect(0,0,256,128);g.textAlign='center';g.fillStyle='#fff';g.font='700 62px sans-serif';g.fillText(v,128,72);g.font='18px sans-serif';g.fillStyle='#9fb0bd';g.fillText(this.v<-.1?'R  km/h':'km/h',128,98);const ar=(x,s,on)=>{g.fillStyle=on?'#2bff88':'#1c3a2b';g.beginPath();g.moveTo(x+s*20,40);g.lineTo(x,22);g.lineTo(x,58);g.fill()};ar(44,-1,l);ar(212,1,r);g.fillStyle=this.lights==2?'#4aa3ff':this.lights?'#2bff88':'#26323b';g.beginPath();g.arc(34,96,9,0,7);g.fill();if(this.engineOff){g.fillStyle='#ff5a3c';g.fillRect(200,86,30,20)}this.dashT.needsUpdate=true}
 dispose(){this.clear();this.rt.dispose();this.r.dispose()}
}
return {Game,DEFS,ready:()=>Promise.all(pending),TEX,preload:c=>c.forEach(x=>svgTex(x))};
