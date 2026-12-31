// Simulator core: geometry, meshes, vehicles, traffic. Local frame of a scenario: metres, x right, z towards the viewer, heading 0 looks to -z and grows clockwise.
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,KMH=1/3.6;
const fwd=h=>[Math.sin(h),-Math.cos(h)],rgt=h=>[Math.cos(h),Math.sin(h)];
const angd=(a,b)=>{let d=(a-b)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d};
const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

class Path{ // points one metre apart
 constructor(pts){this.p=pts;this.len=pts.length-1}
 static from(x=0,z=0,h=0){return new PathB(x,z,h)}
 static spline(cp){ // smooth curve through control points
  const c=new THREE.CatmullRomCurve3(cp.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal'),n=Math.round(c.getLength()),q=c.getSpacedPoints(n);
  return new Path(q.map((a,i)=>{const b=q[Math.min(i+1,n)],o=q[Math.max(i-1,0)];return [a.x,a.z,Math.atan2(b.x-o.x,-(b.z-o.z))]}))}
 at(s){const n=this.p.length-1;if(s<=0||s>=n){const e=this.p[s<=0?0:n],d=s<=0?s:s-n,f=fwd(e[2]);return {x:e[0]+f[0]*d,z:e[1]+f[1]*d,h:e[2]}}
  const i=Math.floor(s),t=s-i,a=this.p[i],b=this.p[i+1];return {x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),h:a[2]+angd(b[2],a[2])*t}}
 side(s,lat){const p=this.at(s),r=rgt(p.h);return {x:p.x+r[0]*lat,z:p.z+r[1]*lat,h:p.h}}
 off(lat,a=0,b=this.len){const o=[];for(let s=a;s<=b+.01;s++){const p=this.side(s,typeof lat=='function'?lat(s):lat);o.push([p.x,p.z,p.h])}
  if(typeof lat=='function')o.forEach((p,i)=>{const n=o[Math.min(i+1,o.length-1)],q=o[Math.max(i-1,0)];p[2]=Math.atan2(n[0]-q[0],-(n[1]-q[1]))});return new Path(o)}
 rev(){return new Path([...this.p].reverse().map(p=>[p[0],p[1],p[2]+PI]))}
 plus(q){return new Path([...this.p,...q.p.slice(1)])}
 proj(x,z,hint,win=25){let bi=0,bd=1e9;const a=hint==null?0:Math.max(0,Math.floor(hint-win)),b=hint==null?this.len:Math.min(this.len,Math.ceil(hint+win));
  for(let i=a;i<=b;i++){const p=this.p[i],d=(p[0]-x)**2+(p[1]-z)**2;if(d<bd){bd=d;bi=i}}
  const p=this.p[bi],f=fwd(p[2]),r=rgt(p[2]),dx=x-p[0],dz=z-p[1];return {s:bi+dx*f[0]+dz*f[1],lat:dx*r[0]+dz*r[1],h:p[2]}}
 curv(s){const a=this.at(s-2),b=this.at(s+2);return Math.abs(angd(b.h,a.h))/4}
}
class PathB{constructor(x,z,h){this.x=x;this.z=z;this.h=h;this.o=[[x,z,h]];this.r=0}
 line(n){const f=fwd(this.h),q=Math.max(1,Math.round(n)),e=n/q;for(let i=1;i<=q;i++)this.o.push([this.x+=f[0]*e,this.z+=f[1]*e,this.h]);return this}
 arc(R,deg){const n=Math.max(2,Math.round(R*Math.abs(deg)*PI/180)),d=deg*PI/180/n,st=R*Math.abs(d);for(let i=0;i<n;i++){this.h+=d/2;const f=fwd(this.h);this.x+=f[0]*st;this.z+=f[1]*st;this.h+=d/2;this.o.push([this.x,this.z,this.h])}return this}
 get end(){return new Path(this.o)}}

// ---- geometry batches
const col=c=>{const k=new THREE.Color(c);return [k.r,k.g,k.b]};
class Batch{constructor(){this.v=[];this.c=[];this.n=[];this.u=[]}
 tri(a,b,c,k,n){if(n&&n[1]==1&&(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];this.v.push(...a,...b,...c);if(!n){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=c[0]-a[0],y2=c[1]-a[1],z2=c[2]-a[2];n=[y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2];const l=Math.hypot(...n)||1;n=n.map(q=>q/l)}for(let i=0;i<3;i++){this.n.push(...n);this.c.push(...k)}}
 quad(a,b,c,d,k,n){this.tri(a,b,c,k,n);this.tri(a,c,d,k,n)}
 flat(pts,k){for(let i=1;i<pts.length-1;i++)this.tri([pts[0][0],0,pts[0][1]],[pts[i][0],0,pts[i][1]],[pts[i+1][0],0,pts[i+1][1]],k,[0,1,0])}
 strip(path,l0,l1,s0,s1,k,step=2){let a=null;for(let s=s0;;s=Math.min(s+step,s1)){const p=path.side(s,l0),q=path.side(s,l1);if(a)this.quad([a[0].x,0,a[0].z],[a[1].x,0,a[1].z],[q.x,0,q.z],[p.x,0,p.z],k,[0,1,0]);a=[p,q];if(s>=s1)break}}
 box(x,y,z,w,h,d,c,ry=0){const k=typeof c=='string'||typeof c=='number'?col(c):c,C=Math.cos(ry),S=Math.sin(ry),P=(a,b,e)=>[x+a*C+e*S,y+b,z-a*S+e*C],W=w/2,D=d/2;
  const A=P(-W,0,D),B=P(W,0,D),E=P(W,h,D),F=P(-W,h,D),G=P(-W,0,-D),H=P(W,0,-D),I=P(W,h,-D),J=P(-W,h,-D);
  this.quad(A,B,E,F,k);this.quad(H,G,J,I,k);this.quad(G,A,F,J,k);this.quad(B,H,I,E,k);this.quad(F,E,I,J,k);this.quad(G,H,B,A,k)}
 cone(x,y,z,r,h,c,n=6,r2=0){const k=col(c);for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,p=(q,R,Y)=>[x+Math.cos(q)*R,Y,z+Math.sin(q)*R];if(r2){this.quad(p(b,r,y),p(a,r,y),p(a,r2,y+h),p(b,r2,y+h),k);this.tri(p(b,r2,y+h),p(a,r2,y+h),[x,y+h,z],k)}else this.tri(p(b,r,y),p(a,r,y),[x,y+h,z],k)}}
 mesh(mat,o=0){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.v,3);f('normal',this.n,3);f('color',this.c,3);const m=new THREE.Mesh(g,mat);m.renderOrder=o;return m}}
let MAT;
const mats=()=>MAT||=(()=>{const L=o=>new THREE.MeshLambertMaterial({vertexColors:true,...o});return {
 flat:L({depthWrite:false,side:THREE.DoubleSide}),solid:L({side:THREE.DoubleSide}),glow:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})}})();

// ---- textures
const TEX={},pending=[];
function svgTex(code){return TEX[code]||=(()=>{let svg=ART[(SIGNS.find(r=>r[0]==code)||[])[1]||code];if(!svg)throw Error('sign '+code);
 const [,w,h]=svg.match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/),r=w/h,H=256,W=Math.round(H*r);svg=svg.replace('<svg',`<svg width="${W}" height="${H}"`);
 const c=document.createElement('canvas');c.width=W;c.height=H;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData={r};
 const im=new Image();pending.push(new Promise(ok=>{im.onload=()=>{c.getContext('2d').drawImage(im,0,0,W,H);t.needsUpdate=true;ok()};im.onerror=()=>{console.warn('sign image',code);ok()}}));im.src='data:image/svg+xml,'+encodeURIComponent(svg);return t})()}
function drawTex(key,w,h,f){return TEX[key]||=(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData={r:w/h};return t})()}
const SMAT={},signMat=(key,t)=>SMAT[key]||=[new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.3,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18}),new THREE.MeshLambertMaterial({color:0x7c848a,alphaMap:null,map:t,transparent:true,alphaTest:.3,side:THREE.BackSide})];
function signMesh(t,key,h){const g=new THREE.Group(),r=t.userData.r,p=new THREE.PlaneGeometry(h*r,h),[a,b]=signMat(key,t);const back=b;if(!back.userData.d){back.userData.d=1;back.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif')}}
 g.add(new THREE.Mesh(p,a),new THREE.Mesh(p,back));return g}

// ---- vehicles. Every model looks to -z, origin on the ground in the middle.
const GEO={};
function profile(b,pts,w,c,taper=0){ // side outline [z,y] extruded over the width
 const k=col(c),n=pts.length,W=w/2,ym=Math.max(...pts.map(p=>p[1])),X=p=>W-(taper&&p[1]>.95?taper*(p[1]-.95)/(ym-.95):0);
 for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];b.quad([-X(p),p[1],p[0]],[X(p),p[1],p[0]],[X(q),q[1],q[0]],[-X(q),q[1],q[0]],k)}
 const tr=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[]);for(const [i,j,l] of tr)for(const s of [-1,1]){const P=[i,j,l].map(q=>[s*X(pts[q]),pts[q][1],pts[q][0]]);const nx=(P[1][1]-P[0][1])*(P[2][2]-P[0][2])-(P[1][2]-P[0][2])*(P[2][1]-P[0][1]);if(nx*s<0)[P[1],P[2]]=[P[2],P[1]];b.tri(...P,k)}}
const wheel=(b,x,z,r=.32,w=.22)=>{const n=12,k=col(0x1a1c1e),m=col(0x9aa1a6);for(let i=0;i<n;i++){const a=i/n*2*PI,c=(i+1)/n*2*PI,p=(q,X,R=r)=>[x+X,r+Math.sin(q)*R,z+Math.cos(q)*R];b.quad(p(a,-w/2),p(a,w/2),p(c,w/2),p(c,-w/2),k);for(const s of [-1,1]){const t=[[x+s*w/2,r,z],p(a,s*w/2),p(c,s*w/2)],u=[[x+s*(w/2+.01),r,z],p(a,s*(w/2+.01),r*.6),p(c,s*(w/2+.01),r*.6)];if(s>0){t.reverse();u.reverse()}b.tri(...t,k,[s,0,0]);b.tri(...u,m,[s,0,0])}}};
const glass=0x26323b;
const MODELS={
 car(b,c){profile(b,[[2.15,.32],[2.2,.75],[2.05,.98],[-.75,.98],[-2.0,.82],[-2.2,.6],[-2.15,.32]].reverse(),1.78,c);profile(b,[[1.85,.96],[1.25,1.42],[-.15,1.44],[-1.0,.96]].reverse(),1.6,glass,.18);profile(b,[[1.3,1.42],[1.15,1.48],[-.05,1.48],[-.2,1.42]].reverse(),1.3,c);
  for(const x of [-.8,.8]){wheel(b,x,-1.35);wheel(b,x,1.35)}b.box(0,.45,-2.2,.52,.11,.02,0xffffff);b.box(0,.5,2.2,.52,.11,.02,0xffffff);b.box(0,.62,-2.19,.7,.08,.03,0x20262a)},
 van(b,c){profile(b,[[2.6,.35],[2.62,2.2],[-1.0,2.2],[-1.9,1.25],[-2.55,1.05],[-2.6,.35]].reverse(),1.95,c);b.box(0,1.35,-.95,1.97,.6,1.0,glass);profile(b,[[-1.03,2.14],[-1.88,1.3],[-1.95,1.3],[-1.1,2.16]],1.7,glass);for(const x of [-.86,.86]){wheel(b,x,-1.75,.36);wheel(b,x,1.7,.36)}},
 lorry(b,c){b.box(0,.55,-3.55,2.4,2.3,1.9,c);b.box(0,1.75,-4.51,2.15,.85,.04,glass);b.box(0,1.75,-3.9,2.42,.75,.8,glass);b.box(0,.95,1.05,2.5,2.75,6.9,0xe8ebec);b.box(0,.6,.8,.9,.35,7.2,0x33383c);b.box(0,.55,4.45,2.4,.3,.1,0xc8161d);for(const x of [-1.05,1.05])for(const z of [-3.5,1.9,3.1])wheel(b,x,z,.5,.3)},
 bus(b,c){b.box(0,.4,0,2.5,2.65,11.6,c);b.box(0,1.35,-.1,2.53,1.05,11,glass);b.box(0,1.2,-5.81,2.2,1.4,.04,glass);b.box(0,1.5,5.81,2,1,.04,glass);b.box(0,2.72,-5.82,1.8,.26,.04,0xffa51f);b.box(0,3.05,0,2.1,.15,8,0xd9dcdd);for(const x of [-1.1,1.1]){wheel(b,x,-3.4,.48,.3);wheel(b,x,3.3,.48,.3)}},
 schoolbus(b,c){MODELS.van(b,0xffb81c)},
 tram(b,c){for(const z of [-7,7]){b.box(0,.35,z,2.4,2.9,13.4,c);b.box(0,1.45,z,2.43,1.05,12.8,glass);b.box(0,.35,z,2.44,.3,13.42,0xe9ecee)}b.box(0,1.2,-13.71,2.05,1.5,.05,glass);b.box(0,2.8,-13.72,1.6,.25,.05,0xffa51f);b.box(0,.5,0,2,2.6,.8,0x33383c);b.box(0,3.25,-5,.15,.9,1.6,0x33383c)},
 train(b,c){for(let i=0;i<4;i++){const z=-37+i*25;b.box(0,.6,z,2.9,3.2,24.2,c);b.box(0,1.9,z,2.93,.95,22,glass);b.box(0,.6,z,2.94,.4,24.2,0x40474c)}b.box(0,1.9,-49.15,2.3,1.1,.06,glass)},
 tractor(b,c){b.box(0,.8,-1.0,.95,.85,1.9,c);b.box(0,.75,.5,1.5,.7,1.2,c);b.box(0,1.45,.5,1.4,1.15,1.25,glass);b.box(0,2.6,.5,1.55,.12,1.45,c);b.box(.35,1.6,-1.3,.1,.8,.1,0x222222);wheel(b,-.85,.7,.8,.42);wheel(b,.85,.7,.8,.42);wheel(b,-.7,-1.5,.48,.3);wheel(b,.7,-1.5,.48,.3);b.box(0,.9,3.5,2.1,1.0,3.4,0x7a5a36);b.box(0,1.85,3.5,1.9,.35,3.2,0xc9a94b);wheel(b,-.95,3.6,.45,.3);wheel(b,.95,3.6,.45,.3)},
 ambulance(b){MODELS.van(b,0xf7f7f5);b.box(0,.95,.5,1.98,.24,4.1,0xffd21a);b.box(0,2.2,-.7,1.5,.17,.35,0x1f6bff);b.box(0,2.2,2.3,1.5,.17,.3,0x1f6bff);b.box(0,1.6,2.63,.18,.5,.02,0xc8161d);b.box(0,1.76,2.63,.5,.18,.02,0xc8161d);b.box(0,1.12,-2.3,.8,.1,.02,0xc8161d)},
 barrier(b){b.box(0,.55,0,3,.28,.08,0xffffff);for(let i=-1;i<2;i++)b.box(i*1.0,.55,.01,.5,.28,.09,0xd8232a);b.box(-1.2,0,0,.1,.6,.4,0x555b60);b.box(1.2,0,0,.1,.6,.4,0x555b60)},
 digger(b){b.box(0,.1,0,2.3,.7,3,0x33383c);b.box(0,.8,.2,2.2,1.1,2.2,0xf0a21a);b.box(-.5,1.9,-.1,1,1.1,1.3,glass);b.box(.6,1.4,-1.8,.3,.35,3.2,0xf0a21a);b.box(.6,.3,-3.4,.28,1.4,.3,0xf0a21a);b.box(.6,0,-3.5,.9,.6,.7,0x40474c)},
};
const SIZE={car:[4.4,1.8],van:[5.2,1.95],lorry:[9,2.5],bus:[11.6,2.5],schoolbus:[5.2,1.95],tram:[27.5,2.4],train:[99,2.9],tractor:[7.2,2.1],ambulance:[5.2,1.95],bike:[1.8,.6],ped:[.5,.55],child:[.45,.45],deer:[1.6,.5],barrier:[.4,3],digger:[6,2.3],ball:[.3,.3],officer:[.5,.6]};
const dot=(c,r=.09)=>{const m=new THREE.Mesh(GEO['d'+r]||=new THREE.SphereGeometry(r,8,6),new THREE.MeshBasicMaterial({color:c}));return m};
function glowSprite(c,s){const t=drawTex('glow',64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));m.scale.setScalar(s);return m}
function vehicle(type,color){const g=new THREE.Group(),key=type+color,[len,wid]=SIZE[type];
 if(!GEO[key]){const b=new Batch();MODELS[type](b,color);GEO[key]=b.mesh(mats().solid).geometry}
 const m=new THREE.Mesh(GEO[key],mats().solid);m.castShadow=true;g.add(m);const u=g.userData={ind:0,lamps:{}};
 const W=wid/2-.2,L=len/2,y=type=='bus'||type=='lorry'?.8:.68,add=(n,c,x,z,r=.09)=>{const d=dot(c,r);d.position.set(x,y,z);g.add(d);(u.lamps[n]||=[]).push(d)};
 if(type!='barrier'&&type!='digger'&&type!='train'){for(const s of [-1,1]){add('head',0xfff6dc,s*W,-L-.0);add('tail',0x7a1013,s*W,L);add('brake',0xff2a1f,s*W,L+.04,.13);add(s<0?'left':'right',0xffa000,s*(W+.13),-L+.05,.11);add(s<0?'left':'right',0xffa000,s*(W+.13),L,.11)}
  for(const s of [-1,1]){const q=glowSprite(0xfff1cc,2.2);q.position.set(s*W,y,-L-.15);g.add(q);(u.lamps.glow||=[]).push(q);const t=glowSprite(0xff2a1f,1.1);t.position.set(s*W,y,L+.15);g.add(t);u.lamps.glow.push(t)}}
 if(type=='ambulance'){for(const s of [-.5,.5]){const q=glowSprite(0x3f7dff,3);q.position.set(s,2.45,-.7);g.add(q);(u.lamps.blue||=[]).push(q)}}
 return g}
function lampState(g,{ind=0,brake=false,t=0,night=false,blue=false}){const l=g.userData.lamps,on=t%.8<.45,set=(n,v)=>l[n]?.forEach(d=>d.visible=v);set('left',on&&(ind==-1||ind==2));set('right',on&&(ind==1||ind==2));set('brake',brake);set('glow',night);l.blue?.forEach((q,i)=>q.visible=blue&&(Math.floor(t*6)%2==i))}
function person(kind='ped',c=0x2f6db3,c2=0x3a3f45){const g=new THREE.Group(),k=kind=='child'?.68:1,M=m=>{m.castShadow=true;return m},bx=(w,h,d,c)=>M(new THREE.Mesh(GEO[`b${w}${h}${d}`]||=new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c})));
 const leg=s=>{const p=new THREE.Group(),b=bx(.16,.82,.18,c2);b.position.y=-.41;p.add(b);p.position.set(s*.11,.82,0);g.add(p);return p},arm=s=>{const p=new THREE.Group(),b=bx(.12,.62,.14,c);b.position.y=-.28;p.add(b);const h=bx(.1,.12,.12,0xe8b894);h.position.y=-.62;p.add(h);p.position.set(s*.29,1.4,0);g.add(p);return p};
 const u={legs:[leg(-1),leg(1)],arms:[arm(-1),arm(1)]};const t=bx(.44,.64,.26,c);t.position.y=1.13;g.add(t);const h=M(new THREE.Mesh(GEO.head||=new THREE.SphereGeometry(.15,10,8),new THREE.MeshLambertMaterial({color:0xe8b894})));h.position.y=1.63;g.add(h);
 const hair=M(new THREE.Mesh(GEO.hair||=new THREE.SphereGeometry(.16,10,6,0,2*PI,0,1.6),new THREE.MeshLambertMaterial({color:kind=='officer'?0x15305e:0x4a3222})));hair.position.y=1.66;g.add(hair);
 if(kind=='officer'){const v=bx(.47,.34,.29,0xd7f205);v.position.y=1.2;g.add(v)}
 if(kind=='blind'){const st=bx(.03,1.25,.03,0xffffff);st.position.set(0,-.55,-.35);st.rotation.x=.9;u.arms[1].add(st);u.stick=1;const gl=bx(.26,.06,.05,0x111111);gl.position.set(0,1.65,-.14);g.add(gl)}
 g.scale.setScalar(k);g.userData=u;return g}
function bike(c=0xc8161d){const g=new THREE.Group(),b=new Batch();const w=z=>{const n=14;for(let i=0;i<n;i++){const a=i/n*2*PI,q=(i+1)/n*2*PI,p=(t,R,x)=>[x,.34+Math.sin(t)*R,z+Math.cos(t)*R],k=col(0x1a1c1e);b.quad(p(a,.34,-.02),p(a,.34,.02),p(q,.34,.02),p(q,.34,-.02),k);b.quad(p(a,.34,.02),p(a,.28,.02),p(q,.28,.02),p(q,.34,.02),k,[1,0,0]);b.quad(p(a,.28,-.02),p(a,.34,-.02),p(q,.34,-.02),p(q,.28,-.02),k,[-1,0,0])}};w(-.55);w(.55);b.box(0,.55,0,.05,.06,.9,c);b.box(0,.34,-.05,.05,.5,.06,c);b.box(0,.6,-.5,.05,.5,.05,c);b.box(0,1.05,-.5,.5,.04,.05,0x222222);
 const f=b.mesh(mats().solid);f.castShadow=true;g.add(f);const r=person('ped',0xe0582a);r.position.set(0,.18,.12);r.rotation.x=0;g.add(r);const u=r.userData;u.arms.forEach(a=>a.rotation.x=1.05);g.userData={rider:u,bike:1};return g}
function deer(){const g=new THREE.Group(),b=new Batch(),c=0x8a5a32;b.box(0,.75,0,.4,.45,1.15,c);b.box(0,1.05,-.65,.2,.6,.22,c);b.box(0,1.55,-.8,.2,.2,.42,c);b.box(-.12,1.75,-.7,.03,.35,.03,0x5d4124);b.box(.12,1.75,-.7,.03,.35,.03,0x5d4124);b.box(0,1,.6,.12,.14,.08,0xffffff);const m=b.mesh(mats().solid);m.castShadow=true;g.add(m);const L=[];for(const [x,z] of [[-.14,-.45],[.14,-.45],[-.14,.45],[.14,.45]]){const p=new THREE.Group(),q=new THREE.Mesh(GEO.dl||=new THREE.BoxGeometry(.09,.78,.1),new THREE.MeshLambertMaterial({color:c}));q.position.y=-.39;p.add(q);p.position.set(x,.8,z);g.add(p);L.push(p)}g.userData={deer:L};return g}
function gait(g,ph,v){const u=g.userData,a=Math.sin(ph)*Math.min(.7,v*.45);if(u.deer){u.deer.forEach((l,i)=>l.rotation.x=(i%3?1:-1)*Math.sin(ph)*Math.min(.8,v*.2));return}if(u.bike){u.rider.legs.forEach((l,i)=>l.rotation.x=.75+Math.sin(ph*.6+i*PI)*.35);return}if(!u.legs)return;u.legs[0].rotation.x=a;u.legs[1].rotation.x=-a;if(!u.pose){u.arms[0].rotation.x=-a;if(!u.stick)u.arms[1].rotation.x=a}}

// ---- oriented boxes
const corners=(o,g=0)=>{const f=fwd(o.h),r=rgt(o.h),L=o.len/2+g,W=o.wid/2+g;return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>[o.x+f[0]*L*a+r[0]*W*b,o.z+f[1]*L*a+r[1]*W*b])};
function overlap(a,b){const A=corners(a),B=corners(b);for(const h of [a.h,b.h])for(const x of [fwd(h),rgt(h)]){const p=A.map(q=>q[0]*x[0]+q[1]*x[1]),q=B.map(q=>q[0]*x[0]+q[1]*x[1]);if(Math.max(...p)<Math.min(...q)||Math.max(...q)<Math.min(...p))return false}return true}
const inBox=(o,x,z,g=0)=>{const f=fwd(o.h),r=rgt(o.h),dx=x-o.x,dz=z-o.z;return Math.abs(dx*f[0]+dz*f[1])<o.len/2+g&&Math.abs(dx*r[0]+dz*r[1])<o.wid/2+g};

// ---- traffic
class Npc{ // follows a path. holds: places to stop at until a condition is true
 constructor(k,type,path,o={}){Object.assign(this,{k,type,path,s:0,v:null,vT:50*KMH,holds:[],ph:0,on:true,acc:2.5,ind:0,t:0,night:false},o);[this.len,this.wid]=SIZE[type]||SIZE.ped;
  this.walk=['ped','child','deer','bike','officer'].includes(type);if(this.v==null)this.v=this.on===true?this.vT:0;
  this.mesh=o.mesh||(type=='bike'?bike(o.color):type=='deer'?deer():this.walk?person(o.kind||type,o.color):vehicle(type,o.color??0x9aa5ad));this.place()}
 place(){const p=this.lat?this.path.side(this.s,typeof this.lat=='function'?this.lat(this.s):this.lat):this.path.at(this.s);this.x=p.x;this.z=p.z;this.h=p.h;
  if(this.len>8){const a=this.path.at(this.s+this.len*.35),b=this.path.at(this.s-this.len*.35);this.h=Math.atan2(a.x-b.x,-(a.z-b.z))}
  this.mesh.position.set(this.x,0,this.z);this.mesh.rotation.y=-this.h;this.mesh.visible=!this.gone}
 update(dt,G){if(this.gone)return;this.t+=dt;
  if(this.on!==true){if(this.on(G))this.on=true;else{if(this.sync)this.follow(dt,G);this.lamps(false,G);return}}
  if(this.vf)this.vT=this.vf(G,this);
  let vm=this.vT,stop=1e9;const c=this.walk?0:Math.max(this.path.curv(this.s+3),this.path.curv(this.s+8),this.path.curv(this.s));if(c>.004)vm=Math.min(vm,Math.sqrt(2.6/c));
  for(const h of this.holds)if(!h.done){if(h.until(G,this)){h.done=true;continue}const d=h.s-this.s-this.len/2;if(d>-1.5)stop=Math.min(stop,d)}
  if(this.lead&&!this.lead.gone)stop=Math.min(stop,this.lead.s-this.s-(this.len+this.lead.len)/2-2.5-this.v*.6+this.lead.v**2/7);
  this.blocked=false;if(!this.walk&&!this.blind&&!G.ghost){const L=this.len/2,same=Math.abs(angd(G.h,this.h))<.45,rg=same?2+this.v*.45+Math.max(0,this.v-G.v)**2/9:2+this.v*1.1+this.v*this.v/11;for(let d=L;d<L+rg;d+=1){const p=this.path.at(this.s+d),q=this.lat?this.path.side(this.s+d,typeof this.lat=='function'?this.lat(this.s+d):this.lat):p;if(inBox(G,q.x,q.z,this.wid/2-.15)){stop=Math.min(stop,d-L-1.5+(same?G.v*G.v/7:0));if(this.prio&&d>L+.5&&(this.strict||Math.abs(angd(G.h,q.h))>.45)&&(G.v>.8||this.strict)&&this.v>1.5)G.fail(this.prio);this.blocked=true;break}}}
  if(stop<1e8)vm=Math.min(vm,Math.sqrt(2*3.2*Math.max(0,stop-.3)));
  const a=clamp((vm-this.v)/dt,-7.5,this.acc);this.v=Math.max(0,this.v+a*dt);if(this.v<.05&&vm<.3)this.v=0;this.s+=this.v*dt;this.ph+=this.v*dt*(this.type=='deer'?2.4:4.2);
  if(this.s>this.path.len-(this.keep?0:1)){if(this.keep){this.s=this.path.len;this.v=0}else this.gone=true}
  this.place();if(this.walk)gait(this.mesh,this.ph,this.v);this.lamps(a<-.8||this.v<.1,G)}
 lamps(b,G){if(!this.walk&&this.mesh.userData.lamps)lampState(this.mesh,{ind:typeof this.ind=='function'?this.ind(G,this):this.ind,brake:b,t:this.t,night:G.dark>.3,blue:this.blue})}
 follow(dt,G){ // keeps pace with the player so that both meet at the chosen point
  const y=this.sync,d=Math.max(0,y.J-G.s),t=y.at-d*(y.ratio??1)-(y.off??0),o=this.s;if(this.t<=dt*1.5||t>this.s){this.s=Math.max(this.t<=dt*1.5?-20:this.s,Math.min(t,this.t<=dt*1.5?t:this.s+this.vT*1.5*dt));this.v=this.t<=dt*1.5?this.vT:(this.s-o)/dt}else this.v=0;
  this.ph+=this.v*dt*4.2;this.place();if(this.walk)gait(this.mesh,this.ph,this.v);if(d<(y.rel??20)||(G.v<1&&d<(y.rel??20)+18))this.on=true}
}
