import * as T from 'three'
const S=64,unit=new T.BoxGeometry(1,1,1,3,3,3),ink=c=>new T.Color(c)
const maps=await Promise.all(["data:image/png;base64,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"].map(async u=>{const t=await new T.TextureLoader().loadAsync(u);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;return t}))
function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
// Geometry and skin mapping adapted from the supplied skill reference/three/cast.js
const bare=[63,63,1,1];
// The classic net in Three.js cube face order. A row offset splits an elbow
// or knee without changing the UVs the artist painted over that joint.
function skin(g,x,y,w,h,d,row=0,length=h) {
  x+=g?64:0;
  let v=y+d+row;
  return [[x+d+w,v,d,length],[x,v,d,length],[x+d,y,w,d],[x+d+w,y,w,d],[x+d,v,w,length],[x+2*d+w,v,w,length]];
}
function add(parent,color,x,y,z,w,h,d,tex=bare,m=plain,bevel=.092) {
  const book=parent._book??=new Map();
  if(!book.has(m))book.set(m,{p:[],n:[],u:[],c:[],i:[]});
  const dst=book.get(m), start=dst.p.length/3, col=ink(color);
  const pos=unit.attributes.position.array;
  const b=Math.min(w*.2,h*.2,d*.2,bevel);
  for(let i=0;i<pos.length;i+=3) {
    let a=pos[i],e=pos[i+1],f=pos[i+2], side=Math.floor(i/48);
    const na=Math.abs(a)>.4?Math.sign(a):0,nb=Math.abs(e)>.4?Math.sign(e):0,nc=Math.abs(f)>.4?Math.sign(f):0;
    const k=1/Math.sqrt(na*na+nb*nb+nc*nc);
    let dx=Math.sign(a)*(w*.5-b)+na*k*b,dy=Math.sign(e)*(h*.5-b)+nb*k*b,dz=Math.sign(f)*(d*.5-b)+nc*k*b;
    dst.p.push(x+dx,y+dy,z+dz);
    dst.n.push(na*k,nb*k,nc*k);
    let [u,v,sx,sy]=Array.isArray(tex[0])?tex[side]:tex;
    const pu=(side===0?-dz/d:side===1?dz/d:side===5?-dx/w:dx/w)+.5;
    const pv=(side===2?dz/d:side===3?-dz/d:-dy/h)+.5;
    dst.u.push((u+.012+pu*(sx-.024))/S,(v+.012+pv*(sy-.024))/S);
    const aoc=.954+.092*dy/h;
    dst.c.push(col.r*aoc,col.g*aoc,col.b*aoc);
  }
  for(const i of unit.index.array)dst.i.push(i+start);
}
function packed(root) {
  root.traverse(g=>{
    if(!g._book)return;
    for(let [m,{p,n,c,u,i}] of g._book) {
      let geom=new T.BufferGeometry();
      for(let [name,a,k] of [['position',p,3],['normal',n,3],['color',c,3],['uv',u,2]])
        geom.setAttribute(name,new T.Float32BufferAttribute(a,k));
      geom.setIndex(i);
      const mesh=new T.Mesh(geom,m);
      mesh.receiveShadow=mesh.castShadow=!m.isMeshBasicMaterial;
      g.add(mesh);
    }
    delete g._book;
  });
  return root;
}
const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.76}),metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.34})
const B=(p,c,x,y,z,w,h,d,m=plain)=>add(p,c,x,y,z,w,h,d,bare,m)
const gold=0xf9bc52,inked=0x130f18,wood=0x4a291b,A=[-1,1],milk=0xfff3db
function flare(o,color,size){let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);for(let [j,a] of [[0,1],[.14,.62],[.42,.22],[1,0]])g.addColorStop(j,'rgba(255,255,255,'+a+')');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);let f=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));f.scale.set(size,size,1);o.add(f);return f}
export function actor(s){return lime(s)}
function lime(s){
const m=group(s),b=m.body=group(m,0,12),h=m.head=group(b,0,12),cloth=new T.MeshStandardMaterial({map:maps[0],vertexColors:true}),dark=0x201633,green=0x45ac08,light=0x94ef16,forest=0x1d6614,skinTone=0xffb671,espresso=0x33160e,brown=0x66270e
function part(p,x,y,z,w,H,d,u,v,W,D,row=0,n=12){add(p,0xffffff,x,y,z,w,H,d,skin(false,u,v,W,12,D,row,n),cloth,.125)}
function strip(p,c,x,y,z,w,a,d,rot){let o=group(p,x,y,z);o.rotation.z=rot;B(o,c,0,0,0,w,a,d);return o}
part(b,0,6,0,8,12,4,16,16,8,4)
B(b,forest,0,.62,0,8.2,1.28,4.24)
B(b,0x469f09,0,3.14,2.12,6.36,2.68,.4)
B(b,0x5abc0a,0,4.69,2.12,4.14,.63,.4)
B(b,forest,0,10.64,-2.25,9.51,4.57,3.66)
B(b,green,0,11.9,-2.54,9.83,2.55,3.99)
B(b,light,0,12.85,-2.5,9.95,.6,4.05)
B(b,dark,0,11,2,3.3,2,.35)
B(h,skinTone,0,4,0,8.17,8,8.1)
B(h,brown,0,5.5,-2.41,8.56,5.75,3.72)
B(h,espresso,0,6.95,0,8.7,2.47,8.68)
m.eyes=[];m.brows=[]
for(let k of A){
const a=m['a'+k]=group(b,6*k,10),e=m['e'+k]=group(a,0,-4),l=m['l'+k]=group(m,k*2,12),n=m['n'+k]=group(l,0,-6),y=k<0?16:48,x=k<0?40:32
part(a,0,-1,0,4,6.12,4,x,y,4,4,0,6)
part(e,0,-3,0,4,6.1,4,x,y,4,4,6,6)
B(e,forest,0,-3.64,0,4.12,1.11,4.12);B(e,light,0,-3.26,0,4.19,.33,4.2)
B(e,skinTone,0,-5.06,0,4.045,2.15,4.11)
B(a,0x62cb0a,0,1.17,0,4.12,1.77,4.2)
B(a,0x278509,0,-1.54,0,4.19,.7,4.14)
part(l,0,-3,0,3.99,6.11,4,k<0?0:16,y,4,4,0,6)
part(n,0,-3,0,3.99,6.1,4,k<0?0:16,y,4,4,6,6)
B(n,0x181b2a,0,-4.32,.28,4,2.97,4.65)
B(n,milk,0,-5.59,.33,4.04,.84,4.83)
B(n,green,0,-3.35,.24,4.04,.68,4.57)
B(n,light,0,-4.55,2.64,3.19,.41,.21)
strip(b,forest,k*2.95,10.94,.21,5.34,2.18,4.48,k*.41)
strip(b,0x6bce0a,k*2.95,11.48,.21,5.5,1.54,4.74,k*.41)
strip(b,light,k*2.95,12.09,.24,5.59,.4,4.89,k*.41)
strip(b,forest,k*2.69,3.57,2.39,.31,1.75,.15,k*.56)
let lace=m['lace'+k]=group(b,k*1.89,10.47,2.81)
B(lace,milk,0,-1.79,0,.45,3.91,.47);B(lace,0xbbb6af,0,-3.75,0,.5,.63,.51,metal)
B(h,0xf7a058,k*4.12,3.48,.8,.59,1.98,1.43)
B(h,brown,k*4.09,5.76,.67,.61,3.75,6.58)
B(h,espresso,k*3.9,4.77,3.57,.72,2.3,1.14)
B(h,0xff9050,k*3,2.81,4.08,1.25,.46,.12)
let eye=group(h,k*1.99,4.13,4.09);m.eyes.push(eye)
B(eye,0x331323,0,.06,0,2.53,1.96,.23)
B(eye,0xfffaf6,0,-.04,.095,2.34,1.79,.22)
let pupil=eye.pupil=group(eye,-k*.18,0,.23)
B(pupil,0x31120d,0,-.05,0,1.26,1.74,.19)
B(pupil,0xb55416,0,-.62,.1,1.15,.58,.15)
B(pupil,0x200d09,0,.09,.2,.74,1.16,.12)
B(pupil,0xffffff,.25,.46,.34,.41,.43,.13);B(pupil,milk,.42,.09,.32,.16,.16,.12)
let brow=group(h,k*2,5.68,4.32);m.brows.push(brow);B(brow,espresso,0,0,0,2.45,.45,.47)
}
let smile=m.smile=group(h,0,2.35,4.11)
B(smile,0x451116,0,-.32,0,3.18,.98,.22);B(smile,0x501215,0,-.87,0,2.65,.64,.2)
B(smile,0x541622,0,-1.17,0,1.76,.39,.23);B(smile,0xfe5243,0,-.92,.15,1.96,.54,.16)
B(smile,milk,0,-.07,.16,2.8,.45,.21)
for(let k of A)strip(smile,0x441216,k*1.58,-.02,0,.31,.6,.25,-k*.36)
m.fringe=group(h,0,7.18,4.16)
for(let [x,y,w,a,rot,z,col] of [[-3.37,.8,3.17,1.75,.34,-1,0x742b0c],[-1.1,1,3.89,1.92,.13,-.36,0x993e14],[1.47,.91,3.49,2.36,-.32,-.5,0x672409],[3.09,.08,2.66,2.07,-.51,-.06,0x88320f],[-2.49,.08,3.7,1.59,.32,.15,0xa43c0d],[-.72,-.3,2.2,1.65,-.17,.46,0x632006],[.11,-.87,.89,2.02,-.19,.84,0x642009],[1.01,.14,2.84,1.44,.49,1,0x8f320d]]){
let o=strip(m.fringe,col,x,y,z,w,a,1.73,rot);B(o,0xff9739,0,a*.44,.66,w*.89,.16,.46)}
for(let k of A)for(let j=0;j<3;j++)strip(h,j===1?0x8b340e:brown,k*4.06,6.6-j*.75,2-j*1.85,1.55,2.43,2.57,k*(.25+j*.14))
B(h,0x732507,0,8.16,-.1,7.56,1.29,7.58)
strip(h,0x8c320b,1.44,8.97,1.22,3.8,1.13,4.26,.28)
return packed(m)}

export function sculpt(p,c,x,y,z,w,h,d){
 const g=group(p,x,y,z)
 add(g,c,0,0,0,w,h,d,bare,plain,.008)
 return packed(g)
}
