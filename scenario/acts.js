/* Acts: pose/props/face for People.person figures. window.Acts={ACTS,MOODS,PROPS,pose,face,clear} */
(function(R){'use strict';
const T=THREE,PI=Math.PI,W=2*PI,S=Math.sin,C=Math.cos,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),ss=x=>{x=cl(x,0,1);return x*x*(3-2*x)},mx=(a,b,t)=>a+(b-a)*t,fr=x=>x-Math.floor(x),
 bl=(a,b,w)=>Array.isArray(a)?a.map((v,i)=>bl(v,b[i],w)):typeof a=='object'?Object.fromEntries(Object.keys(a).map(k=>[k,bl(a[k],b[k],w)])):typeof a=='number'?a+(b-a)*w:a,ACT={};
/* hand/arm fits [armX,armY,armZ,foreX,foreY,foreZ] (reference side, mirrored by k) */
const Q={ear:[-1.93,0,0.42,-2.55,0,-0.31],mouth:[-1.24,0,-.17,-2.11,0,-.52],tab:[-.7,0,.1,-.75,0,-.1],chin:[-1.17,0,-.11,-2.38,0,-.6],eyes:[-2.14,0,.35,-1.92,0,-.89],face:[-1.51,0,-.3,-1.95,0,-.46],hug:[-1.1,0,.55,-1,0,-.9],pray:[-.9,0,-.2,-2,0,-.3],belly:[-.4,0,.3,-1.6,0,-.7],hip:[0,0,.45,-1.5,0,.5],clasp:[-.5,0,-.05,-1.5,0,-.4],box:[-.6,0,.2,-1,0,-.5]};
function mk(g,tt,o){const P={a:[[0,0,.09],[0,0,.09]],f:[[-.12,0,0],[-.12,0,0]],l:[[0,0,0],[0,0,0]],s:[[0,0,0],[0,0,0]],b:[0,0,0],h:[0,0,0],p:[0,.93,0],lift:0,cl:1,gr:1,ly:.5},c={P,g,o,t:tt,w:W*tt,G:o.big?1.35:1,pr:[]},v=(k,s)=>(x,y,z)=>{P[k][s]=[x,y||0,z||0]};
 c.A=(s,x,y,z)=>v('a',s)(x,y,z);c.F=(s,x,y,z)=>v('f',s)(x,y,z);c.L=(s,x,y,z)=>v('l',s)(x,y,z);c.S=(s,x,y,z)=>v('s',s)(x,y,z);
 c.Q=(s,q,d)=>{d=d||[0,0,0,0,0,0];c.A(s,q[0]+d[0],q[1]+d[1],q[2]+d[2]);c.F(s,q[3]+d[3],q[4]+d[4],q[5]+d[5])};
 c.B=(x,y,z)=>P.b=[x||0,y||0,z||0];c.H=(x,y,z)=>P.h=[x||0,y||0,z||0];c.use=n=>c.pr.push(n);c.seat=()=>{P.p[1]=.52;P.gr=0;c.use('stool');for(let s=0;s<2;s++){c.L(s,-1.5,0,.07);c.S(s,1.5)}};return c}
const BB=new T.Matrix4(),VV=new T.Vector3();
function ground(g){const J=g.J,sh=g._sh||(g._sh=J.shin.map(s=>{const m=s.children[s.children.length-1];m.geometry.computeBoundingBox();return m}));let m=1e9;J.body.updateMatrix();
 for(let s=0;s<2;s++){J.leg[s].updateMatrix();J.shin[s].updateMatrix();sh[s].updateMatrix();BB.copy(J.body.matrix).multiply(J.leg[s].matrix).multiply(J.shin[s].matrix).multiply(sh[s].matrix);const b=sh[s].geometry.boundingBox;for(let i=0;i<8;i++){VV.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(BB);m=Math.min(m,VV.y)}}
 J.body.position.y-=m}
function fin(g,c){const J=g.J,P=c.P;J.body.position.set(P.p[0],P.p[1],P.p[2]);J.body.rotation.set(P.b[0],P.b[1],P.b[2]);J.body.scale.set(1,1,1);J.head.rotation.set(P.h[0],P.h[1],P.h[2]);
 for(let s=0;s<2;s++){const k=s?1:-1,a=P.a[s],f=P.f[s],l=P.l[s],h=P.s[s];J.arm[s].rotation.set(a[0],k*a[1],k*a[2]);J.fore[s].rotation.set(f[0],k*f[1],k*f[2]);J.leg[s].rotation.set(l[0]-P.cl*P.b[0],k*l[1]-P.cl*P.ly*P.b[1],k*l[2]-P.cl*P.b[2]);J.shin[s].rotation.set(h[0],k*h[1],k*h[2])}
 if(P.gr)ground(g);J.body.position.y+=P.lift}
/* ---- props ---- */
const mt=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c},o)),bx=(w,h,d,m)=>new T.Mesh(new T.BoxGeometry(w,h,d),m),cy=(a,b,h,m,n)=>new T.Mesh(new T.CylinderGeometry(a,b,h,n||12),m),sp=(r,m)=>new T.Mesh(new T.SphereGeometry(r,12,8),m),
 ad=(p,o,x,y,z)=>{o.position.set(x||0,y||0,z||0);p.add(o);return o},wood=()=>mt(0x9a7048),dk=()=>mt(0x2a2c32),wh=()=>mt(0xf2f1ec);
const PD={stool:[()=>{const g=new T.Group();ad(g,cy(.2,.2,.04,wood(),20),0,.41,-.02);for(const x of[-1,1])for(const z of[-1,1])ad(g,cy(.016,.016,.4,wood(),6),x*.12,.2,z*.12-.02);return g},g=>g],
 table:[()=>{const g=new T.Group();ad(g,bx(.9,.04,.55,wood()),0,.7,.62);for(const x of[-1,1])for(const z of[-1,1])ad(g,bx(.04,.7,.04,wood()),x*.4,.35,.62+z*.23);return g},g=>g],
 plate:[()=>{const g=new T.Group();ad(g,cy(.11,.09,.014,wh(),20),.02,.727,.55);ad(g,sp(.05,mt(0xb4713a)),.02,.74,.55).scale.y=.5;ad(g,sp(.03,mt(0x6f9a3f)),.07,.74,.58).scale.y=.5;return g},g=>g],
 paper:[()=>{const g=bx(.21,.004,.3,wh());g.position.set(-.1,.722,.52);g.rotation.y=.12;return g},g=>g],
 laptop:[()=>{const g=new T.Group();ad(g,bx(.34,.014,.24,mt(0x8c9096)),0,.727,.55);const s=ad(g,bx(.34,.22,.01,dk()),0,.84,.67);s.rotation.x=-.25;return g},g=>g],
 phone:[()=>{const g=new T.Group();ad(g,bx(.07,.14,.01,dk()),.045,-.27,0);return g},g=>g.J.fore[0]],
 mic:[()=>{const g=new T.Group();ad(g,cy(.014,.017,.14,dk()),0,-.3,0);ad(g,sp(.03,mt(0x8c9096)),0,-.4,0);return g},g=>g.J.fore[0]],
 cup:[()=>{const g=new T.Group(),c=ad(g,cy(.04,.032,.085,wh(),16),0,-.27,0);c.rotation.x=PI/2;const h=ad(g,new T.Mesh(new T.TorusGeometry(.022,.005,6,12),wh()),.05,-.27,0);return g},g=>g.J.fore[0]],
 fork:[()=>{const g=new T.Group(),m=mt(0xc8ccd2);ad(g,cy(.006,.006,.17,m,6),0,-.33,-.03).rotation.x=.9;for(let i=-1;i<2;i++)ad(g,bx(.004,.045,.003,m),i*.009,-.4,-.07).rotation.x=.9;return g},g=>g.J.fore[0]],
 pen:[()=>{const g=cy(.005,.004,.14,mt(0x2b5fb3),6);g.position.set(0,-.3,-.03);g.rotation.x=.8;return g},g=>g.J.fore[0]],
 spoon:[()=>{const g=new T.Group();ad(g,cy(.006,.006,.26,wood(),6),0,-.38,-.05).rotation.x=.7;ad(g,sp(.025,wood()),0,-.5,-.14).scale.y=.5;return g},g=>g.J.fore[0]],
 pan:[()=>{const g=new T.Group();ad(g,cy(.14,.12,.045,dk(),20),0,-.62,0).rotation.x=PI/2;ad(g,bx(.035,.26,.014,dk()),0,-.4,0);return g},g=>g.J.fore[1]],
 db0:[()=>{const g=new T.Group(),m=dk();ad(g,cy(.012,.012,.17,m,6),0,-.27,0).rotation.z=PI/2;for(const s of[-1,1])ad(g,cy(.05,.05,.03,m,12),s*.075,-.27,0).rotation.z=PI/2;return g},g=>g.J.fore[0]],
 box:[()=>{const g=new T.Group();ad(g,bx(.34,.24,.28,mt(0xb98a52)),0,.06,.33);ad(g,bx(.05,.245,.285,mt(0xd8c8a0)),0,.06,.33);return g},g=>g.J.body]};
PD.db1=[PD.db0[0],g=>g.J.fore[1]];
function prop(g,n){const P=g._p||(g._p={});if(!P[n]){const o=PD[n][0]();o.traverse(m=>{if(m.isMesh)m.castShadow=true});PD[n][1](g).add(o);P[n]=o}return P[n]}
function clear(g){for(const k in g._p||{})g._p[k].visible=false}
/* ---- acts ---- */
const idle=c=>{const w=c.w,br=S(w*.28),P=c.P;c.B(.01*br,.05*S(w*.11),.02*S(w*.09));P.p[0]=.015*S(w*.09);c.H(.02*br,.2*S(w*.12+1),.03*S(w*.1));for(let s=0;s<2;s++){c.A(s,.04*S(w*.28+s),0,.1+.02*br);c.F(s,-.14-.04*br);c.L(s,0,0,.03)}};
ACT.stand=c=>{idle(c);c.free=1};
ACT.sit=c=>{const w=c.w;idle(c);c.seat();c.free=1;c.B(.03+.01*S(w*.28),.04*S(w*.1),0);for(let s=0;s<2;s++)c.Q(s,[-.25,0,.12,-.65,0,-.1])};
ACT.floor=c=>{const w=c.w,P=c.P;idle(c);P.p[1]=.115;P.gr=0;c.free=1;c.B(.05+.015*S(w*.25),.04*S(w*.1));for(let s=0;s<2;s++){c.L(s,-2.5,0,.13);c.S(s,2.2);c.Q(s,[-.5,0,.15,-1.4,0,-.2])}};
ACT.lie=c=>{const w=c.w,P=c.P;P.p[1]=.105+.004*S(w*.25);P.gr=0;P.cl=0;c.B(-PI/2+.012*S(w*.25));c.H(-.05,.35,.08);for(let s=0;s<2;s++){c.A(s,-.1,0,.22);c.F(s,-.2);c.L(s,0,0,.06)}c.F(1,-.55,0,-.2)};
ACT.walk=c=>{if(c.o.run)return ACT.run(c);const ph=c.w*1.05;c.B(.05,-.1*S(ph),0);c.H(0,.08*S(ph));for(let s=0;s<2;s++){const p=ph+s*PI,k=S(p);c.L(s,-k*.48,0,.02);c.S(s,Math.max(0,S(p+1.9))*.72);c.A(s,k*.4,0,.1);c.F(s,-.3-.15*Math.max(0,-k))}};
ACT.run=c=>{const ph=c.w*1.45;c.B(.17,-.18*S(ph),0);c.H(-.1,.1*S(ph));c.P.lift=.03*Math.max(0,S(2*ph+.4));for(let s=0;s<2;s++){const p=ph+s*PI,k=S(p);c.L(s,-k*.85,0,.03);c.S(s,.25+Math.max(0,S(p+1.6))*1.7);c.A(s,k*.95,0,.15);c.F(s,-1.5-.2*k)}};
ACT.wave=c=>{idle(c);const w=c.w;c.A(0,-.3,0,2.75);c.F(0,-.2,0,.55*S(w*2.2));c.H(0,.1,-.1)};
ACT.clap=c=>{idle(c);const w=c.w,e=ss(.5+.8*S(w*2));for(let s=0;s<2;s++)c.Q(s,[-1,0,mx(.3,-.18,e),-1.1,0,-.12]);c.P.p[1]+=.01*e;c.H(.05,0,0)};
ACT.hug=c=>{idle(c);const w=c.w,q=.04*S(w*.5);c.Q(1,Q.hug,[0,0,q,0,0,0]);c.Q(0,Q.hug,[.0,0,q,0,0,0]);c.P.p[0]=.02*S(w*.4);c.B(.12,0,0);c.H(-.05,.35,.1)};
ACT.shake=c=>{idle(c);const w=c.w;c.Q(0,[-1.1,0,-.2,-1.0+.12*S(w*2.5),0,-.1]);c.B(.05);c.H(.05+.08*Math.max(0,S(w*.7)),.0,0)};
ACT.kiss=c=>{idle(c);const w=c.w;c.B(.12+.01*S(w*.5),0,0);c.H(-.04,0,c.o.seed%2?.16:-.16);for(let s=0;s<2;s++)c.Q(s,[-.5,0,.25,-.7,0,-.4])};
ACT.fight=c=>{idle(c);const w=c.w,ph=fr(c.t/1.2),pu=(o)=>{const u=fr(ph-o)/.35;return u<1?S(PI*u)**2:0},p0=pu(0),p1=pu(.5),bo=S(w*2.5);
 c.B(.1,.7+.25*(p1-p0),0);c.H(.05,-.5);c.P.p[0]=-.03;c.L(0,-.35,0,.15);c.L(1,.3,0,.2);c.S(0,.15-.1*bo);c.S(1,.3);
 for(let s=0;s<2;s++){const p=s?p1:p0;c.A(s,mx(-1,-1.5,p),0,mx(.25,.0,p));c.F(s,mx(-2,-.1,p),0,0)}c.P.lift=0};
ACT.eat=c=>{const w=c.w,ph=fr(c.t/3.6),e=ss((ph-.35)/.15)*(1-ss((ph-.65)/.15));idle(c);c.seat();c.use('table');c.use('plate');c.use('fork');
 c.Q(0,Q.tab);c.Q(1,Q.tab);c.A(0,mx(-.7,-1,e),0,mx(.1,.2,e));c.F(0,mx(-.75,-2.3,e),0,mx(-.1,-.3,e));c.B(.05);c.H(.18-.15*e,.1*S(w*.1),0)};
ACT.drink=c=>{const w=c.w,ph=fr(c.t/5),e=ss((ph-.35)/.15)*(1-ss((ph-.65)/.15));idle(c);c.use('cup');c.free=0;c.Q(0,Q.tab);c.A(0,mx(-.5,-1.1,e),0,mx(.15,.2,e));c.F(0,mx(-1.6,-2.4,e),0,-.3);c.H(-.25*e,.1*S(w*.1),0)};
ACT.phone=c=>{idle(c);c.use('phone');c.Q(0,Q.ear,[.03*S(c.w*.3),0,0,0,0,0]);c.H(.02,0,.06)};
ACT.write=c=>{const w=c.w;idle(c);c.seat();c.use('table');c.use('paper');c.use('pen');c.Q(0,Q.tab,[0,.04*S(w*2.7),0,.03*S(w*5.3),0,0]);c.Q(1,Q.tab);c.B(.12);c.H(.3,.05*S(w*.2),0)};
ACT.type=c=>{const w=c.w;idle(c);c.seat();c.use('table');c.use('laptop');for(let s=0;s<2;s++)c.Q(s,Q.tab,[0,0,.05,.04*S(w*5+s*2.5),0,0]);c.B(.06);c.H(.12,0,0)};
ACT.sing=c=>{idle(c);const w=c.w,G=c.G;c.use('mic');c.Q(0,[-1.0,0,-.12,-2.25,0,-.55]);c.A(1,-.35,0,.5+.25*G*S(w*.4));c.F(1,-.8);c.P.p[0]=.04*G*S(w*.5);c.B(0,0,.05*G*S(w*.5));c.H(-.12*G,.1*S(w*.25),.05*S(w*.5))};
ACT.point=c=>{idle(c);c.A(0,-1.52-.06*Math.max(0,S(c.w*1.6)),0,.08);c.F(0,-.08);c.Q(1,Q.hip);c.H(0,-.05,0);c.B(0,-.12,0)};
ACT.think=c=>{idle(c);const w=c.w;c.Q(0,Q.chin);c.Q(1,[-.5,0,-.35,-1.8,0,-.3]);c.H(.15,.12*S(w*.1),.08);c.B(.04)};
ACT.cry=c=>{idle(c);const w=c.w;c.Q(0,Q.face);c.Q(1,Q.face);c.B(.1+.02*S(w*5.5));c.P.p[1]+=.007*S(w*5.5);c.H(.12,0,0)};
ACT.laugh=c=>{idle(c);const w=c.w,G=c.G;c.P.p[1]+=.012*G*S(w*6);c.B(-.12+.02*S(w*6),0,.04*S(w*2.2));c.H(-.3,.1*S(w*1.5),.05);c.Q(1,Q.belly);c.A(0,-.2,0,.45+.2*S(w*3),0);c.F(0,-.6)};
ACT.listen=c=>{idle(c);const w=c.w,n=Math.max(0,S(w*.42)),nod=n**4*(.6+.4*S(w*3.4));c.Q(0,Q.clasp);c.Q(1,Q.clasp);c.H(.04+.14*nod,.1*S(w*.1),.05)};
ACT.look=c=>{idle(c);const w=c.w;c.Q(0,Q.eyes);c.Q(1,Q.hip);c.H(-.03,.06*S(w*.2),0);c.B(.06);c.L(0,-.1,0,.1);c.L(1,.1,0,.1)};
ACT.cook=c=>{const w=c.w;idle(c);c.use('pan');c.use('spoon');c.free=0;c.Q(1,[-.8,0,.3,-1.0,0,-.5]);c.Q(0,[-.9,0,-.3,-1.2,0,-.3],[.06*S(w*2),0,.05*C(w*2),0,0,0]);c.B(.1);c.H(.25)};
ACT.lift=c=>{idle(c);const w=c.w,G=c.G;c.use('db0');c.use('db1');for(let s=0;s<2;s++){const e=ss(.5+.7*S(w*1.2+s*PI));c.A(s,-.08,0,.14);c.F(s,-.1-2.2*e);c.L(s,-.12*(1-e),0,.12);c.S(s,.2*(1-e))}c.B(0,0,0);c.H(0)};
ACT.pray=c=>{idle(c);c.Q(0,Q.pray);c.Q(1,Q.pray);c.H(.4);c.B(.08+.01*S(c.w*.3))};
ACT.facepalm=c=>{idle(c);const w=c.w;c.Q(0,Q.face);c.Q(1,[0,0,.09,-.2,0,0]);c.B(.08);c.H(.12,.05*S(w*.5),0)};
ACT.shrug=c=>{idle(c);const w=c.w,e=ss(.35+1.2*S(w/3)+.2);for(let s=0;s<2;s++)c.Q(s,[-.5-.2*e,0,.1+.5*e,-.6-1*e,0,.3*e]);c.H(-.05,0,.12*e);c.P.p[1]+=.004*e};
ACT.bow=c=>{idle(c);const b=1.0*ss(1.5*S(c.w/4)+.5);c.B(b);c.H(-.3*b);for(let s=0;s<2;s++)c.A(s,-b*.9,0,.1)};
ACT.kneel=c=>{const P=c.P;idle(c);c.free=1;c.B(.03,0,0);for(let s=0;s<2;s++){c.L(s,0,0,.06);c.S(s,1.75);c.Q(s,[-.25,0,.12,-.65,0,-.1])}c.H(.12)};
ACT.climb=c=>{const ph=c.w*.8,P=c.P;P.gr=0;P.p[1]=1.05+.03*S(2*ph);c.B(.1,0,.05*S(ph));P.p[0]=.03*S(ph);c.H(-.5);for(let s=0;s<2;s++){const u=.5+.5*S(ph+s*PI),v=.5+.5*S(ph+s*PI+PI/2);c.A(s,mx(-2.2,-2.8,u),0,.2);c.F(s,mx(-1.6,-.2,u));c.L(s,-mx(.2,1.2,v));c.S(s,mx(.2,1.5,v))}};
ACT.swim=c=>{const ph=c.w*.7,P=c.P;P.gr=0;P.cl=0;P.p[1]=.35;c.B(PI/2*.96,0,.3*S(ph));c.H(-.9,1.2*Math.max(0,S(ph-.6)));for(let s=0;s<2;s++){const u=fr(ph/W+s*.5);c.A(s,-PI+2*PI*u,0,.1);c.F(s,u>.5?-1.5:-.2);c.L(s,.25*S(c.w*3+s*PI));c.S(s,.2+.2*S(c.w*3+s*PI+1))}};
ACT.carry=c=>{idle(c);c.use('box');c.free=0;for(let s=0;s<2;s++)c.Q(s,Q.box);c.B(-.06);c.H(.1)};
ACT.jump=c=>{const P=c.P,tt=fr(c.t/1.5),u=(tt-.2)/.45,air=u>=0&&u<1;idle(c);let cr=0,e=0;
 if(tt<.2)cr=ss(tt/.2);else if(air){cr=ss(1-u/.12);e=ss(u*4)*(1-ss((u-.6)*2.5));P.lift=.45*4*u*(1-u)*c.G}else if(tt<.85){cr=.8*S(PI*(tt-.65)/.2)}
 const tuck=air?S(PI*u)*.6:0;c.B(.2*cr);for(let s=0;s<2;s++){c.L(s,-cr*1.0-tuck*.6,0,.06);c.S(s,cr*1.8+tuck);c.A(s,mx(.5*cr,-2.6,e),0,mx(.15,.4,e));c.F(s,-.2-.4*cr)}c.H(-.1*e)};
ACT.dance=c=>{const b=c.t*2,u=((b%8)+8)%8,v=u<.5?u+8:u,wB=ss(v-3.5)*(1-ss(v-7.5)),g=c.g,o=c.o,k1=mk(g,c.t,o),k2=mk(g,c.t,o),G=c.G,th=PI*b,q=(1+C(W*b))/2;
 for(const d of[k1,k2]){idle(d);d.P.p[1]=.93}
 {const d=k1,sp=S(th);d.P.p[0]=.09*sp*G;d.B(-.05,.15*sp,.08*sp);d.H(.05,-.2*sp,.1*sp);for(let s=0;s<2;s++){const m=s?sp:-sp;d.L(s,-.3*q,0,.08+.2*Math.max(0,m));d.S(s,.6*q);const pm=S(th+s*PI);d.A(s,-2.45-.3*pm*G,0,.35);d.F(s,-.3-.4*(.5+.5*pm))}}
 {const d=k2,sp=S(th),h=ss(.5+.8*S(th/2));d.P.p[0]=.1*sp*G;d.B(.02,.35*sp,.12*C(th));d.H(0,-.3*sp,.1*sp);for(let s=0;s<2;s++){d.L(s,-.3*q,0,.2);d.S(s,.6*q);const uu=s?h:1-h;d.A(s,mx(-.15-.2*S(th*2+s),-.3,uu),0,mx(.2,2.7,uu));d.F(s,mx(-1,-.2,uu),0,0)}d.F(1,-1.2+.5*S(th*2),0,0);}
 const P=bl(k1.P,k2.P,wB);P.cl=1;P.gr=1;c.P=P;c.free=0};
ACT.sit2=0;delete ACT.sit2;
const SITOK='wave clap drink phone think laugh cry point listen sing facepalm shrug shake pray stand';
const GEST=c=>{const w=c.w,e=ss(.5+.8*S(w*.31+1)),h=.5+.5*S(w*1.3)*.5+.5*S(w*2.1+1)*.5;c.Q(1,[-.55-.35*e*h,0,.3+.15*e,-1-.6*e*(.5+.5*S(w*1.9)),0,0]);c.Q(0,[-.3-.3*e*(.5+.5*S(w*1.1+2)),0,.2,-.9-.4*e,0,0])};
function pose(g,act,t,o){o=o||{};if(act=='walk'&&o.run)act='run';const f=ACT[act]||ACT.stand,c=mk(g,t+(o.seed||0)*1.7,o);c.act=act;f(c);
 if(o.talk&&c.free)GEST(c);
 if(o.sit&&(SITOK.indexOf(act)>=0||o.talk)&&act!='sit'&&!c.P.sat){const P=c.P,n=P.p[0];c.seat();P.p[0]=n;P.cl=1}
 fin(g,c);const P=g._p||(g._p={}),on={};c.pr.forEach(n=>{on[n]=1;prop(g,n)});for(const k in g._p)g._p[k].visible=!!on[k]}
/* ---- face ---- */
const MD={null:{w:.02,c:.002,o:0,p:1,t:0,bt:-.05,by:0},joy:{w:.031,c:.013,o:.008,p:1,t:1,bt:-.1,by:.004},laugh:{w:.033,c:.012,o:.03,p:1,t:1,bt:-.12,by:.006},sad:{w:.018,c:-.01,o:0,p:1,t:0,bt:-.4,by:0},cry:{w:.022,c:-.012,o:.012,p:1,t:0,bt:-.5,by:-.002},fear:{w:.021,c:-.003,o:.014,p:1,t:1,bt:-.35,by:.012},angry:{w:.023,c:-.008,o:.006,p:1,t:1,bt:.5,by:-.012,bx:-.004},surprise:{w:.011,c:0,o:.03,p:.5,t:0,bt:-.05,by:.018},calm:{w:.02,c:.003,o:0,p:1,t:0,bt:-.03,by:0},love:{w:.025,c:.007,o:0,p:1,t:0,bt:-.15,by:.002}},N=15;
const zs=(x,y)=>.093*Math.sqrt(Math.max(0,1-(x/.082)**2-((y-.105)/.114)**2));
function strip(col,o){const ge=new T.BufferGeometry(),pos=new Float32Array(N*6),ix=[];for(let i=0;i<N-1;i++){const a=2*i;ix.push(a,a+1,a+2,a+1,a+3,a+2)}ge.setAttribute('position',new T.BufferAttribute(pos,3));ge.setIndex(ix);const m=new T.Mesh(ge,new T.MeshBasicMaterial({color:col,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2-o,polygonOffsetUnits:-2-o}));m.frustumCulled=false;return m}
function setS(m,f){const p=m.geometry.attributes.position.array;for(let i=0;i<N;i++){const u=i/(N-1)*2-1,r=f(u);p.set([r[0],r[1],r[2],r[0],r[3],r[4]],i*6)}m.geometry.attributes.position.needsUpdate=true}
function rig(g){if(g._f)return g._f;const J=g.J,hd=J.head,F=g._f={grp:new T.Group()};J.mouth.visible=false;hd.add(F.grp);F.d=strip(0x3a0f10,0);F.t=strip(0xfafaf5,1);F.u=strip(0x9c4a3c,2);F.l=strip(0x9c4a3c,2);F.grp.add(F.d,F.t,F.u,F.l);F.e=[-1,1].map(s=>{const m=new T.Mesh(new T.SphereGeometry(.0055,8,6),new T.MeshBasicMaterial({color:0x8fd0ff}));m.scale.set(.8,1.4,.8);m.visible=false;hd.add(m);return m});F.dz=J.mz>.087?.0025:0;return F}
function face(g,mood,t,talk){const J=g.J,F=rig(g),M=MD[mood]||MD.null;let o=M.o,w=M.w,m=0;
 if(talk){const env=ss(2.2*S(t*1.9)+1.1);m=env*Math.abs(S(t*11.3)*S(t*6.1+.7))*(.7+.3*S(t*3.7));o+=m*.02;w*=1-.18*m}
 const y0=.05,z0=F.dz+.0012,zz=(x,y,k)=>zs(x,y)+z0+k*.0003,yU=u=>y0+M.c*u*u+o*.5*Math.pow(Math.max(0,1-u*u),M.p),yL=u=>y0+M.c*u*u-o*.5*Math.pow(Math.max(0,1-u*u),M.p)-(M.p<1?0:o*.15*(1-u*u)),th=.0075*(M.t?1:0);
 setS(F.d,u=>{const x=u*w,a=yU(u),b=yL(u);return[x,a,zz(x,a,1),b,zz(x,b,1)]});
 setS(F.t,u=>{const x=u*w,a=yU(u),b=Math.max(yL(u),a-th);return[x,a,zz(x,a,2),b,zz(x,b,2)]});
 setS(F.u,u=>{const x=u*w,a=yU(u),b=a+.0012+.0045*Math.sqrt(Math.max(0,1-u*u));return[x,a-.0006,zz(x,a,3),b,zz(x,b,3)]});
 setS(F.l,u=>{const x=u*w,a=yL(u),b=a-.0012-.0065*Math.sqrt(Math.max(0,1-u*u));return[x,a+.0006,zz(x,a,3),b,zz(x,b,3)]});
 J.brow.forEach((b,i)=>{const s=i?1:-1;b.rotation.z=PI/2+s*M.bt;b.position.y=.135+M.by+(talk?.002*S(t*3.7):0);b.position.x=s*(.034+(M.bx||0))});
 F.e.forEach((e,i)=>{const on=mood=='cry';e.visible=on;if(on){const s=i?1:-1,p=fr(t*.7+i*.45),x=s*(.04+.004*p),y=.095-p*.06;e.position.set(x,y,zs(x,y)+.004);e.scale.setScalar(.6+.4*Math.sin(PI*p)*1.2)}})}
const ACTS=Object.keys(ACT);
R.Acts={ACTS,MOODS:Object.keys(MD).map(k=>k=='null'?null:k),PROPS:['phone','sing','drink','eat','write','type','cook','lift','carry'],pose,face,clear}})(window);
