import * as T from 'three'
const S=64,unit=new T.BoxGeometry(1,1,1,3,3,3),ink=c=>new T.Color(c)
const maps=await Promise.all(["data:image/png;base64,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", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAOEUlEQVR4nO2by6tl21XGf3PMx1pr732qzr3EVgT7saH4F2hDoiCkYeyoGNCOIaQbkYiKiA3BYENNUxAiBASJNkSwYdOeNmyKj6Ag4XJzz2Ovx3yMYWOu2nWNUKeKU0kpngFFUaf2WXvNMcf4xpjj+6bjAfvTr3zJnHPE4AnBI06orRGC5+buTAyB02HkvKzEEAje07ShapgZn/3i77iHvuNdmjz0gS0XUgyoGVsuiDhSDGBQa2MaU/+gQYqBZdtQNVQVM/tuv/+j7UEHpBgBaE0Zh0RrynnZMDNEhFobZhCCR80I3uOcQ0SIMXzXF/BYe9ABIXhyqYxDQpxjy4Uhhks0iHOAoWrMy8aQIt73xedSvwdLeJw96IBa22Xnm/Y/3gsheGptNFXWLdNUicFTWyPngpnRmn4v1vAoe9ABaoqq4sUhTvY8z3gvqCq6p0IInlIbXoQYI+Iczv2vxj8AHkzS4D0pBtatwL6gaUiUj0VGipHghewcHfaMXBrBP+jfd24PvqGIQ+0lqqsZZv3nW65cHSdqrZd8F+dY1oxzjv8DRQD3ta98yYIIuVZqbagZx2nAOUfOldIaAMdpoNa2L8wIIZBLAaOniBdKbRymAayXz6aKGRjGOCQc9OeWekmfX/rV33+neRLGFIkhIFmYniXu5xWAMSUO08gHH97w7HQgxXDZ+ZfobogTnDhMlWkc8F5Y1sw4JjB6NchlL4ueZc28//yEGd2B79hC8J553QjBcz+vDKnX/a0UXHGX0DeDdcsX9B9SpAApBRwg0n+v1raXRnplwC7N0nnp3zOvGwAi7x4jwpYLwQtDjGhTSq2oGiJ9EcfDxG//7tdIIaCqOOf6wrzn87/8GVSNEDzTkDjPK2nvA4aUUFNyqZTaCN5zdZxorafLeV4vjnqXJoc9382MGAPatO+YwTBEVJW//+a/8rM/8mv85pc/x5d/5ef4qU99gb/7539iHBKnw0itHScO04CIY0gRo7fO2pTDOLDlwt15QcQxrxsvvvddm/vGV3/dmuoFoER6fa9Nqa3v3mka9zzvVQCg1MayblwdD5ee4EXH2HbgHFIkl0rwvqcRYGYXh3sRPvP533qnXpAXLx9jwIB53TCMGPvJT9VwIpc+IMaAiHS0B7y4fkoUh6PnfdhPjuvWQc4wnLgdQAvBe4L3lPruW+Xw4c0drSk39zNjSpRaOV/A0PYmKKOq3J+XfsLbj8dx7wqXmzu893gv5NpQVVIMNFXECS/OCt4Ly5b7adGMbXv3VeB/hN9P/vDnTK2h2ihtI4Zxj4SGmfI3//j1V4bsT3z/L5o4T5KR5EfMlLneA4aiRJeIfkCt4RDCXj3UlNwW/uKbf/TK5//4J3/BBj8xyIG53eFwREn7sxJ/9i+/90Yp9T/q0LzdUlsGHM4JYzwQJaKmeB8ffGCQxFV8j2YVM+O+3jCFI1EG1CqGkdtKlBFDOZcb1nqmakZpDz5/8AcO4RmbzgjC4Ceq5v2585usvb/vd/5AxDOECRHPtizkslC14py77NarLLeFZpXJH1naHVfxPbY2UzT3DlISwUWqbuS2cghXwI4T9vDm5baQZMTMqFbwFhj8EcOo9rADH3SAaiO3jeRGDulECgOuboiTPZ9fbWM4MsiBc/0I7yJz7WEqzjOFE1U31FWiDBjG2maCRKrm13rhKVwhzjP4iVYrTSuVzDFcs9r5jR3gPv1DP2+qjWatj7VCr89LvmeIB0rd8NL9FHzivN0wxgNux4Xp9n1KW0l+wjAEIetClJGf+eLIVipf/4Nvk/xI1cIUTiz1nsFPrG3Gu8DgD9yXbwMgzgPG5K/YdCbKiHe9jK7tvOd8f8e53jGFE2s9X37XMIKLl3//5Te/+sqwCtEn1nZGEMR71BpjOFAkkevKlE7Ulgm+t7NTPBF8pLSNMR4YZEStdlBzQtaVJBNqjd/42z8nHiKfip9mbWcUZWsLh3CFd4GqBUWpujGFE0mmPnTdoyHKQJJebhsV5wTMurNNAUeSEfXK5E+s7Z4oI9UyUQaaPlxmJdeVFEaGOBF8pLbKebtjSkdUezWordBaYc0zVQtrOaPapz3netubGhcILmIoXkI/JOHAwLvIKb4HOwaIC91RfmLypx0gG0U3zuWGohnvIk0r4jxzvWNrM8fwDEMRXI+2vZPs4KoM/oB3ATVlrnevlQIyxgNrmSlt271q+y5UYhgobWOIEzEMnMbnAIzxeDnInOI1yY80qxRd8S7sQNhw3tFK2yuCdhzwR4puvWy52P8Pw+/OG/xElIFzventdJsZ/QFxgbXNJJmY2z1VM1FG1BqH8IyqZe8yBQcdKHl4JCdbWRDn8RIR53sembHVBdXGYegoPef7nl++l8SmtXeO9RbZ89i7iJkx+hNTOF3G4kEiRTNBIms7U3Qj69I7A6s4XgJskMjWziQZSDLiEMAxyESUxNLucbwYt/XIW9tM1hVxnqXe4RCSjGTdHnZACiPevzjS+r6zDqJPGEapG9EPnIbnbGUhSiTXlegTqnUP1YKZEmXoL9Hu+86qYc24K98m68rWlu4IF7mK77O2DnJFV9SUJBNtf2bRjFoj+bGDnxO2Nve5pB8BR9VCs4p3nmN4RtZeIr0ElIY8PPBCnHO98XGOUjdqK/8N9UUCTSu5rgQfyS2TwtjZH1OCi5cU2NqZrAvBRdQaPnkkCYNMHMPzHmkuMIUTaoogqPUK1Kx+LLf757wEivaziVovnaPvqD/6A6M/Uq0gLtCsXZwfXMK7QNwB9JUOuN9uCZJ6qdlDPPpE9AnMOgDujdALqy33CDGlWSW3lWod0aOMZF0A0KJoUZIf2dpMcIFmlaXdI04Y/OEClmoNRVnamSiJMRwRuiOu4ntEGahaen77ifvyEXO7I7hIcLGnBY6r+B5Zl/7M18CAMMbDy5wyI9eNppUg8YK04gQvgbyXvqYFv3eFPRwhWgIcW5uZwjVqFZ88ptbLmoMkE8ElmhWqFdZ6Jvlx33FPbiuD9PBe6h2H8AyAc73hEJ4TZWCutzxPnwA/kZgAt5feAdvTYvAH9sP3ww64/uR/UGplSJF1yxzVdi6gT4Kvn50woJRKbA1T4zgk5nXlEALLhwfUGqd4TdXM0u77gyWi9cUOOMYd/Xuq9AgxFIcw+iNzvb2AZdHcOz3rZfAQnmGme6/RGyAvgbXOXA/fB2p7EwTFNsSMZoXoXiMFnOuDi9Z2MtO9nNWpGbU1aqm01kghcDxMOOeYhoHWemnr6D6jaG9yJLK03p2ZGkEiS71DTVlb3/XeKwSyLmxtZvATRh/KTOGKvDvrXG4wU5Z219PCeU7xeseSI0UzaztTrbC1M8H1SuNdvGDZKx2wlcrN3Znb+zMiQs6FUiq1Na4OfYZn9EHH7Xlm3TbmdWXeNgwux9q6H3aWegas7/hSMDXmetv7AhxqlaXe0bQSJV12ue/8hjhP1Yx3nnO9JWvHFzPjXG5o1rjJH1y6xaqZZv3oXrXwUf5WH73ryrncPOiAJ3uyJ3uyJ3uyJ3uyJ3uyJ3uyJ3uyJ/v/Z29dnvKjn/ppiz51MlU8akptheAj4oS/+oc/eeV3fuYHvmCDTJzrbZ82ayHKQNZO0H7j3/7wrb7zW9epGcaYjp0n3IlVLx7MXuv+wNrObLpyjM87E+Sny3T3dcbcb2pv3QHJD2xl3udxhsO9pKxeg17v7HDnHKErR4pmDuGKqm9fUvPWbzSI+IuWoLTMECbG2MfUrxMBgxwY/NQlM7pcnnVfPnotgcab2qPz6cd+8LNmZgxxYisLYEzpCrCd3RW2siDSOcfoE1tdSGHsfMSHw87w9OHmi6jpw9HC4Ce2tpD8xFr7yP0Ur1nbmWaNv/73P37UGh4dAVfjNQClFa7Ga0rLF65wqyuHdMXV9B6wh3PLRD8wxiOlZY77YqAzup0ik84z0slN7wJJBpqUXQpTAMdxJ04eY4/GgFw3SssXdnfJ9xeWOfqEl0DTBjiWfMY7T/Cd++844Qiuq7z6mLxQLWPovtAuvKp7NTjFa9Qakz+9lZR4tANK28h1YynnC8ipaef8Je6hr5y3W4IE1h0g1RpNC+vOE3adUGHyJ0Z/3LmGstPj3QlRUidRpHOKLximx9ijHRD9gAPCvijDdp2RdMGFGc26xjCFkSkdMVO8+J4u1vCuaxOq5a78cpFmhSBdSVJ0BYylnS9Aeq43JJke+/qPd0DTCs7toV474pvuihDpvL8fOI7PWcqZpp3Grq0SfWL0B5pVHI5jeE5wkbneUrSgpjvj+z5qjWHHiLWduYrvs+mb6wK/Kw4Y4wF2erqHtzGEaceHjbXMF1FFritzvieFXWu8S2PczvIW3XbGuAugjvH5Re9TrWsXLk2SjI99/cc7IPiuGOmCFdtLXcQ5hxO50Oy19R2NPpHCwFJmtrIy1xtyWzEgt/UiqOxK0he9g12kO51/3KW39vhreY92gJmRwshWl67oaJ00PW+3lypgpkzpuEvypZfBMDHGicEfL+g/+AOjP5B1JUiX5RXd8K7rkoK8/Ltf4HpzZeh32qP7gOtP/idmxlUIlPotdFk5PTsRt0IuhdPxwAlQ/QDvPeuWuzTfunq83HyCrJmmmbgv+hSv2VpnmasVBpmY293HtMHlwgA/1h4dAV4Eg/0ypb/cLRRxTOOw3w5TQgyXu0kxePolDXeRsnSVSJfWLvUOcZ6tLQwyESRy8Fe7HK5fySsfc9hj7NERUFq7iCa3nDkdJtYts+XCOCQQYd0yQ7L9rmFmXtdddiPclg/wLiCOy46q2R76gWaFpdxddl13THjRLj/W/gv919jLq50M4wAAAABJRU5ErkJggg==", "data:image/png;base64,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", "data:image/png;base64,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", "data:image/png;base64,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"].map(async u=>{const t=await new T.TextureLoader().loadAsync(u);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;return t}))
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
const m=group(s),b=m.body=group(m,0,12),h=m.head=group(b,0,12),witch=i===1,shade=i===2,alex=i===3,w=alex?3:4
let cloth=new T.MeshStandardMaterial({map:maps[i],vertexColors:true,roughness:.83})
function part(p,x,y,z,W,H,D,u,v,iw,ih,id,offset=0,n=ih){add(p,0xffffff,x,y,z,W,H,D,skin(false,u,v,iw,ih,id,offset,n),cloth,.125)}
part(b,0,6,0,8,12,4,16,16,8,12,4)
part(h,0,witch?5:4,0,8,witch?10:8,8,0,0,8,8,8)
m.eyes=[];m.brows=[]
for(let k of A){
let l=m['l'+k]=group(m,k*2,12),n=m['n'+k]=group(l,0,-6),a=m['a'+k]=group(b,k*(4+w/2),10),e=m['e'+k]=group(a,0,-4),x=k<0?0:16,y=k<0?16:48
part(l,0,-3,0,3.99,6.12,4,x,y,4,12,4,0,6);part(n,0,-3,0,3.99,6.1,4,x,y,4,12,4,6,6)
let boot=[0x211924,0x534443,0x211b24,0x4b4039,0x4d4956][i]
B(n,boot,0,-5,.26,4,1.98,4.57);B(n,inked,0,-5.8,.28,4.02,.44,4.63)
if(!shade){B(n,boot,0,i===0?-2.1:-.57,0,4.04,.68,4.26);B(n,0x92725b,0,-4.72,2.57,2.64,.22,.18)}
else B(n,0xd2cfc5,k*.8,-4.3,2.1,1,1.56,.28)
if(!witch){
part(a,0,-1,0,w,6.12,4,k<0?40:32,y,w,12,4,0,6);part(e,0,-3,0,w,6.1,4,k<0?40:32,y,w,12,4,6,6)
let sleeve=[0x663622,0,0xf5efdf,0x718444,0x008986][i]
B(a,sleeve,0,i===0?-.44: -1.54,0,w+.12,.61,4.16)
if(i===0)for(let j=0;j<2;j++)B(a,j?0x7b4329:0x522e21,j*2-1,-.84,2.04,1.06,j?1.5:.86,.24)
if(shade){B(e,0xb0a99f,0,-3.6,0,4.26,1,4.26);B(e,0xefe5d8,0,-3.37,0,4.31,.38,4.32);B(a,0xeee6d9,0,1.66,0,4.48,.96,4.57)}
}
let eye=group(h,k*[2.5,2,1.8,2,2][i],[5.5,3.4,3.5,3.5,3.5][i],shade?4.28:4.16);m.eyes.push(eye)
if(shade||i===4){B(eye,0,0,0,0,shade?1.26:2.08,.96,.16,new T.MeshBasicMaterial({color:shade?0xffefea:0xffffff}));flare(group(eye,0,0,.24),shade?0xff182c:0xbafaff,shade?5.4:3.2)}
else{
B(h,[0xe3a181,0xa68b73,0,0xffd7ab][i],k*(i===0?2.5:2),eye.position.y,4.045,i===0?1.25:2.14,1.58,.11)
B(eye,i?white:inked,0,0,0,i?2:1.02,1.06,.13)
if(i){let pupil=eye.pupil=group(eye,-k*.39,0,.12);B(pupil,alex?0x165a34:0x633c67,0,0,0,1.04,1.12,.18);B(pupil,white,-.25,.29,.11,.31,.31,.08)}
}
if(alex||witch||i===4){let q=group(h,k*1.99,witch?4.61:4.44,4.25);m.brows.push(q);B(q,witch?0x382a1f:alex?0x9e4119:0x412215,0,0,0,witch?4.01:2.22,witch?.87:.34,.28)}
}
if(i===0){
B(h,inked,0,3.5,4.18,4.1,1.06,.38);B(h,inked,0,1.42,4.15,6,3.02,.35)
B(h,white,0,2.52,4.42,3.92,.96,.25)
for(let x=-2;x<=2;x++)B(h,x%2?0x211720:inked,x,.39-.35*(2-Math.abs(x)),4.34,1.04,1.96,.55)
for(let x=-3;x<=3;x++)B(b,x%2?0x83472a:0x623420,x,1.32+Math.sin(x*4)*.42,2,1.02,1.6,.4)
B(b,0x622f1b,0,1.55,0,8.17,1.14,4.36);B(b,0xba8546,0,1.5,2.27,1.94,1.3,.3,metal);B(b,wood,0,1.5,2.47,1,.58,.22)
}
if(witch){
B(h,0x85543d,0,1.15,5,2.14,4.12,2.3);B(h,0x644032,-.69,.21,6.2,.5,.48,.26)
B(h,0x1b1522,0,10.47,0,11.65,1.26,11.65);B(h,0x342539,0,11,0,11.36,.3,11.4)
let hat=group(h,0,11);hat.rotation.z=-.1
for(let [x,y,w,a] of [[0,1.7,7.7,3.6],[.67,4.56,5,2.88],[1.5,6.5,3,1.65],[2.44,7.66,1.48,.91]])B(hat,0x241c2c,x,y,0,w,a,w)
B(hat,0x483044,0,1.38,0,7.94,1.26,7.94);B(hat,0xbb8347,0,1.38,4.07,2.36,1.95,.37,metal);B(hat,0x148252,0,1.4,4.41,1.57,1.33,.46);B(hat,0x68e2a1,-.27,1.66,4.67,.6,.41,.1)
B(b,0x472062,0,-2,0,8.37,8,4.66);B(b,0x312039,0,-5.54,0,8.6,1.04,4.86);B(b,0x315127,0,-2,2.4,1.8,8,.27)
for(let k of A){
B(b,0x743494,k*1.23,-1.36,2.45,.44,8,.31)
B(b,0x351647,k*3.1,11,0,2.65,2.4,5)
let a=m['a'+k];a.rotation.x=-.69;B(a,0x562475,0,-1.77,0,4.15,7.73,4.16)
B(b,k===1?0x532278:0x64298a,k*3,6.16,4.1,6,3.94,4.27)
B(b,0x39174f,k*1.1,6.16,4.16,.55,4.08,4.4)
}
}
if(shade){
B(h,0x15101a,0,3.9,4.04,6.36,6.49,.27)
for(let k of A){
B(h,0xd7cfc3,k*3.7,4,0,1.12,8.38,8.9)
for(let j=0;j<3;j++)B(h,[0xc0baaf,0xe0dbd2,0xf7f0de][j],k*(2.76-j*.51),5.5+j,4.43,1.55+j,1.1,.91)
B(h,0xe6ded1,k*2.67,1,4.33,1.94,2.2,.76)
B(b,0xeae4d8,k*2.99,10.95,0,2.46,2.16,5.17)
B(b,0xc8c2ba,k*1.99,7.91,2.15,.64,4.5,.5)
}
B(h,0xeee8db,0,8,0,8.51,.84,9.19)
B(b,inked,0,11,2.19,3.11,2.1,.5);B(b,inked,0,9.42,2.25,1.04,1.5,.4)
}
if(alex||i===4){
let hair=alex?0xe17b24:0x321c14
B(h,hair,0,7.35,0,8.31,1.73,8.3);B(h,hair,0,4,-3.77,8.24,7.68,1.1)
for(let k of A)B(h,hair,k*3.86,5.27,-1,.58,3.3,6.2)
if(alex){
for(let [x,y,w] of [[-2.5,5.3,3.2],[-.44,5.84,1.11],[3.47,5.76,1.2]])B(h,0xf0902e,x,y,4.19,w,2.45,.58)
for(let j=0;j<4;j++)B(b,j%2?0xcf621c:0xe98628,2.6-j*.28,11.36-j*1.28,2.29,2.25-.34*j,1.66,1)
B(b,0x253f21,0,1.65,0,8.25,1.07,4.38);B(b,0xc19753,0,1.6,2.3,1.54,1.2,.27,metal);B(b,0x432b1c,0,1.6,2.48,.82,.61,.16)
B(h,0xd37f6b,0,1.45,4.18,1.91,.56,.32)
}else{
B(h,0x763b29,0,2.5,4.16,2.05,.91,.4)
for(let k of A)B(h,0x472116,k*1.51,1.11,4.12,1.03,1.85,.3)
B(h,0x43251b,0,.53,4.13,3.5,1,.34)
for(let j=0;j<3;j++)B(b,0x009d9e,1.48+j,1-j*.48,2,1,1.69,.3)
}}
return packed(m)}
const white=0xfffbf8


function sculpt(p,c,x,y,z,w,h,d){
 const g=group(p,x,y,z)
 add(g,c,0,0,0,w,h,d,bare,plain,.008)
 return packed(g)
}
function pal(p,town=false){
 const box=sculpt
 const f=group(p),body=f.body=group(f,0,.72),head=f.head=group(body,0,.71);
 const coat=town?0x72402a:0x02bec2;
 box(body,coat,0,.353,0,.51,.712,.31);
 box(body,0x182444,0,.094,0,.535,.104,.34);
 box(body,0xffac20,0,.089,.185,.147,.105,.027);
 if(town)box(body,0xf3bf67,0,.66,0,.56,.14,.398);
 if(town)box(body,0xff7320,.157,.494,.165,.105,.239,.04);
 if(town){
  box(head,0xb67a53,0,.327,0,.596,.733,.54);
  box(head,0x45271d,0,.365,.282,.561,.082,.046);
  box(head,0x995b43,0,.118,.37,.145,.314,.219);
  box(head,0xc98b64,0,.167,.482,.141,.146,.016);
  box(body,coat,0,.139,0,.59,1.062,.404);
  box(body,0x502d24,0,-.369,0,.603,.092,.419);
  box(body,0xc7873a,0,.153,.218,.094,.102,.024);
  box(body,0x543327,0,.346,.264,.745,.225,.245);
  box(body,0xb57c5b,0,.369,.391,.213,.154,.032);
  if(town===2){box(head,0xe9b24d,0,.666,0,.874,.074,.79);box(head,0xc78a34,0,.75,0,.616,.14,.59)}
 }else{
  // Eight-pixel face layout from the supplied Noob reference.
  const u=.077,skinTone=0xc98769;
  box(head,skinTone,0,.274,0,8*u,8*u,8*u);
  box(head,0x311b10,0,.56,0,.65,.116,.65);
  box(head,0x402714,0,.422,-.269,.617,.224,.091);
  for(let q of [-1,1])box(head,0x422810,q*.306,.477,-.12,.011,.085,.367);
  for(let j=0;j<8;j++){
   box(head,[0x512c18,0x381f13,0x462512][j%3],(j-3.5)*u,.565,.307,u,.093+.022*cos(j*3),.051)
   box(head,0x492719,(j-3.5)*u,.62,0,u,.018+.012*sin(j),.592)
  }
  for(let a of [-1,1]){
   box(head,0xdb835d,a*.31,.269,0,.056,.127,.103)
   box(head,0xd77451,a*.222,.291,.31,.112,.056,.016)
   box(body,0x037b89,a*.16,.632,.161,.085,.114,.026)
   box(body,0x3ce0cf,a*.204,.695,0,.101,.063,.334)
   box(body,0x352534,a*.148,.091,.176,.039,.127,.019)
  }
  box(body,0xffde45,0,.09,.201,.128,.087,.017)
  box(body,0x85431b,0,.09,.213,.074,.043,.013)
  f.lip=box(head,0x100910,0,.389,.312,u*4,u,.018);
  box(head,0x0e080f,-u*.5,.312,.312,u,u,.018);
  box(head,0xd62735,u,.312,.312,2*u,u,.019);
  const drip=f.drip=group(head,0,.274,.332);
  for(const [x,y] of [[0,0],[1,1],[1,2],[0,3]])box(drip,0x179aff,(x+.5)*u,-(y+.5)*u,0,u+.001,u+.002,.021);
  box(drip,0x93eeff,.116,-.153,.014,.022,.092,.012)
  box(drip,0x60cbff,.038,-.309,0,.052,.047,.042)
  box(body,skinTone,0,.654,.158,.242,.152,.023);
  box(body,skinTone,0,.543,.159,.127,.071,.021);
  box(body,0x008fa4,0,.055,.155,.497,.08,.016);
  for(let j=0;j<5;j++)box(body,0x02aec8,-.175+j*.075,.371,.157,.043,.32+.053*(j%3),.013);
 }
 f.eyes=[];f.brows=[];
 for(let i of [-1,1]){
  const e=group(head,i*(town?.136:.231),town?.272:.452,town?.277:.313);f.eyes.push(e);
  box(e,0xffffff,0,0,0,town?.153:.154,town?.085:.103,.021);
  if(!town)f.brows.push(box(head,0x31170f,i*.221,.516,.33,.16,.028,.017));
  box(e,town?0x176442:0x140e0b,town?-i*.019:i*.0385,0,.014,town?.079:.077,town?.085:.103,.018);
  let q=i==1?'R':'L',arm=f['arm'+q]=group(body,i*.386,.605),el=f['elbow'+q]=group(arm,0,-.303);
  box(e,0xffffff,i*.029,.024,.029,.024,.024,.01)
  box(arm,0x007c84,0,-.259,0,.259,.065,.31)
  box(arm,0x24cfcb,0,-.209,0,.26,.034,.309)
  box(el,0xb77457,0,-.186,0,.241,.034,.278)
  box(arm,coat,0,-.089,0,.246,.445,.295);
  box(el,town?coat:0xc98769,0,-.083,0,.237,.184,.28);box(el,town?skin:0xc98769,0,-.255,0,.231,.187,.253);
  let leg=f['leg'+q]=group(f,i*.132,.72),knee=f['knee'+q]=group(leg,0,-.36);
  box(leg,town?coat:0x483c9d,0,-.18,0,.249,.367,.271);box(knee,town?0x47322a:0x473b95,0,-.13,0,.248,.29,.266);
  box(leg,0x5549b9,0,-.12,.134,.189,.168,.015)
  box(knee,0x352c79,0,-.042,.135,.181,.082,.023)
  box(knee,0x312957,0,-.23,0,.26,.063,.283)
  box(knee,0xbab6b1,0,-.307,.182,.202,.045,.022)
  box(knee,0x554c49,0,-.304,.025,.254,.11,.32);
  box(knee,0x403635,0,-.343,.025,.255,.032,.321)
 }
 return f
}

const {sin,cos}=Math;export function noob(p){
 const m=pal(p)
 m.traverse(o=>{o.position.multiplyScalar(1/.06);if(o.isMesh)o.geometry.scale(1/.06,1/.06,1/.06)})
 for(let k of [-1,1])for(let [a,b] of [['a','arm'],['e','elbow'],['n','knee'],['l','leg']])m[a+k]=m[b+(k<0?'L':'R')]
 return m
}
