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
const {cos}=Math;
function bump(a,b,c,u){return s(a,b,u)*(1-s(b,c,u))}
function limb(m,q,x,z,k,twist=0){
 m['arm'+q].rotation.set(x,twist,z,'YXZ');m['elbow'+q].rotation.set(k,0,0);
}
function reach(m,q,target,pole,w){
 if(w<=0)return;
 let arm=m['arm'+q],el=m['elbow'+q],a=arm.quaternion.clone(),b=el.quaternion.clone();
 if(m.handR&&q==='R'){
  const span=.337;
  arm.updateWorldMatrix(true,true);
  const end=el.localToWorld(V(0,-span,0));
  const local=el.position.clone().applyQuaternion(a);
  // In endpoint space, remain on the same pole side when the target crosses the shoulder.
  const side=local.normalize().lerp(pole.clone().normalize(),Math.sqrt(w));
  end.lerp(target,w);end.z+=.18*sin(pi*w);
  ik(arm,el,end,side,span);return
 }
 ik(arm,el,target,pole,m['hand'+q]?.337:.329);
 arm.quaternion.slerp(a,1-w);el.quaternion.slerp(b,1-w)
}
function body(m,x,y,z,yaw,pitch,turn,bank,look,nod,tilt){
 rig(m);m.visible=true;m.position.set(x,y,z);m.rotation.set(0,yaw,0);
 m.hips.rotation.set(0,turn*.22,0);m.body.rotation.set(pitch,turn,bank,'YXZ');
 m.head.rotation.set(nod,look,tilt,'YXZ');
}
function stance(m,side,x,z,dy=0,angle=0){
 plant(m,side,x,dy,z,angle)
}
// A wall of bodies closes in. Each extra has a separate path, aim, stride and flinch.
export function swarm(t,emit){
 const points=[[-2.42,1.12],[-2.65,-.55],[-2.32,-2.05],[-.48,-2.8],[.94,-2.48],[2.31,-1.6],[2.45,.06],[1.97,1.91],[-1.22,2.43]];
 points.forEach(([X,Z],i)=>{
  const j=i+1,phase=j*2.399,r=Math.hypot(X,Z),at=t-.043*((i*5)%9);
  const close=1-s(-.52,.88,at),advance=s(2.4+j*.053,4.28,at);
  const gasp=moves.fear(at-4.78),retreat=s(4.89,5.54,at),turn=s(5.45,6.29,at);
  const run=Math.max(0,at-6.02),exit=(2.3+.3*cos(phase))*run*s(0,.45,run);
  const dist=r+close*1.46-advance*.24+.56*retreat+exit;
  const yaw=Math.atan2(-X,-Z)+turn*(i%2?pi:-pi)+.085*sin(t*2+phase);
  const wait=clamp(1-close*2-(retreat*(1-retreat)*4)-s(5.92,6.27,at));
  const pose={y:.72,pitch:0,roll:0,path:-dist+2*exit,wait,flare:gasp,
   lean:.16+.08*sin(t*2.6+phase)-.53*gasp+.17*turn,twist:.21*sin(phase+t*1.94)-.34*turn*(1-turn)*4,
   nod:.12*sin(t*3+phase)-.32*gasp,look:.25*sin(t*1.83+phase)+.46*retreat*(1-turn)*Math.sign(X),
   arm:a=>-1.27+.31*sin(phase+a+t*2.87)-gasp*(.8+a*.54)+turn*.61,
   elbow:a=>-.39-.26*cos(phase+t*2.85+a)-.48*gasp-.43*turn,thigh:()=>0,knee:()=>0};
  // Preserve a lens corridor at each cut. No extra disappears during a take.
  if(t>=.875&&t<6.6667&&[7,8,9].includes(j))return;
  if(t>=6.6667&&Z>0)return;
  emit(j,X/r*dist,Z/r*dist,yaw,pose)
 });
 if(t>=6.6667)return;
 const prep=bump(2.74,3.16,3.55,t),swipe=bump(3.04,3.61,4.48,t);
 const lunge=s(3,3.7,t),stumble=s(3.72,4.47,t),hit=s(4.73,4.9,t);
 const f=clamp((t-4.79)/.73),flight=moves.jump(f),land=s(5.47,5.62,t),ring=spring(t-5.52);
 const arcBack=s(4.75,5.65,t),flop=s(4.83,5.51,t);
 const z=2.82-.66*s(-.2,1,t)-.92*lunge+.34*swipe+.32*stumble+1.99*(1-(1-arcBack)**1.54);
 const pitch=-1.55*flop-.29*hit*(1-flop)+.18*ring;
 emit(0,.08+.25*arcBack,z,pi+.16*swipe+.32*arcBack,{
  wait:clamp(1-arc(-.27,1,t)-arc(3,3.65,t)),path:-z,flare:0,
  y:.72-.11*prep-.085*swipe+.72*flight-.403*flop+.115*bump(5.53,5.66,5.9,t),
  pitch,roll:-.21*flight+.12*ring,lean:.1+.26*swipe-.13*stumble*(1-hit)-.42*hit*(1-flop)-.13*land+.16*ring,
  twist:.65*prep-.47*swipe+.24*flight,look:-.41*prep+.36*swipe-.41*land,nod:.15*swipe-.46*bump(4.76,4.95,5.47,t)+.29*land+.25*spring(t-5.6),
  arm:a=>-1.14+.17*a+(a<0?-1.31*prep-.67*swipe:.68*prep+.82*swipe)+(a<0?1.04:.56)*stumble*(1-hit)+flight*a*.89+.64*flop+.23*ring,
  elbow:a=>-.32-.91*prep+.23*swipe-.75*flight-.47*land,
  thigh:a=>-.29*prep-.27*swipe-(1.15+.66*a)*flight-.23*land,
  knee:a=>.57*prep+.5*swipe+(1.35+.51*a)*flight+.47*land})
}
// All clocks below are relative to the 48-second edit. A sample can be rendered in isolation.
function intercept(A,B,t){
 const step=s(.64,1.85,t),slide=bump(1.16,1.57,2.21,t),nod=bump(2.09,2.34,2.57,t);
 const brace=bump(1.57,2.02,2.99,t),flinch=bump(3.12,3.62,4.24,t),recoil=bump(4.68,4.9,5.46,t);
 const catchUp=s(4.93,5.84,t),turn=s(5.92,6.56,t),w=1-s(1.15,1.58,t);
 const ax=-1.04-.37*flinch-.26*catchUp,az=-3.75+3.61*step-.36*flinch-.58*catchUp;
 const d=step*3.61,run=moves.run(d),lift=Math.abs(run);
 body(A,ax,-.05-.38*slide+.042*lift*w-.12*flinch-.07*recoil,az,
  .19+.36*brace+.55*catchUp,.26*w+.63*slide+.12*brace-.29*recoil+.18*flinch,
  .26*run*w+.2*brace-.54*flinch-.26*recoil,-.41*slide+.22*brace+.18*flinch,
  .5*brace-.38*flinch-.23*catchUp+.65*turn,-.2*w-.57*slide+.3*nod-.21*flinch+.38*catchUp-.27*turn,.18*brace);
 for(let q of ['R','L']){
  const a=q==='R'?1:-1;
  limb(A,q,.96*a*run*w-.14-.72*flinch-.54*recoil,(.18+.76*flinch+.32*recoil)*a,-.28-.95*w-.78*flinch);
  const phase=d/.62+(a>0?0:1);
  const u=phase%2,v=clamp(u-1),leg=u<1?.5-u:-.5-v+2*ease(v);
  stance(A,q,ax+a*(.15+.23*slide),az+w*.62*leg+(a>0?.46:-.19)*slide-.12*a*(1-w),w*.24*sin(pi*v)**2,.43*w*sin(pi*v));
 }
 reach(A,'L',V(ax-.42,.105,az+.32),V(-1,0,-1),slide);
 reach(A,'R',V(-.34,1.38,.02),V(-.25,-1,1),brace);
 A.act({smile:-.27+.64*nod+.87*turn,open:.12+.6*slide+.64*flinch+.4*recoil,brow:-.93+1.5*flinch+.68*turn,lookX:.61*brace-.29*recoil,blink:arc(1.39,1.54,t)+arc(4.75,4.91,t),wide:.36*flinch});
 // Dodge below the reaching hands. The feet travel on separate beats.
 const panic=bump(-.32,.55,1.64,t),look=bump(1.27,2.14,2.94,t),guard=s(2.39,3.05,t);
 const duck=bump(3.04,3.66,4.62,t),wind=bump(3.59,4.33,4.74,t),drive=s(4.42,4.76,t),snap=s(4.57,4.77,t);
 const follow=s(4.83,5.5,t),returning=s(5.82,6.52,t),push=bump(4.62,4.78,5.21,t);
 const bx=.105*panic+.22*duck-.085*wind+.09*drive;
 const bz=-.12*panic-.14*duck-.157*wind+.34*drive;
 const dip=.056+.125*panic+.329*duck+.21*wind+.089*follow-.07*returning+.06*bump(4.93,5.21,5.58,t);
 body(B,bx,-dip,bz,.16*panic-.36*look+.43*wind-.44*drive+.42*follow-.51*returning,
  -.29*panic+.15*look+.82*duck+.47*wind-.13*push+.24*(snap-follow)+.13*follow-.11*returning,
  .27*panic-.44*look+.51*wind-.46*snap+.57*follow-.22*duck,-.13*panic-.54*duck+.29*wind-.21*push+.11*spring(t-4.86),
  .94*sin(5.4*t)*panic-.56*look-.95*wind+.64*snap-.65*follow-.57*returning,
  .18*panic+.23*nod-.53*duck-.49*wind-.28*push+.27*follow-.39*returning,.17*panic+.17*look+.17*duck+.13*spring(t-4.8));
 stance(B,'R',.16+.235*s(2.91,3.49,t),-.18*s(2.91,3.49,t)+.42*s(4.49,4.98,t),.15*arc(2.91,3.49,t)+.125*arc(4.49,4.98,t));
 stance(B,'L',-.17+.09*s(3.5,3.88,t),.08*s(3.5,3.88,t)+.43*s(4.03,4.49,t),.12*arc(3.5,3.88,t)+.156*arc(4.03,4.49,t));
 limb(B,'L',-.2-.8*panic-.64*guard-.83*wind+.94*drive,-.18-.66*panic-.28*duck,-.43-1.13*guard+.94*wind+.72*returning);
 limb(B,'R',-.1-1.08*panic-.56*guard+1.69*wind-1.62*push+.6*(drive-follow),.19+.68*panic+.22*duck,-.21-.98*panic-1.22*guard-.69*wind+.96*push+.86*follow);
 reach(B,'R',V(.14,1.44+.24*s(4.76,4.94,t),1.205),V(1,-1,-.35),s(4.43,4.737,t)-s(4.84,5.24,t));
 B.drip.rotation.z=.41*panic*cos(t*7)-.38*duck+.53*wind-.64*push+.51*spring(t-4.84);
 B.lip.scale.y=.077*(1+1.07*panic-.45*wind);
 B.brows.forEach((b,i)=>{b.rotation.z=(i?1:-1)*(.47*guard-.32*panic);b.position.y=.514+.018*panic});
 B.eyes.forEach(e=>e.scale.y=1-.94*(arc(1.39,1.56,t)+arc(3.36,3.55,t)+arc(4.72,4.85,t)));
}
// A palm contact gives the jump its purpose. The second actor stays grounded.
function salute(A,B,t){
 const hand=s(7.02,7.61,t)-s(7.68,8.29,t),lift=moves.jump((t-7.31)/.61);
 const meet=s(7.05,7.46,t)-s(7.86,8.24,t),land=bump(7.88,8.035,8.37,t);
 const cheer=bump(7.8,8.51,9.47,t),out=s(8.38,9.26,t),ask=s(9.25,9.89,t);
 for(let [i,m] of [A,B].entries()){
  let a=i?-1:1,side=i?'L':'R',other=i?'R':'L',air=i?0:lift;
  const prep=i?bump(6.85,7.21,7.68,t):bump(6.9,7.22,7.36,t);
  const bend=.19*prep+(i?.153*bump(7.63,7.8,8.14,t):.19*land);
  const x=-.37-a*(.78-.131*hand),z=i?.13:0;
  body(m,x,-.043-bend+.278*air,z,a*(.92-.96*out),bend*1.82-.19*hand+.25*ask*(1-i),
    -a*(.62*hand+.21*cheer),a*(.15*prep+.22*cheer-.184*hand),
    a*(.34+.15*hand-.52*out+.66*ask*i),-.92*bend+.24*air-.28*hand*i+.28*spring(t-(i?7.86:8.09))+.13*ask,
    a*(.15*cheer+.22*ask));
  limb(m,side,-.37-1.83*hand-.38*cheer-.84*ask*(1-i),a*(.25+.47*hand+.68*cheer),-.72-.18*prep+.32*hand);
  limb(m,other,.78*prep-.34*air-.42*cheer,-a*(.21+1.29*air+2.33*cheer),-.44-.6*air);
  reach(m,side,V(-.37-a*(.104+.365*(1-bump(7.39,7.61,7.87,t))),1.784-.24*(1-hand),.124),V(a,-.6,.47),meet);
  for(let q of ['R','L']){
   let b=q==='R'?1:-1;
   stance(m,q,-.37-a*.78+b*.168+.115*b*air,z+.063*b+air*b*.169,air*(b>0?.49:.37),.57*air)
  }
 }
 A.act({smile:1,open:.33+.58*cheer+.35*ask,brow:.37,lookX:.52*(1-out),blink:arc(7.92,8.12,t),wide:.25*ask});
 B.lip.scale.y=.086+.042*cheer;B.eyes.forEach(e=>e.scale.y=1-.92*arc(7.64,7.83,t));
 B.brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(-.12-.24*ask));
 B.drip.rotation.z=-.35*hand+.39*spring(t-7.67)
}
export function play(A,B,t,cam,aim,shake){
 const cut=6.6667;
 if(t<cut)intercept(A,B,t);else salute(A,B,t);
 const shot=(eye,target,fov,tilt=0)=>aim(cam,eye,target,fov,tilt);
 const land=(a,d)=>1-(1-clamp((t-a)/d))**3;
 if(t<.875){
  let k=land(0,1.18),a=.96-.55*k;
  shot([sin(a)*(2+1.5*k),9.65-5.72*k,cos(a)*(2+1.5*k)],[0,1.05,0],53-12*k,-.13*(1-k))
 }else if(t<1.917){
  let k=s(.875,1.73,t);
  shot([-1.94+.22*k,.61+.43*k,1.09+1.81*k],[-.94+.45*k,1.27-.34*arc(1.12,1.97,t),A.position.z],46,-.09+.14*k)
 }else if(t<2.917){
  let k=land(1.917,.92);
  shot([-.08-.71*k,1.72,2.26-.37*k],[-.55,1.49,.02],36,.031-.062*k)
 }else if(t<4.208){
  let k=s(2.92,4.23,t);
  shot([3.5-.54*k,1.38-.66*k,1.65-1.59*k],[.04,1.05-.22*k,.67],48,-.095+.14*k)
 }else if(t<4.75){
  let k=s(4.23,4.75,t);
  shot([2.12+.31*k,.69+.32*k,1.3-.53*k],[.07,1.03+.26*k,.28+.39*k],45-5*k,.11-.2*k)
 }else if(t<5.375){
  let k=land(4.75,.82),z=1.0+1.27*s(4.78,5.38,t);
  shot([2.61+1.28*k,1.15-.046*k,1.5+.26*k],[.13,1.36-.19*k,z],42+4*k,-.095+.14*k);
  shake(cam,t,.039*(1-land(4.75,.23)))
 }else if(t<cut){
  let k=land(5.375,1.09);
  shot([1.58-1.73*k,.72+.84*k,6.3+.46*k],[-.09,.92-.27*k,2.32-.4*k],46,-.045+.05*k);
  shake(cam,t,.031*bump(5.49,5.55,5.85,t))
 }else if(t<8.42){
  let k=land(cut,1.46);
  shot([1.69-2.02*k,1.38-.32*k,4.92-.69*k],[-.38,1.04+.16*arc(7.24,7.99,t),0],38,.045-.08*k)
 }else{
  let k=land(8.42,1.68);
  shot([-1.38+1.19*k,.68+1.02*k,3.88-1.17*k],[-.38,1.18+.31*k,.05],41-6*k,-.06*(1-k))
 }
}
