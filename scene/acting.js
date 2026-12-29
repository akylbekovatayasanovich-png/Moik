import {Vector3 as V} from "three";
import {ik,spring} from "./motion.js";
import {s,clamp} from "./lib.js";
const {sin,cos,PI}=Math;
const beat=(t,a,b,c,d)=>s(a,b,t)-s(c,d,t);
function planted(m,h){
 const bend=Math.acos(clamp((.713-h)/.72));m.position.y=-h;
 for(const q of ['L','R']){m['leg'+q].rotation.x=-bend;m['knee'+q].rotation.x=2*bend}
}
function touch(m,q,target,w,pole){
 const a=m['arm'+q],el=m['elbow'+q],length=m['hand'+q]?.333:.327;
 if(w<=0)return;
 el.updateWorldMatrix(true,false);
 const p=el.localToWorld(new V(0,-length,0));
 p.lerp(target,w);p.z+=.19*sin(PI*w);
 ik(a,el,p,pole,length);
}
export function performance(t,A,B,C,D,G,bolt,cam,aim,shake){
 const p=(a,b,c,d)=>beat(t,a,b,c,d),go=(a,b)=>s(a,b,t),kick=a=>spring(t-a);
 if(t<7.1){
  const hear=p(.09,.38,.59,1.23),brave=p(.58,1.42,3.76,4.47),see=p(3.45,3.91,5.34,6.02);
  A.head.rotation.y=-.79*hear+1.03*see;A.head.rotation.x=.22*hear-.17*brave+.19*see;
  A.body.rotation.y=-.47*brave+.39*see;A.body.rotation.x=.21*hear+.13*see;
  A.body.rotation.z=-.085*see+.09*kick(1.45);
  A.armL.rotation.z=-.18-2.11*brave;A.armL.rotation.x=-.68*brave;
  A.elbowL.rotation.x=-.93*brave;A.armR.rotation.z=.18+.99*see;A.armR.rotation.x=-.76*see;
  A.act({smile:.73*brave-.64*hear-.4*see,open:.62*hear+.4*brave+.29*see,brow:hear-.71*brave,lookX:-.89*hear+.9*see,wide:.5*hear,blink:p(.49,.54,.56,.64)});
  const proud=p(4.55,5.21,5.74,6.31),late=p(5.93,6.34,6.74,7.2);
  B.head.rotation.y=-.39*see+.49*late;B.head.rotation.x=-.29*proud+.31*late;
  B.body.rotation.y=-.21*see+.38*late;B.body.rotation.x=-.25*proud+.24*late;
  B.armL.rotation.x=-1.21*proud-1.35*late;B.armR.rotation.z=.15+2.31*proud+.75*late;
  B.armR.rotation.x=-.57*proud-1.27*late;B.elbowR.rotation.x=-.81*proud;
  B.drip.rotation.z=.4*late+.34*kick(5.6);
  if(t<1.7){const k=1-(1-clamp(t/1.54))**3;aim(cam,[-1.27+.91*k,1.25+.56*k,1.66+.55*k],[-.49,1.62,0],39,.065*(1-k))}
  else if(t<3.05){const k=go(1.7,3.18);aim(cam,[4-6*k,4.8+3.54*k,6.2],[0,.53,-5.5],49,-.054+.082*k)}
  else if(t<4.95)aim(cam,[-1.66+2.15*go(3.05,5),.65+.58*go(3.12,4.9),4.54],[.05,1.21,0],42,.042);
 }else if(t<13.65){
  const check=p(7.44,7.9,8.46,8.98),fear=p(8.25,8.51,8.83,9.25),trip=p(10.56,10.82,10.95,11.47);
  A.head.rotation.y+=1.07*check;A.body.rotation.y+=.54*check;A.head.rotation.x-=.24*check;
  A.armR.rotation.z+=.64*check;B.armR.rotation.z+=.88*fear;
  B.head.rotation.y-=.98*fear;B.head.rotation.x+=.54*trip;
  B.body.rotation.z+=.34*trip-.31*p(10.93,11.18,11.32,11.63);
  B.armL.rotation.z-=1.06*trip;B.armR.rotation.z+=1.68*trip;
  B.drip.rotation.z=.36*sin(t*14)+.41*trip;
  if(t<9.2){
   const z=(t-11.4)*5.32,k=go(7.12,9.4);
   aim(cam,[2.69-2.53*k,.87+.19*k+.029*sin(t*15),z+2.24+1.68*k],[0,1.13,z-.48],46,-.069+.11*k);
  }
  if(t>11.73){
   const fall=p(11.74,12.17,12.49,12.91),recover=go(12.55,13.11);
   B.body.rotation.z+=.21*fall;B.body.rotation.y+=.13*fall;
   B.kneeL.rotation.x+=1.1*fall;B.kneeR.rotation.x+=.63*p(12.08,12.42,12.63,13.05);
   B.elbowR.rotation.x-=.69*fall+.37*recover;B.elbowL.rotation.x-=.56*fall;
   const brace=go(12.18,12.51);
   B.position.y-=.068*brace+.092*recover;
   B.body.rotation.x-=.155*recover;
   for(let sign of [-1,1]){
    const q=sign<0?'L':'R';
    const wrist=new V(.74+sign*(.55-.074*recover),.146,2.15+.07*sign);
    touch(B,q,wrist,brace,new V(sign,.05,-.68));
   }
   B.head.rotation.y=-.69*recover;B.head.rotation.z=.16*kick(12.54);
   B.eyes.forEach(e=>e.scale.y=1-.94*p(12.37,12.47,12.8,12.97));
   if(t>=12.38)aim(cam,[1.34-.86*recover,1.13+.32*recover,5.32],[.69,.86,1.56],45,-.073+.085*recover);
  }
 }else if(t<18.87){
  const finish=p(15.75,16.09,16.16,16.54),glance=p(16.33,16.95,17.49,18.43);
  bolt.body.rotation.x+=.29*finish;bolt.armR.rotation.z+=.61*finish;bolt.armL.rotation.z-=.72*finish;
  bolt.body.rotation.y+=.38*glance;bolt.head.rotation.x+=.18*glance;
  if(t>=16.48){let z=bolt.position.z,k=go(16.48,18.94);aim(cam,[1.91-3*k,1.14+.44*k,z+3.62],[-.58,1.33,z],41,.055*(1-k))}
 }else if(t<21.85){
  const limp=p(19.15,19.43,19.7,20.12),stop=go(20.28,21.06);
  B.body.rotation.z+=.22*limp+.11*stop*sin(7*t);B.armL.rotation.z-=.84*limp;
  B.body.rotation.x+=.25*stop;B.head.rotation.x-=.22*stop;
  B.drip.rotation.z=.32*sin(t*9);B.head.rotation.y=.46*go(21.12,21.67);
  if(t>=20.3){const z=B.position.z;aim(cam,[1.74-go(20.31,21.83),.72,z+2.86],[.55,1.08,z+.45],42,.056)}
 }else if(t<27.58){
  const gasp=p(23.64,23.95,24.26,24.75),dip=p(24.57,24.86,24.97,25.22);
  A.head.rotation.y+=.56*gasp;B.head.rotation.x-=.39*gasp;
  B.position.y+=.106*gasp-.115*dip;B.body.rotation.z+=.12*sin(t*6.8);
  B.eyes.forEach(e=>e.scale.y=1-.93*dip);
  B.armL.rotation.z-=.34*gasp;B.armR.rotation.z+=.38*gasp;
  if(t<23.74){const k=1-(1-go(21.85,23.9))**2;aim(cam,[5.76-4.35*k,6.27-4.35*k,6.81-.52*k],[0,.2,-3+(t-21.85)*1.63],48,-.065+.1*k)}
  else if(t<25.7){const k=go(23.74,25.7);aim(cam,[1.99-.96*k,.57+.09*sin(4*t),A.position.z+4.53],[.17,.22,A.position.z+.62],35,.048-.07*k)}
 }else if(t<30.05){
  const point=p(27.65,28.36,29.57,30.01);
  A.head.rotation.y=.51*point;A.armR.rotation.x=-.18-1.68*point;A.elbowR.rotation.x=-.78*(1-point);
  A.armR.rotation.z=.22+.51*point;B.head.rotation.y=.72*p(28.95,29.35,29.56,30.13);
  B.armR.rotation.x=-.67*point;A.body.rotation.z=-.12*point;
 }else if(t<32.95){
  const please=p(30.17,30.61,31,31.72),yes=p(31.69,31.98,32.12,32.55),react=go(32.29,32.79);
  A.body.rotation.x+=.39*please;A.head.rotation.x-=.36*please;
  A.armL.rotation.z-=.53*please;A.armR.rotation.z+=.46*please;A.elbowL.rotation.x-=.65*please;
  C.head.rotation.y+=.41*yes;C.head.rotation.x+=.31*yes;C.body.rotation.y-=.23*yes;
  D.head.rotation.y-=.64*react;D.body.rotation.y-=.34*react;D.head.rotation.x-=.22*react;
  B.armR.rotation.z+=1.12*react;B.head.rotation.z=-.21*please;
  if(t>=31.65)aim(cam,[-.43+.8*go(31.65,33),1.52,2.7],[.97,1.35,0],39,-.025);
 }else if(t<36.72){
  const flop=p(34.29,34.63,34.78,35.19),sleep=go(34.71,35.14);
  B.armL.rotation.z-=.77*flop;B.armR.rotation.z+=.91*flop;
  B.head.rotation.z+=.24*sleep;B.armL.rotation.x-=.38*sleep;
  B.head.rotation.y+=.2*sleep;B.body.position.z+=.029*sin(t*4)*sleep;
  A.head.rotation.x+=.42*sleep;A.body.rotation.z-=.21*sleep;
  if(t>=34.43){const k=1-(1-go(34.43,35.85))**2;aim(cam,[2.31-.81*k,3.24-.72*k,1.51-.78*k],[.94,1.12,-.56],42,-.103+.11*k)}
 }else if(t<41.62){
  const look=go(36.8,37.53),wave=p(39.17,39.43,39.88,40.14),fear=p(39.88,40.22,40.47,40.86);
  G.head.rotation.z=-.11*go(37.87,38.52);G.R.rotation.x-=.58*go(37.63,38.57);G.L.rotation.x+=.13*go(37.88,38.52);
  if(t<39.1){B.head.rotation.x=-.66*look;B.head.rotation.y=1.12*look;B.body.rotation.y=.86*look;A.head.rotation.x=-.43*look}
  if(t<37.88)aim(cam,[-1.82+1.45*look,.77+.23*look,6.25],[.82,1.97,-.7],41,.045);
  if(t>=39.1){
   B.armR.rotation.set(-.51*wave,0,.14+1.88*wave+.57*fear);
   B.elbowR.rotation.set(-.31*wave,0,wave*(.76+.49*sin(18*t)));
   B.body.rotation.z+=.15*wave+.26*fear;B.armL.rotation.z-=1.26*fear;
   B.head.rotation.z+=.19*fear;A.body.rotation.y+=.51*fear;
   A.armR.rotation.z+=.84*go(40.09,40.75);
   if(t>40.36)B.position.x+=.43*go(40.36,40.96);
  }
 }else{
  const shrug=p(41.85,42.38,42.78,43.34),point=p(43.46,43.94,44.58,45.13),clasp=go(45.11,45.59);
  A.armL.rotation.z=-.23-1.16*shrug;A.armR.rotation.z=.23+1.14*shrug;
  A.body.rotation.z+=.21*shrug;A.elbowL.rotation.x-=1.23*shrug;A.elbowR.rotation.x-=.75*shrug;
  A.armR.rotation.x=-1.19*point;A.elbowR.rotation.x-=.39*point;
  A.head.rotation.y=.62*clasp;B.head.rotation.y=-.82*clasp;
  B.head.rotation.x=.32*p(45.51,45.82,45.95,46.32);
  A.body.rotation.y=.27*clasp;B.body.rotation.y=-.21*clasp;
  touch(A,'R',new V(-.058,1.16,.37),clasp,new V(-1,-1,0));
  touch(B,'L',new V(.136,1.16,.37),clasp,new V(1,-1,0));
  if(t>=45.14)aim(cam,[-.68+.68*clasp,1.27,3.15-.39*clasp],[.04,1.42,0],39,.039*(1-clasp));
 }
}
