import * as T from 'three'
import {actor as hero} from './lime.js'
import {actor as local} from './localcast.js'
function adapt(m,f){
 m.traverse(n=>{n.position.multiplyScalar(f);if(n.isMesh)n.geometry.scale(f,f,f)})
 for(let [k,q] of [[-1,'L'],[1,'R']]){
 for(let [a,b] of [['a','arm'],['e','elbow'],['l','leg'],['n','knee']])m[b+q]=m[a+k]
 }
 return m
}
function tile(g,color,x,y,z,w,h,d){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m
}
export function star(scene){
 let m=adapt(hero(scene),.06)
 m.cords=[m['lace-1'],m.lace1]
 for(let q of ['L','R']){
 let hand=m['hand'+q]=new T.Group()
 hand.position.y=-.306;m['elbow'+q].add(hand)
 }
 const gasp=new T.Group();m.head.add(gasp);gasp.position.set(0,.094,.251)
 tile(gasp,0x391517,0,0,0,.112,.088,.015)
 tile(gasp,0x9a3534,0,-.028,.01,.079,.02,.01)
 tile(gasp,0xffefe7,0,.029,.01,.089,.018,.01)
 m.act=({smile=0,open=.12,brow=0,lookX=0,lookY=0,blink=0,wide=0})=>{
  m.eyes.forEach((e,i)=>{
   e.pupil.position.set((i?-.011:.011)+.022*lookX,.011*lookY,.014)
   e.scale.y=Math.max(.045,(1+.13*wide)*(1-blink))
   let b=m.brows[i];b.rotation.z=(i?1:-1)*(-.045-.27*brow);b.position.y=.34+.018*brow
  })
  m.smile.visible=smile>.06;gasp.visible=!m.smile.visible
  m.smile.scale.set(.86+.15*smile,.38+.76*open,1)
  gasp.scale.set(1-.28*open,.18+.86*open,1)
 }
 return m
}
export function inhabit(scene,farmer=false){
 const m=adapt(local(scene,0),.06)
 if(farmer){
 tile(m.head,0xe4a846,0,.604,0,.706,.055,.667)
 tile(m.head,0xd6983a,0,.682,0,.495,.124,.46)
 tile(m.head,0x87512a,0,.66,0,.507,.042,.47)
 }
 return m
}
export function giant(scene){
 const m=adapt(local(scene,1),.091)
 m.L=m.armL;m.R=m.armR;m.l=m.legL;m.r=m.legR
 return m
}
