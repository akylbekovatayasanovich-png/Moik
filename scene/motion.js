import {Vector3,Group} from 'three';
const V=(...p)=>new Vector3(...p),down=V(0,-1,0),sin=Math.sin,pi=Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const s=(a,b,t)=>ease((t-a)/(b-a)),arc=(a,b,t)=>sin(pi*s(a,b,t));
export const spring=t=>t<=0?0:Math.exp(-7*t)*sin(19*t);
export const styles={lime:[2.8,.039,.36],noob:[2.15,.064,.22],zombie:[1.66,.1,.09],golem:[1.1,.026,.07],villager:[2,.035,.12],sprinter:[3,.02,.41]};
export const moves={
 walk:d=>sin(pi*d/.48)*.46,run:d=>sin(pi*d/.62)*.92,
 jump:u=>4*clamp(u)*(1-clamp(u)),punch:t=>s(-.19,0,t)-s(.045,.41,t),
 fall:t=>s(0,.88,t)+.045*spring(t-.88),fear:t=>s(0,.16,t)-s(.18,.67,t),
 joy:t=>s(-.27,.24,t)-s(1.56,2.26,t),talk:t=>.5-.32*sin(t*14)-.16*sin(t*21),
 idle:(type,t,id)=>styles[type][1]*sin(t*styles[type][0]+id*2.399)
};
// Solve in parent coordinates. The pole defines the bend plane even at near extension.
export function ik(upper,lower,target,pole,b){
 const p=upper.parent;p.updateWorldMatrix(true,false);
 const dir=p.worldToLocal(target.clone()).sub(upper.position),a=lower.position.length();
 const d=Math.max(Math.abs(a-b)+.00001,Math.min(a+b-.00001,dir.length()));
 dir.normalize();const h=(d*d+a*a-b*b)/(2*d);
 const side=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
 const joint=dir.clone().multiplyScalar(h).addScaledVector(side,Math.sqrt(Math.max(0,a*a-h*h)));
 upper.quaternion.setFromUnitVectors(down,joint.clone().normalize());
 lower.quaternion.setFromUnitVectors(down,dir.multiplyScalar(d).sub(joint).normalize().applyQuaternion(upper.quaternion.clone().invert()));
}
function rig(m){
 if(m.hips)return;
 m.hips=new Group();m.add(m.hips);m.hips.position.y=.72;
 m.waist=m.body;m.neck=m.head;
 for(const q of ['L','R']){
  const leg=m['leg'+q];m.hips.add(leg);leg.position.y=0;
  const k=m['knee'+q],ankle=m['foot'+q]=new Group();
  for(const o of [...k.children])if(o.position.y<-.23){ankle.add(o);o.position.y+=.30}
  k.add(ankle);ankle.position.y=-.30
 }
}
function plant(m,q,x,y,z,pitch=0){
 let k=m['knee'+q],foot=m['foot'+q];
 ik(m['leg'+q],k,V(x,.061+y,z),V(q==='R'?.18:-.18,0,1),.30);
 k.updateWorldMatrix(true,false);k.getWorldQuaternion(foot.quaternion).invert();
 foot.rotateX(pitch)
}
export function direct(A,B,t){
 for(const [i,m] of [A,B].entries()){
  rig(m);m.hips.rotation.set(0,0,0);
  for(let q of ['R','L'])m['foot'+q].rotation.set(0,0,0);
  const idle=moves.idle(i?'noob':'lime',t,i);
  m.body.rotation.z+=idle*.55;m.head.rotation.z-=idle*.51;
  if(t>=54.68){
   const u=t-(i?55.34:55.09),D=i?.48:.63,v=clamp(u/D),air=moves.jump(v);
   const bend=.124*arc(-.31,0,u)+.152*arc(D-.035,D+.31,u);
   m.position.y=-.014+air*styles[i?'noob':'lime'][2]-bend;
   m.hips.rotation.y=.16*air*(i?-1:1);
   m.body.rotation.x=bend*1.94-.14*air+.09*spring(u-D-.08);
   m.head.rotation.x=-bend+.14*spring(u-D-.135);
   m.head.rotation.y=(i?-1:1)*.45*arc(.62,1.85,u);
   m.body.rotation.y=(i?-1:1)*.22*arc(.78,1.93,u);
   for(const q of ['L','R']){
    let sign=q==='R'?1:-1,high=(sign===1)===!!i;
    plant(m,q,m.position.x+sign*(.156+.043*air),air*(styles[i?'noob':'lime'][2]+(high?.208:.063)),m.position.z+air*(high?.17:-.19),.29*air);
    m['arm'+q].rotation.z=sign*(.17+(high?2.46:.94)*moves.joy(u-(high?.03:.14))+.19*spring(u-D-.11));
    m['elbow'+q].rotation.x=-.16-.62*air-.28*arc(.52,1.42,u)
   }
   continue
  }
  if(!i){
   const r=moves.fear(t-52.73),turn=s(49.79,50.25,t);
   if(t>=48.9)m.rotation.y=pi-(pi-.45)*turn;
   m.head.rotation.y=-.63*arc(49.55,50.31,t)+.39*turn;
   m.body.rotation.x+=.21*arc(49.89,50.45,t)-.24*r;
   m.armR.rotation.x+=.98*s(50.23,51.08,t)-.58*r;
   m.elbowL.rotation.x-=.85*r;
   if(t>=50.22){
    m.position.y=-.035-.07*r;
    for(let q of ['L','R'])plant(m,q,-1.04+(q==='R'?.15:-.15),0,-.11+(q==='R'?-.08:.08))
   }
   continue
  }
  const load=s(51.14,52.22,t),drive=s(52.37,52.68,t),hit=moves.punch(t-52.75),back=s(52.79,53.37,t);
  m.position.y-=.035+.055*drive;
  m.hips.rotation.y=.12*(load-drive)-.13*(drive-back);
  m.head.rotation.z+=.12*spring(t-52.78);
  m.head.rotation.y-=.32*arc(48.14,48.81,t);
  for(const e of m.eyes)e.scale.y=1-.94*(arc(50.11,50.26,t)+arc(52.7,52.84,t));
  plant(m,'R',.15,.1*arc(51.16,51.87,t)+.107*arc(52.51,52.89,t),-.126*s(51.16,51.87,t)+.39*s(52.51,52.89,t));
  plant(m,'L',-.15,.102*arc(52.19,52.51,t),.44*s(52.19,52.51,t));
  if(t>=52.39){
   const arm=m.armR,el=m.elbowR;
   const from=arm.quaternion.clone(),fore=el.quaternion.clone();arm.scale.setScalar(1);arm.updateWorldMatrix(true,true);
   const target=el.localToWorld(V(0,-.343,0));
   target.lerp(V(.12,1.23,1.39),hit);
   ik(arm,el,target,V(1,-.8,-.4),.343);
   const blend=1-s(52.39,52.57,t)+s(53.1,53.42,t); arm.quaternion.slerp(from,blend);el.quaternion.slerp(fore,blend);
   m.elbowL.rotation.x-=.52*hit
  }
 }
}
