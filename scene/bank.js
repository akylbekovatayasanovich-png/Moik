import {s} from './lib.js';
import {burst} from './stage.js';
const {cos,sin,atan2,max,min,abs}=Math;
const rand=n=>{let a=sin(12.82*n+5)*37581;return a-Math.floor(a)};
export function bank(lake){
 const spray=[0,1,2].map(i=>burst(lake,i===1?0x6eeaff:0xddffff,38,118+i,{speed:1.94,up:1.26,width:.53,life:.73,size:.072,g:9}));
 return (t,Z)=>{
  const b=(a,c,d,e)=>s(a,c,t)-s(d,e,t);
  spray[0](t-25.91,-.68,.025,-4.27);spray[1](t-26.22,-.48,.025,-3.74);spray[2](t-26.85,-.78,.025,-4.1);
  for(let j=0;j<100;j++){
   const side=j%2?1:-1,r=rand(j),h=rand(j+400),phase=j*2.4;
   const start=22.64+2.92*r,end=24.15+2.26*h;
   let speed=3.25+1.37*h,yaw=0,lean=.19,nod=0,look=0,turn=0,lower=0,flail=0,reach=0,roll=0;
   const arrival=j<3?22.87+j*.67:start;
   const spread=j<3?0:(1.28+8.3*h);
   const depth=j<3?0:1.15+Math.floor((j-3)/12)*1.52+.64*r;
   const dist=max(0,arrival-t)*speed;
   const brake=s(arrival-.27,arrival+.14,t);
   const divert=s(end-.47,end+.35,t),run=max(0,t-end+.19);
   const shift=run*min(1,run*2.2)*(1.92+1.36*r);
   let x=side*(spread+.33*dist+shift)+.23*sin(t*2+phase),z=-4.97-depth-dist-.28*cos(phase+t*1.61);
   let wait=brake*(1-divert),path=-dist+shift;
   yaw=side*(-.29*(1-brake)+1.49*divert);
   look=-side*(.53*wait+.37*divert)+.16*cos(phase+t*2.2);
   lean+=.29*b(arrival-.21,arrival+.04,arrival+.18,arrival+.56);
   if(j===0){
    const step=s(25.46,26.34,t),back=s(26.48,27.42,t),inWater=step-back;
    x=-.71+.27*inWater;z=-4.99-dist+1.36*inWater;
    lower=.71*inWater;path=-dist+1.36*(step+back);
    wait=brake*(1-b(25.45,25.75,27.14,27.45));
    reach=b(23,23.6,24.55,25.02);flail=b(25.96,26.28,26.94,27.49);
    lean=.13+.43*reach+.51*b(25.34,25.84,26,26.28)-.63*flail;
    nod=.48*b(24.42,25.09,25.87,26.24)+.42*flail;
    look=.77*b(23.61,24.14,24.32,24.71)-.51*s(27,27.58,t);
    roll=flail*.22*sin(t*14);yaw=.19-.51*back;
   }else if(j<3){
    const pivot=j===1?24.56:26.17,k=s(pivot,pivot+.5,t),u=max(0,t-pivot-.21);
    x=side*(1.72+dist*.46+u*2.34*min(1,u*3));z=-5.24-dist-.35*k;
    path=-dist+abs(x)*k;wait=brake*(1-k);
    yaw=side*(-.54+2.11*k);look=-side*.45;
    reach=b(arrival,arrival+.31,pivot,pivot+.38);nod=.41*reach;
   }
   if(j>=96){const dt=t-25.7; x=side*(.94+.83*(j-96)+dt*1.63);z=-10.84+dt*2.48-.58*(j-96);yaw=side*.62;path=dt*2.97;wait=0;look=-side*.38}
   const wave=sin(phase+t*4);
   Z.add(j,x,z,yaw,t,0,{path,wait,y:.72-lower,pitch:0,roll,lean,twist:.14*wave,look,nod,flare:0,
    arm:a=>-1.18+.63*wait+.24*sin(phase+t*3+a)-.99*reach+flail*(-.79+a*.97*sin(t*13)),
    elbow:a=>-.42+.29*reach-.47*flail+.16*cos(t*4+a+phase),
    thigh:a=>-.41*flail*a,knee:a=>.48*flail})
  }
 }
}
