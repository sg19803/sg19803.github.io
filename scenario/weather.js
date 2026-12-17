(function(root){'use strict';
const T=THREE,AB=T.AdditiveBlending,geo=n=>new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(n),3)),KINDS=['sun','cloud','rain','storm','snow','fog','wind'],LUM={day:1,dusk:.75,night:.16},GL={day:1,dusk:.78,night:.4};
const {sin,cos,floor:flo,min:mn,hypot:hyp}=Math,mod=(a,b)=>a-flo(a/b)*b,hs=n=>{const x=sin(n*127.1+311.7)*43758.5;return x-flo(x)},rng=s=>()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
function tex(f,n){n=n||64;const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');f(x,n);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const grad=(x,n,st)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);st.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,n,n)};
const soft=a=>tex((x,n)=>grad(x,n,[[0,'rgba(255,255,255,1)'],[a,'rgba(255,255,255,.7)'],[1,'rgba(255,255,255,0)']]));
const WT={sun:[0x5aa8ee,.55,1.05,1.35,0],cloud:[0x9aa3ab,.75,1.08,.35,0],rain:[0x77858f,.8,.95,.3,90],storm:[0x3e4750,.9,.75,.15,60],snow:[0xe2e8ef,.7,1.12,.5,80],fog:[0xc9d0d4,.95,1.05,.55,0],wind:[0x9fb0bb,.3,1,.85,0]};
function Weather(sc){
let G,P={},kind=null,O={},ws=[],amb,cnt={},dirV=new T.Vector3();
const C=new T.Color(),V=new T.Object3D(),V3=new T.Vector3(),SNOW=soft(.5);
const reg=(k,o)=>{o.frustumCulled=false;o.visible=false;o.renderOrder=3;G.add(o);P[k]=o;return o};
const seed=(o,n,s)=>{const r=rng(s),a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=r();o.sd=a;return o};
const lines=(k,n,s)=>seed(reg(k,new T.LineSegments(geo(n*6),new T.LineBasicMaterial({transparent:true,depthWrite:false}))),n,s);
const pts=(k,n,size,map,s,vc)=>{const g=geo(n*3);
if(vc){const c=new Float32Array(n*3);for(let i=0;i<n;i++){C.set([0x6a8a3a,0x9a6a2a,0xb8862e,0x7a5a30][i%4]);c.set([C.r,C.g,C.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3))}
return seed(reg(k,new T.Points(g,new T.PointsMaterial({size,map,vertexColors:!!vc,transparent:true,depthWrite:false}))),n,s)};
const mb=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2},o));
const inst=(k,g,m,n)=>reg(k,new T.InstancedMesh(g,m,n));
const put=(im,i,x,y,z,sx,sz,ry)=>{V.position.set(x,y,z);V.scale.set(sx,1,sz);V.rotation.y=ry||0;V.updateMatrix();im.setMatrixAt(i,V.matrix)};
const flat=g=>g.rotateX(-Math.PI/2);
function build(k){
if(!G){G=new T.Group();G.name='weather';sc.add(G)}
if((k=='rain'||k=='storm')&&!P.rain){lines('rain',1500,1);
const pd=inst('pud',flat(new T.CircleGeometry(1,28)),new T.MeshPhongMaterial({color:0x2a3541,specular:0xaabbcc,shininess:150,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),12),r=rng(7);
for(let i=0;i<12;i++){const a=r()*6.28,d=1.2+r()*5.5;put(pd,i,cos(a)*d,.013,sin(a)*d,.5+r()*1.1,.4+r()*.7,r()*3)}
reg('wet',new T.Mesh(flat(new T.CircleGeometry(30,24)),mb(0x0a1018,{opacity:.22}))).position.y=.008;
seed(inst('rip',flat(new T.RingGeometry(.8,1,28)),mb(0xffffff,{blending:AB}),64),64,3)}
if(k=='storm'&&!P.fl){amb=new T.AmbientLight(0xbcd0ff,0);G.add(amb);
reg('fl',new T.Mesh(new T.SphereGeometry(190,12,8),new T.MeshBasicMaterial({color:0xcfdcff,side:T.BackSide,transparent:true,opacity:0,blending:AB,depthWrite:false,fog:false})))}
if(k=='snow'&&!P.s1){pts('s1',500,.12,SNOW,11);pts('s2',400,.2,SNOW,12);pts('s3',250,.3,SNOW,13);
const sp=inst('snp',flat(new T.CircleGeometry(1,20)),mb(0xffffff,{map:soft(.6),opacity:.8}),40),r=rng(9);
for(let i=0;i<40;i++){const a=r()*6.28,d=i?r()*8:0,s=1.2+r()*2;put(sp,i,cos(a)*d,.012+i*1e-4,sin(a)*d,s,s)}}
if(k=='wind'&&!P.dust){lines('dust',350,21);pts('leaf',70,.22,tex((x,n)=>{x.fillStyle='#fff';x.beginPath();x.ellipse(n/2,n/2,n*.4,n*.2,.6,0,7);x.fill()}),22,1)}
if(k=='fog'&&!P.mist)pts('mist',40,7,soft(.3),31);
if(k=='sun'&&!P.sun){const q=(d,op)=>new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshBasicMaterial({map:tex((x,n)=>grad(x,n,d),128),transparent:true,opacity:op,blending:AB,depthWrite:false,depthTest:op>.9,fog:false}));
reg('sun',q([[0,'#fff'],[.17,'#fff'],[.2,'rgba(255,250,220,0)']],1));reg('halo',q([[0,'rgba(255,240,200,.7)'],[.2,'rgba(255,240,200,.35)'],[1,'rgba(255,240,200,0)']],.5))}
if(O.indoor&&!P.glow){inst('glow',new T.PlaneGeometry(1,1),mb(0xfff0c0,{map:soft(.7),blending:AB}),8);inst('fp',flat(new T.PlaneGeometry(1,1)),mb(0xfff0c0,{map:soft(.75),blending:AB,opacity:.5}),8)}
}
function tone(c,hex,k,l){if(c&&c.isColor)c.lerp(C.set(hex).multiplyScalar(l),k)}
function lights(k,o){const w=WT[k],l=LUM[o.time]||1,f=o.indoor?.25:o.photo?.4:1,h=o.hemi,s=o.sun,du=k=='sun'&&o.time=='dusk';
if(h){h.intensity*=1+(w[2]-1)*f;h.color.lerp(C.set(w[0]),.2*f)}
if(s){s.intensity*=du?1+.15*f:1+(w[3]-1)*f;if(k=='sun')s.color.lerp(C.set(du?0xff9a50:0xfff0cf),.5*f);else if(w[3]<1)s.color.lerp(C.set(0xb8c4d0),.5*f);s.shadow&&(s.shadow.radius=1)}
if(o.indoor||o.photo)return;
tone(sc.background,w[0],w[1]*(du?.2:1),l);if(sc.fog){tone(sc.fog.color,w[0],w[1]*(du?.2:1),l);if(w[4])sc.fog.far=mn(sc.fog.far,w[4])}
if(k=='fog'){if(!sc.fog)sc.fog=new T.Fog(0,3,26);sc.fog.near=2.5;sc.fog.far=26;if(sc.background&&sc.background.isColor)sc.fog.color.copy(sc.background);else sc.fog.color.set(w[0]).multiplyScalar(l)}}
function rainL(o,t,cp,vx,vy,vz,L,H,n,S){const a=o.sd,p=o.geometry.attributes.position.array,cx=cp.x*.6,cz=cp.z*.6,sp=hyp(vx,vy,vz),dx=vx/sp*L,dy=vy/sp*L,dz=vz/sp*L,m=ws.length;
for(let i=0;i<n;i++){const A=a[i*3],B=a[i*3+1],Q=a[i*3+2];let x,y,z,e=0;
if(O.indoor){const W=ws[i%m];x=W.x+(A-.5)*W.w;z=W.z+.03;y=W.y+W.h/2-mod(B*W.h+t*(1.2+Q),W.h);e=.16}
else{x=cx+mod(A*S+vx*t-cx,S)-S/2;z=cz+mod(Q*S+vz*t-cz,S)-S/2;y=mod(B*H+vy*t,H);if((x-cp.x)**2+(y-cp.y)**2+(z-cp.z)**2<.36)y=-50}
const j=i*6;p[j]=x;p[j+1]=y;p[j+2]=z;p[j+3]=e?x+e*.1:x-dx;p[j+4]=e?y+e:y-dy;p[j+5]=e?z:z-dz}
o.geometry.attributes.position.needsUpdate=true}
function drift(o,t,cp,vx,vz,fl,sw,H,y0,ex,n,S){const a=o.sd,p=o.geometry.attributes.position.array,cx=cp.x*.6,cz=cp.z*.6,m=ws.length;
for(let i=0;i<n;i++){const A=a[i*3],B=a[i*3+1],Q=a[i*3+2],s=sin(t*.7+B*40)*sw,c=cos(t*.6+A*40)*sw;let x,y,z;
if(O.indoor){const W=ws[i%m];x=W.x+(A-.5)*W.w+s*.04;z=W.z+.04+Q*.02;y=W.y+W.h/2-mod(B*W.h+t*(.2+Q*.25),W.h)}
else{x=cx+mod(A*S+vx*t+s-cx,S)-S/2;z=cz+mod(Q*S+vz*t+c-cz,S)-S/2;y=y0+mod(B*H-fl*(.7+Q*.6)*t,H)+(fl?0:sin(t*2+A*50)*.25);if((x-cp.x)**2+(y-cp.y)**2+(z-cp.z)**2<ex*ex)y=-50}
p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z}
o.geometry.attributes.position.needsUpdate=true}
function hideAll(){for(const k in P)P[k].visible=false;if(amb)amb.intensity=0}
function show(ks,n){ks.split(' ').forEach(k=>{if(P[k]){P[k].visible=true;if(n&&P[k].sd){P[k].geometry.setDrawRange(0,n*(P[k].isLineSegments?2:1))}}})}
function apply(k,o){o=o||{};hideAll();if(!k||KINDS.indexOf(k)<0||(k=='sun'&&o.time=='night')){if(G)G.visible=false;kind=null;return}
kind=k;O=o;ws=o.indoor?(o.windows||[]).slice(0,8):[];build(k);G.visible=true;lights(k,o);
const gl=GL[o.time]||1,ind=o.indoor,m=(c,g)=>C.set(c).multiplyScalar(g);
if(ind){const q=mn(ws.length,3);if(!q)return;
if(k=='rain'||k=='storm'){P.rain.material.color.set(0x4a6078);P.rain.material.opacity=.7;show('rain',220*q)}
if(k=='snow'){['s1','s2','s3'].forEach((n,i)=>{P[n].material.color.copy(m(0xffffff,gl));show(n,[60,50,25][i]*q)})}
if(k=='sun'||k=='storm'){const g=P.glow,c=k=='sun'?(o.time=='dusk'?0xff9a50:0xfff0c0):0xcfdcff;g.material.color.set(c);g.material.opacity=k=='sun'?.3:0;g.count=P.fp.count=ws.length;P.fp.material.color.set(c);
ws.forEach((W,i)=>{put(g,i,W.x,W.y,W.z+.05,W.w*1.15,1);V.scale.set(W.w*1.15,W.h*1.15,1);V.updateMatrix();g.setMatrixAt(i,V.matrix);put(P.fp,i,W.x+W.y*.3,.012,W.z+.5+W.y*.9,W.w*1.05,W.h*1.1)});
g.instanceMatrix.needsUpdate=P.fp.instanceMatrix.needsUpdate=true;show('glow');if(k=='sun')show('fp')}
return}
if(k=='sun'&&!o.photo){const d=o.time=='dusk';dirV.set(d?-.6:-.33,d?.05:.27,-.85).normalize();P.sun.scale.setScalar(d?1.5:1);P.halo.scale.setScalar(d?3.5:2.2);P.sun.material.color.set(d?0xff9a50:0xfff6d8);P.halo.material.color.set(d?0xff8a40:0xffe8b0);show('sun halo')}
if(k=='rain'||k=='storm'){const st=k=='storm',r=P.rain.material;r.color.set(st?0xc3d0de:0xaebfd0).multiplyScalar(.35+.65*gl);r.opacity=st?.6:.5;cnt.rain=st?1500:1100;show('rain',cnt.rain);show('pud wet rip');P.rip.material.color.copy(m(0xcfe0f0,gl));if(st)show('fl');
P.wet.material.opacity=o.time=='night'?.1:.22}
if(k=='snow'){['s1','s2','s3'].forEach(n=>P[n].material.color.copy(m(0xffffff,gl)));P.snp.material.color.copy(m(0xe6eeff,gl));show('s1 s2 s3 snp')}
if(k=='wind'){P.dust.material.color.copy(m(0xd8cfae,gl));P.dust.material.opacity=.45;show('dust leaf');P.leaf.material.color.copy(m(0xffffff,.4+.6*gl))}
if(k=='fog'){P.mist.material.color.copy(m(0xdfe4e6,gl));P.mist.material.opacity=.13;show('mist')}}
function tick(t,cp){if(!kind||!G)return;cp=cp||V3.set(0,1.5,5);const k=kind,ind=O.indoor,S=22;
if(k=='storm'){const c=flo(t/3.5),d=t-(3.5*c+hs(c)*.5),pu=x=>x>=0&&x<.12?(1-x/.12)**2:0,fl=Math.max(pu(d),.8*pu(d-.22));
if(amb)amb.intensity=fl*(ind?.6:2.4);
if(ind){if(P.glow)P.glow.material.opacity=fl*.9}
else{P.fl.material.opacity=fl*.5;P.fl.position.copy(cp)}}
if(k=='sun'&&P.sun.visible)['sun','halo'].forEach((n,i)=>{P[n].position.copy(cp).addScaledVector(dirV,170-i);P[n].lookAt(cp)})
if(ind&&!ws.length)return;
if(k=='rain')rainL(P.rain,t,cp,1.8,-9,.6,.45,9,ind?220*mn(ws.length,3):cnt.rain,S);
if(k=='storm')rainL(P.rain,t,cp,4.5,-13,1.5,.7,9,ind?220*mn(ws.length,3):cnt.rain,S);
if(k=='snow'){const q=ind?mn(ws.length,3):1;drift(P.s1,t,cp,.3,.1,1,.5,9,0,.6,ind?60*q:500,18);drift(P.s2,t,cp,.3,.1,1,.5,9,0,1.2,ind?50*q:400,18);drift(P.s3,t,cp,.3,.1,1,.6,9,0,2,ind?25*q:250,18)}
if(ind)return;
if(k=='wind'){rainL(P.dust,t,cp,7,-.1,1.5,.9,4,350,S);drift(P.leaf,t,cp,5,1.5,0,.8,3.5,.2,1,70,S)}
if(k=='fog')drift(P.mist,t,cp,.4,.1,0,1,2,.5,2,40,S);
if(k=='rain'||k=='storm'){const r=P.rip,a=r.sd,st=k=='storm';for(let i=0;i<64;i++){const g=mod(t*(st?1.3:.9)+a[i*3+2],1),e=(1-g)**1.5*.85;put(r,i,(a[i*3]-.5)*14,.02,(a[i*3+1]-.5)*14,.05+g*.6,.05+g*.6);r.setColorAt(i,C.setRGB(e,e,e))}
r.instanceMatrix.needsUpdate=r.instanceColor.needsUpdate=true}}
return{apply,tick,hide(){hideAll();if(G)G.visible=false;kind=null}}}
Weather.KINDS=KINDS;root.Weather=Weather})(window);
