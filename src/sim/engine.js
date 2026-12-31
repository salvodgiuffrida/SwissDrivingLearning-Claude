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
// plain colours that stand for a certain surface
const AUTO={0x9aa1a6:'metal',0xb4bbc0:'metal',0x7c848a:'metal',0x40474c:'metal',0xd8d6cf:'stone',0xb9b6ae:'stone',0xa9a498:'stone',0x6da24c:'grass'},auto=c=>Array.isArray(c)?c:AUTO[c]?tint(AUTO[c]=='grass'?0x71873f:c,AUTO[c]):col(c);
class Batch{constructor(){this.v=[];this.c=[];this.n=[];this.u=[];this.l=[]}
 // k: colour with its surface in k.l. t: picture position in metres for each corner; without it the place in the scene decides
 tri(a,b,c,k,n,t){if(n&&n[1]==1&&(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0){[b,c]=[c,b];if(t)t=[t[0],t[2],t[1]]}const y=n&&k.y||0;this.v.push(a[0],a[1]+y,a[2],b[0],b[1]+y,b[2],c[0],c[1]+y,c[2]);if(!n){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=c[0]-a[0],y2=c[1]-a[1],z2=c[2]-a[2];n=[y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2];const l=Math.hypot(...n)||1;n=n.map(q=>q/l)}const A=n.map(Math.abs),X=A[1]>=A[0]&&A[1]>=A[2]?[0,2]:A[0]>A[2]?[2,1]:[0,1];[a,b,c].forEach((p,i)=>{this.n.push(...n);this.c.push(k[0],k[1],k[2]);this.l.push(k.l||0);if(t)this.u.push(...t[i]);else this.u.push(p[X[0]],p[X[1]])})}
 quad(a,b,c,d,k,n,t){this.tri(a,b,c,k,n,t&&[t[0],t[1],t[2]]);this.tri(a,c,d,k,n,t&&[t[0],t[2],t[3]])}
 smooth(P,N,k){{const a=P[0],b=P[1],c=P[2],d=P[3],u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],n=N[0],m=N[2];if((u[1]*v[2]-u[2]*v[1])*(n[0]+m[0])+(u[2]*v[0]-u[0]*v[2])*(n[1]+m[1])+(u[0]*v[1]-u[1]*v[0])*(n[2]+m[2])<0){P=[a,d,c,b];N=[n,N[3],m,N[1]]}}const A=N[0].map(Math.abs),X=A[1]>A[0]&&A[1]>A[2]?[0,2]:A[0]>A[2]?[2,1]:[0,1];for(const [i,j,l] of [[0,1,2],[0,2,3]])for(const q of [i,j,l]){this.v.push(...P[q]);this.n.push(...N[q]);this.c.push(k[0],k[1],k[2]);this.l.push(k.l||0);this.u.push(P[q][X[0]],P[q][X[1]])}}
 flat(pts,k){for(let i=1;i<pts.length-1;i++)this.tri([pts[0][0],0,pts[0][1]],[pts[i][0],0,pts[i][1]],[pts[i+1][0],0,pts[i+1][1]],k,[0,1,0])}
 strip(path,l0,l1,s0,s1,k,step=2){let a=null;for(let s=s0;;s=Math.min(s+step,s1)){const p=path.side(s,l0),q=path.side(s,l1);if(a)this.quad([a[0].x,0,a[0].z],[a[1].x,0,a[1].z],[q.x,0,q.z],[p.x,0,p.z],k,[0,1,0]);a=[p,q];if(s>=s1)break}}
 box(x,y,z,w,h,d,c,ry=0){const k=auto(c),C=Math.cos(ry),S=Math.sin(ry),P=(a,b,e)=>[x+a*C+e*S,y+b,z-a*S+e*C],W=w/2,D=d/2;
  const A=P(-W,0,D),B=P(W,0,D),E=P(W,h,D),F=P(-W,h,D),G=P(-W,0,-D),H=P(W,0,-D),I=P(W,h,-D),J=P(-W,h,-D),r=(p,q)=>[[0,0],[p,0],[p,q],[0,q]],f=r(w,h),e=r(d,h),t=r(w,d);
  this.quad(A,B,E,F,k,null,f);this.quad(H,G,J,I,k,null,f);this.quad(G,A,F,J,k,null,e);this.quad(B,H,I,E,k,null,e);this.quad(F,E,I,J,k,null,t);this.quad(G,H,B,A,k,null,t)}
 cone(x,y,z,r,h,c,n=6,r2=0){const k=auto(c),N=q=>[Math.cos(q),(r-r2)/h,Math.sin(q)];if(r<.3)n=Math.max(n,10);for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,p=(q,R,Y)=>[x+Math.cos(q)*R,Y,z+Math.sin(q)*R];this.smooth([p(b,r,y),p(a,r,y),p(a,r2,y+h),p(b,r2,y+h)],[N(b),N(a),N(a),N(b)],k);if(r2)this.tri(p(b,r2,y+h),p(a,r2,y+h),[x,y+h,z],k)}}
 mesh(mat,o=0){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.v,3);f('normal',this.n,3);f('color',this.c,3);f('uvm',this.u,2);f('lay',this.l,1);const m=new THREE.Mesh(g,mat);m.renderOrder=o;return m}}
function tube(b,p,q,r,k,n=8){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d),u=d.map(v=>v/l),a=Math.abs(u[1])>.9?[1,0,0]:[0,1,0],x=[u[1]*a[2]-u[2]*a[1],u[2]*a[0]-u[0]*a[2],u[0]*a[1]-u[1]*a[0]],m=Math.hypot(...x),X=x.map(v=>v/m),Y=[u[1]*X[2]-u[2]*X[1],u[2]*X[0]-u[0]*X[2],u[0]*X[1]-u[1]*X[0]];for(let i=0;i<n;i++){const N=[i,i+1].map(j=>{const t=j/n*2*PI;return X.map((v,q)=>v*Math.cos(t)+Y[q]*Math.sin(t))}),P=(o,e)=>o.map((v,q)=>v+N[e][q]*r);b.smooth([P(p,0),P(p,1),P(q,1),P(q,0)],[N[0],N[1],N[1],N[0]],k)}}
let MAT;
const mats=()=>MAT||=(()=>{const L=o=>surface(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,...o}));return {
 flat:L({depthWrite:false}),solid:L({}),glow:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})}})();

// ---- textures
const TEX={},pending=[];
function svgTex(code){return TEX[code]||=(()=>{let svg=ART[(SIGNS.find(r=>r[0]==code)||[])[1]||code];if(!svg)throw Error('sign '+code);
 const [,w,h]=svg.match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/),r=w/h,H=512,W=Math.round(H*r);svg=svg.replace('<svg',`<svg width="${W}" height="${H}"`);
 const c=document.createElement('canvas');c.width=W;c.height=H;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.userData={r};
 const im=new Image();pending.push(new Promise(ok=>{im.onload=()=>{c.getContext('2d').drawImage(im,0,0,W,H);t.needsUpdate=true;ok()};im.onerror=()=>{console.warn('sign image',code);ok()}}));im.src='data:image/svg+xml,'+encodeURIComponent(svg);return t})()}
function drawTex(key,w,h,f){return TEX[key]||=(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.userData={r:w/h};return t})()}
const SMAT={},signMat=(key,t)=>SMAT[key]||=[new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.3,roughness:.55,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12}),new THREE.MeshStandardMaterial({color:0x7c848a,roughness:.5,metalness:.4,alphaMap:null,map:t,transparent:true,alphaTest:.3,side:THREE.BackSide})];
function signMesh(t,key,h){const g=new THREE.Group(),r=t.userData.r,p=new THREE.PlaneGeometry(h*r,h),[a,b]=signMat(key,t);const back=b;if(!back.userData.d){back.userData.d=1;back.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor.a*=texture2D(map,vMapUv).a;\n#endif')}}
 g.add(new THREE.Mesh(p,a),new THREE.Mesh(p,back));return g}

const GEO={};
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
  let y=0;if(this.walk&&this.type!='bike'&&this.k.walk){y=.05;for(const [p,h] of this.k.roads){const q=p.proj(this.x,this.z);if(Math.abs(q.lat)<h&&q.s>-1&&q.s<p.len+1){y=0;break}}}this.mesh.position.set(this.x,y,this.z);const wl=this.mesh.userData.wheels;if(wl)for(const w of wl)w.rotation.x=-this.s/.35;this.mesh.rotation.y=-this.h;this.mesh.visible=!this.gone}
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
