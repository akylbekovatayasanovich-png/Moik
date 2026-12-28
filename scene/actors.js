import {s,clamp,mix} from './lib.js';
export const blink=(time,...ts)=>Math.max(0,...ts.map(t=>1-s(.004,.069,Math.abs(time-t))));
export function swing(m,p,u){
 // u = stroke phase from contact through anticipation and back down.
 let reach=s(.0,.63,u)-s(.68,1,u);
 m.body.rotation.x=mix(.76,-.19,reach);
 m.head.rotation.x=mix(-.11,.26,reach);
 m.armR.rotation.set(mix(-1,-2.62,reach),0,.12+.07*reach);
 m.armL.rotation.set(mix(-.89,-1.47,reach),0,-.52+.42*reach);
 m.elbowL.rotation.x=-.44*reach;
 p.rotation.set(2.57+.13*reach,.72*reach+.11,.19*reach);
 m.legR.rotation.x=-.22;m.legL.rotation.x=.22;
}
export function cartPose(m,f){
 m.position.set(-.12,-.04,-.22);
 m.legL.rotation.x=m.legR.rotation.x=-1.52;
 m.armL.rotation.x=m.armR.rotation.x=-1.32;
 f.position.set(.35,.8,.44);
}


// Travel is in metres. Each support phase cancels the root's translation.
// Solve both links of the original 36+36 cm miner legs in the sagittal plane.
export function stride(m,distance,amount,reach=0,jump=0){
 const phase=distance/.58, hip=.69-.046*amount*Math.cos(phase*Math.PI)**2;
 m.position.y=hip-.72+jump;
 for(const [i,side] of ['L','R'].entries()){
  const u=(phase+i+.5)%2, stance=u<1;
  const z=(stance?.5-u:u-1.5)*.58*amount;
  const h=hip-.17*amount*(stance?0:Math.sin(Math.PI*(u-1)))**2;
  const a=Math.acos(clamp(Math.hypot(z,h)/.72)), tilt=-Math.atan2(z,h);
  m['leg'+side].rotation.x=tilt-a;
  m['knee'+side].rotation.x=2*a;
  m['arm'+side].rotation.set(-tilt*1.7-.13-(i?reach:0)-jump*6,0,(i?1:-1)*(.09+jump));
  m['elbow'+side].rotation.x=-.1-.8*amount-.32*reach;
 }
}
