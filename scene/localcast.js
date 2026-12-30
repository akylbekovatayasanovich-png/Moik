import * as T from 'three'
const S=64,unit=new T.BoxGeometry(1,1,1,3,3,3),ink=c=>new T.Color(c)
const maps=await Promise.all(["data:image/png;base64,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", "data:image/png;base64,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"].map(async u=>{const t=await new T.TextureLoader().loadAsync(u);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;return t}))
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
export function actor(s,i){
const m=group(s),g=i===1,v=i===0,b=m.body=group(m,0,g?16:12),h=m.head=group(b,0,g?16:12,g?1:0),C=new T.MeshStandardMaterial({map:maps[i],vertexColors:true,roughness:g?.46:.85,metalness:g?.16:0})
function P(p,x,y,z,w,a,d,u,t,W,H,D,row=0,n=H){add(p,0xffffff,x,y,z,w,a,d,skin(false,u,t,W,H,D,row,n),C,.114)}
const steel=0x8b9cb1,iron=0x364059,leather=0x51291d,leaf=0x638731,red=0x982739,brass=0xe39839
const bar=(p,c,x,y,z,w,a,d,r)=>{let o=group(p,x,y,z);o.rotation.z=r;B(o,c,0,0,0,w,a,d);return o}
P(b,0,6,0,g?10:8,12,g?6:4,16,16,8,12,4)
if(g)P(b,0,10.6,0,17,11,8,16,16,8,12,4)
P(h,0,g||v?5:4,0,8,g||v?10:8,8,0,0,8,8,8)
m.eyes=[];m.brows=[]
for(let k of A){
let l=m['l'+k]=group(m,k*(g?3:2),g?16:12),n=m['n'+k]=group(l,0,g?-8:-6),a=m['a'+k]=group(b,k*(g?10.72:6),g?13.6:10),e=m['e'+k]=group(a,0,g?-9:-4),x=k<0?0:16,y=k<0?16:48
let L=g?8:6,W=g?5.82:3.98
P(l,0,-L/2,0,W,L+.06,W,x,y,4,12,4,0,6)
P(n,0,-L/2,0,W,L+.11,W,x,y,4,12,4,6,6)
B(n,g?0x9b8a79:0x2c1b19,0,-L+.49,.28,W+.08,1,W+.58)
if(!g){B(n,leather,0,-2.05,0,4.06,.79,4.27);B(n,0x946242,0,-4.31,2.13,2.98,.36,.23)}
P(a,0,g?-3.3:-1,0,g?4.45:4,g?11.6:6.1,g?6:4,k<0?40:32,y,4,12,4,0,6)
P(e,0,g?-6:-3,0,g?4.54:4,g?12.1:6.1,g?6:4,k<0?40:32,y,4,12,4,6,6)
let Y=g||v?4.38:3.55
B(h,[0xb57855,0xdac6ae,0xac6745,0xf4ba91,0xc2805a][i],k*2,Y,4.04,2.34,1.86,.1)
let eye=group(h,k*2,Y,4.16);m.eyes.push(eye)
B(eye,g?0x300f19:milk,0,0,0,2.01,g?1.95:1.08,.2)
let f=eye.pupil=group(eye,k*(g?.44:-.41),g?-.36:0,.17)
B(f,[0x26703f,0xd10e37,0x543328,0x1c7165,0x32445d][i],0,0,0,1.04,1.1,.22)
B(f,g?0xff5355:milk,-.25,.26,.13,.28,.29,.07)
let brow=group(h,k*1.96,Y+(g?1.41:1),4.24);m.brows.push(brow)
B(brow,[0x402316,0x60493a,0x301816,0x672137,0x2b2023][i],0,0,0,g?4.05:v?3.94:2.42,g||v?.94:.46,.47)
if(i>=2){
B(b,leather,0,2.33,0,8.3,1.19,4.28)
B(b,gold,0,2.33,2.31,1.81,1.41,.37,metal);B(b,wood,0,2.33,2.54,.99,.66,.19)
B(e,i===4?iron:leather,0,-3.57,0,4.2,1.56,4.18)
B(e,i===4?steel:brass,0,-3.96,0,4.31,.32,4.28,metal)
B(a,i===3?0xe1b479:iron,0,-1.88,0,4.27,1,4.27)
}
if(g){
B(a,0xc6b59e,0,2.23,0,4.65,.83,6.2,metal)
B(e,0xab9583,0,-11.5,0,4.65,1.07,6.12)
for(let j=0;j<3;j++){
 B(e,j===1?0xc0b2a5:0xd8cbbb,0,-2-2.45*j,3.03,4.53,.78,.18)
 B(b,0xb3a89d,k*5.9,7.28+3*j,4.03,5,.63,.14)
 B(n,0xb0b7af,0,-1.5-2*j,2.96,5.73,.65,.12)
}
}
}
if(v||g){
B(h,g?0x98877d:0x90492c,0,g?1.43:1.73,5.08,2.11,4.05,2.33)
B(h,g?0xb2a095:0xae613f,0,2.43,6.26,1.85,1.84,.13)
for(let k of A)B(h,g?0xb8a18a:0x965537,k*2,3.28,4.1,2,.77,.2)
}
if(v){
P(b,0,-1,0,8.58,10,4.73,16,16,8,12,4)
B(b,0x4f2a1b,0,-5.8,0,8.7,1,4.85)
B(b,0x341e17,0,2.56,0,8.8,1.45,5)
B(b,0xa67442,0,2.56,2.61,2,1.46,.22,metal);B(b,wood,0,2.56,2.78,1.28,.86,.16)
for(let k of A){
let a=m['a'+k];a.rotation.x=-.72;m['e'+k].rotation.x=-1.02
m['e'+k].visible=false
P(b,k*3,6.24,4.09,6,4.05,4.26,40,16,4,12,4,0,6)
B(b,0x542b1c,k*1.15,6.24,4.09,.67,4.18,4.37)
bar(b,0x522d20,k*2.42,10.78,2.14,1.44,4,.48,-k*.75)
B(b,0x5e3221,k*3.84,-1,2.39,.54,7,.12)
}
}
if(g){
B(h,0xbbbfc1,0,9.64,0,8.14,.94,8.16,metal)
for(let [p,x,y,z,len] of [[b,-4.5,15.74,4.3,11],[b,-1,6,3.25,6],[m['l-1'],.15,0,3.11,8],[m.a1,-.74,2,3.25,5],[m['n-1'],.6,-.23,3.06,4]]){
for(let j=0;j<len;j++){
 let u=x+Math.round(Math.sin(j*.83))
 B(p,j%2?leaf:0x42652a,u,y-j,z,.99,1.05,.27)
 if(j%3===0)B(p,0x95aa36,u-.96,y-j,z,.98,.99,.29)
 if(j%6===2)B(p,0xffca18,u+.97,y-j,z,.89,.84,.32)
}}
B(b,0x8c7d72,0,5.5,0,10.4,1.14,6.34)
}
return packed(m)}
