import {pose} from './src/moves.js'
import {MOODS} from './src/character.js'
let knot,lift,wide,mid,top,wheel,sky,clouds,deck=[],riders=[],cargo=[],day,night,blueTown,redTown
const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
export function build({THREE:T,scene,cast,cam}){
 const group=(p=scene)=>{let q=new T.Group();p.add(q);return q}
 for(const m of scene.children)if(m.isMesh)m.visible=false
 scene.fog=null;scene.traverse(o=>{if(o.isLight)o.castShadow=false})
 const mesh=(p,g,c,x,y,z)=>{let o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.7}));p.add(o);o.position.set(x,y,z);return o}
 const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0)
 const rod=(p,a,b,r,c)=>{let d=V(...b).sub(V(...a)),o=mesh(p,new T.CylinderGeometry(r,r,d.length(),10),c,...V(...a).lerp(V(...b),.5).toArray());o.quaternion.setFromUnitVectors(Y,d.normalize());return o}
 const hoop=(p,x,y,z,w,r,c)=>mesh(p,new T.TorusGeometry(w,r,9,48),c,x,y,z)
 let seed=761;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function field(dark){
  let el=document.createElement('canvas');el.width=1024;el.height=1536;let g=el.getContext('2d')
  let grad=g.createLinearGradient(0,0,0,1510)
  grad.addColorStop(0,dark?'#06103e':'#2382e2');grad.addColorStop(.6,dark?'#173885':'#bde5ff');grad.addColorStop(1,dark?'#253360':'#a7c8f0');g.fillStyle=grad;g.fillRect(0,0,1024,1536)
  if(dark){g.fillStyle='white';for(let i=0;i<380;i++)g.fillRect(rand()*1024,rand()*1000,2,2);g.beginPath();g.arc(194,218,59,0,7);g.fill()}
  for(let i=0;i<27;i++){
   let x=rand()*1100,y=rand()*1230
   for(let j=0;j<36;j++){
    let a=x+(rand()-.5)*240,b=y+rand()*48,r=22+rand()*55
    let gr=g.createRadialGradient(a,b,0,a,b,r);gr.addColorStop(0,dark?'#a5bfff0d':'#ffffff42');gr.addColorStop(1,'#ffffff00')
    g.fillStyle=gr;g.fillRect(a-r,b-r,2*r,2*r)
   }
  }
  let tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 day=field(false);night=field(true)
 let el=document.createElement('canvas');el.width=1024;el.height=1024
 let g=el.getContext('2d')
 for(let i=0;i<2400;i++){
  let x=rand()*1024,y=90+rand()*950,r=15+rand()*80
  let gr=g.createRadialGradient(x,y,0,x,y,r)
  gr.addColorStop(0,i%3?'#24304ddd':'#566987bb');gr.addColorStop(.78,'#252d5466');gr.addColorStop(1,'#1b2b4c00');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)
 }
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace
 clouds=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));scene.add(clouds)
 wide=group();mid=group();top=group()
 const rope=0xe4b26b,iron=0x333e59
 // Bake each background row from the skill's own rig in the hanging pose.
 const crowd=(parent,name,points)=>{
  const ch=cast[name];ch.setPose(pose('hang',0),0);ch.setFace(MOODS.relaxed);ch.root.updateMatrixWorld(true)
  const cube=new T.BoxGeometry(), m=new T.Matrix4()
  const head=(geometry,material,y,z)=>{
   const inst=new T.InstancedMesh(geometry,material,points.length)
   points.forEach(([x,h],i)=>inst.setMatrixAt(i,m.makeTranslation(x,y+h,z)))
   parent.add(inst)
  }
  head(new T.BoxGeometry(1.5,1.36,1.4),new T.MeshLambertMaterial({color:ch.spec.skin}),4.74,0)
  head(new T.BoxGeometry(1.65,.44,1.55),new T.MeshLambertMaterial({color:ch.spec.hair.color}),5.39,0)
  head(new T.PlaneGeometry(1.48,1.48),new T.MeshBasicMaterial({map:ch.faceT,alphaTest:.35}),4.74,.725)
  ch.root.traverse(o=>{
   if(o.parent===ch.head||!o.isMesh||!o.visible||!o.material.color||o.material.transparent)return
   o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,z=b.getSize(V())
   if(Math.max(z.x,z.y,z.z)<.47||Math.min(z.x,z.y,z.z)<.07||z.length()>5)return
   const inst=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:o.material.color}),points.length)
   const rel=o.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(...b.getCenter(V()).toArray())).scale(z)
   points.forEach(([x,y],i)=>{m.makeTranslation(x,y,0).multiply(rel);inst.setMatrixAt(i,m)})
   parent.add(inst)
  })
 }
 function grid(p,n,w,h,y,skip=[]){
  let a=[];for(let j=0;j<h;j++)for(let i=-w;i<=w;i++)if(!skip.includes(i+','+j))a.push([i*4.7,y+j*5.8])
  crowd(p,n,a)
 }
 wheel=group(wide);wheel.position.y=184
 for(let z of [-1,1])hoop(wheel,0,0,z,25,1.7,0x74442a)
 for(let i=0;i<14;i++)rod(wheel,[0,0,0],[25*Math.cos(i*Math.PI/7),25*Math.sin(i*Math.PI/7),0],1,i%2?0x193d75:0x9c3635)
 rod(wheel,[0,0,-4],[0,0,4],4,iron)
 for(let s of [-1,1]){
  const p=group(wide);if(s<0)redTown=p;else blueTown=p
  p.position.x=s*25;grid(p,s<0?'red':'blue',4,21,0)
  for(let j of [-1,1])rod(p,[0,132,0],[j*19,121,0],.43,rope)
  rod(p,[0,132,0],[0,210,0],.62,rope)
 }
 for(let i=0;i<14;i++)cargo.push(mesh(wide,new T.BoxGeometry(4,2,2),[0x924921,0xf0bb5a,0xe0542b][i%3],0,0,0))
 grid(mid,'blue',4,6,25,['0,0','0,1','-1,0','1,0','-2,0','-3,0','-4,0'])
 const left=group(mid);left.position.x=-14;grid(left,'red',1,8,25,['0,0'])
 for(let i of [-1,1]){
  let r=cast.blue.root.clone();mid.add(r);r.position.set(i*4.7,25,0);riders.push(r)
 }
 for(let i=-2;i<=2;i++){let r=cast.blue.root.clone();mid.add(r);r.position.set(i*4.7,19.2,0);deck.push(r)}
 knot=group(top);knot.position.set(-14,150,0)
 grid(knot,'red',3,10,-58)
 for(let s of [-1,1])rod(knot,[0,3,0],[s*14,-.1,0],.28,rope)
 rod(knot,[0,2,0],[0,75,0],.45,rope)
 for(let i=0;i<4;i++)hoop(knot,0,2.2+i*.55,0,.84,.38,rope).rotation.x=1.3
 lift=group(top);lift.position.y=150
 grid(lift,'blue',8,19,-110.2)
 rod(lift,[-2.7,5.76,0],[2.7,5.76,0],.23,0x81442a)
 for(let j of [-1,1]){
  for(let k=1;k<=5;k++)rod(lift,[j*.95,2,0],[j*k*4.7,-.25,0],.13,rope)
  for(let i=0;i<9;i++){let o=hoop(lift,j*(2.22+i*.37),6+i*.8,0,.48,.12,iron);o.rotation.y=i%2?1.1:0}
 }
 rod(lift,[0,12,0],[0,19,0],6,iron);rod(lift,[0,18,0],[0,88,0],1.4,rope)
 for(let i=0;i<16;i++)mesh(lift,new T.SphereGeometry(.28,8,8),0xa9a6a3,6*Math.cos(i*.3927),13,6*Math.sin(i*.3927))
}
export function frame(t,{scene,cam,cast}){
 const dark=t>=12.62&&t<15.57
 scene.background=dark?night:day
 wide.visible=t<5.3||t>=25.89;mid.visible=t>=5.3&&t<18.54;top.visible=!wide.visible&&!mid.visible
 for(let [n,c] of Object.entries(cast))c.root.visible=n==='pa'?top.visible&&t>=19.75:mid.visible
 knot.visible=t<19.75;lift.visible=t>=19.75
 wheel.rotation.z=.47*Math.sin(t*1.55)
 const dip=15*Math.sin((t-2.25)*1.8)
 blueTown.position.y=15-dip;redTown.position.y=15+dip
 cargo.forEach((o,i)=>{let u=(t-27.83)*.74-i*.09;o.visible=u>=0&&u<1;o.position.set((i%2?1:-1)*(26-30*u),121-100*u*u,5+i*.4);o.rotation.set(u*8,i,u*5)})
 deck.forEach((o,i)=>{let u=Math.max(0,t-5.32-.11*Math.abs(i-2));o.visible=t<6.84;o.position.set((i-2)*4.7,19.2-17*u*u,4*u);o.rotation.z=u*(i-1.6)*2.7})
 riders[0].visible=!dark
 if(dark){cast.gran.root.rotation.z=1.55*Math.sin(Math.PI*smooth(13.28,14.62,t));cast.red.root.visible=false}else cast.gran.root.rotation.z=0
 let h=.18+.038*Math.sin(t*2.9)
 if(t>=15.57&&t<18.54)h=.37+.25*Math.sin((t-16.18)*4)
 if(top.visible)h=.03; if(t<.7)h=.02+.19*t
 const d=mid.visible?5:18, height=2*d*Math.tan(cam.fov*Math.PI/360)
 clouds.quaternion.copy(cam.quaternion);clouds.scale.set(height*.85,height*.78,1)
 clouds.position.set(.026*Math.sin(t)*height,(h-.82)*height,-d).applyQuaternion(cam.quaternion).add(cam.position)
 clouds.material.opacity=dark?.86:.92
}
