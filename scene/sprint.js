// Distance-driven contact. During stance the ankle travels backwards at road speed.
const {sin,cos,PI,acos,atan2,hypot}=Math;
export function cycle(d,len,side,lift=1){
 const p=d/len,u=((p+side)%2+2)%2,t=u%1;
 const h=.608-.074*sin(2*PI*t);
 const y=t<.5?h:.608+.15*16*(t-.5)*(1-t);
 const toe=.25*len;
 let z=toe-u*len,up=0;
 if(u>.5){
  let v=(u-.5)/1.5;
  // heel folds first, knee drives forward, then the foot sweeps back under the hip
  const keys=[[0,-toe,0],[.2,-.54,.36],[.43,-.17,.54],[.65,.34,.48],[.84,.54,.21],[1,toe,0]];
  const k=keys.findIndex(a=>a[0]>=v),[a,b,c]=keys[k-1],[e,f,g]=keys[k];
  const r=(v-a)/(e-a);z=b+r*(f-b);up=(c+r*(g-c))*lift
 }
 const height=y-up,half=acos(Math.min(1,hypot(z,height)/.72));
 return [y,-atan2(z,height)-half,2*half]
}
export function dash(m,d,len,w=1,style=0){
 const phase=PI*(d/len-.25),s=sin(phase);
 for(let i=0;i<2;i++){
  let q=i?'R':'L',a=i?1:-1,[h,th,k]=cycle(d,len,i,style===1?.88:1);
  m.position.y=(h-.72)*w;
  m['leg'+q].rotation.set(th*w,0,a*.041*w);
  m['knee'+q].rotation.set(k*w,0,0);
  m['arm'+q].rotation.set((.42-.82*a*s)*w,0,a*(.11+.07*w));
  m['elbow'+q].rotation.set(-.19-(1.19+.28*a*s)*w,0,0);
 }
 m.body.rotation.set((style===1?.38:.28)*w+.044*w*cos(2*phase),.31*w*s,.088*w*cos(phase));
 m.body.position.x=.042*w*cos(phase);
 m.head.rotation.x=-.21*w+.043*w*cos(2*phase-.7);
 m.head.rotation.y=-.24*w*sin(phase-.2)
}
