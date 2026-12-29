import {s} from './lib.js';
const {sin,cos,atan2,hypot}=Math;
const rnd=n=>{const x=sin(n*73.74+2)*57891;return x-Math.floor(x)};
const paths=[];
for(let j=0;j<100;j++){
 const sign=j%2?1:-1;
 let x,z;
 for(let k=0;k<200;k++){
  x=sign*(.26+8*rnd(j*200+k));z=-6-16*rnd(j*200+k+.43);
  if(paths.every(p=>hypot(p.x-x,p.z-z)>1.23))break;
 }
 paths.push({x,z})
}
export function hunt(Z,t){
 const intro=t<7.1,u=intro?t*.46-2.9:t-12.36;
 for(let j=0;j<100;j++){
  const sign=j%2?1:-1,a=j*2.399,rate=4.38+rnd(j+.71)*.93;
  const lane=paths[j],f=s(-5.4,-.2,u);
  let x=lane.x*(1-.48*f)+sign*(1-f)*2.5+.28*sin(a+u*1.89);
  let z=lane.z+rate*u+.17*cos(a+2*u),yaw=atan2(-x,9);
  if(j<8){
   const front=[-2.07,-1.67,-3.32,-3.89,-4.95,-5.43,-5.85,-6.7][j];
   const wide=[-2.54,2.76,.17,-.94,-2.08,1.65,-3.45,3.6][j];
   const exit=[-1.68,2.56,.12,-.88,-2.18,1.62,-3.37,3.36][j];
   const converge=s(-4.05+j*.16,-.22+j*.06,u);
   const dx=Math.sign(wide)*(j===2?1.32:4.9+1.6*sin(a));
   x=wide+dx*(1-converge)+(exit-wide)*s(-.32,.51,u)+.14*sin(a+u*3);
   z=front+u*(j<2?4.98:4.64)+.2*sin(a+u);
   yaw=-.41*Math.sign(wide)*sin(Math.PI*converge)+.085*cos(a+u*3);
   if(intro){x=wide+dx*(1-s(-3,.7,u));z=front+1.46*u-1.55;yaw=atan2(-x,4)}
  }
  if(intro&&j>=8)z=lane.z+u*1.61;
  const stumble=j===2?s(.38,.79,u)-s(.87,1.44,u):0;
  const reach=j===5?s(.74,1.42,u):j===1?s(.36,.72,u)-s(.79,1.12,u):0;
  const bank=j===0?-.38*s(.3,.83,u):j===1?.23*reach:0;
  if(j===2)z-=1.57*s(.55,1.34,u);
  if(j===5)z-=.43*reach;
  if(j===1)yaw-=.66*reach;
  if(j===0)yaw-=.27*s(.3,.91,u);
  if(intro||t<11.4||j>=8){Z.add(j,x,z,yaw,t);continue}
  const gait=(z+a)*2.8;
  Z.add(j,x,z,yaw,t,0,{wait:0,path:z,flare:0,y:.72-.19*stumble-.081*reach,
   pitch:0,roll:bank+.22*stumble,lean:.19+.86*stumble+.41*reach,twist:.18*sin(gait)+.23*stumble,
   look:-.31*reach+.19*cos(a+t*3),nod:.29*reach-.41*stumble,
   arm:q=>-1.19+.35*q*sin(gait)-.77*reach+.57*stumble*q,
   elbow:q=>-.41+.24*reach-.28*stumble,thigh:q=>-.55*stumble,knee:q=>.92*stumble})
 }
}
