// Character department. World units are metres, screen L/R is from +Z.
// One hard-edged texel atlas and a draw per rigid part, including the bevels.
import * as T from 'three';
import {group, clamp, s, rng} from './lib.js';

const S=128, pixels=new Uint8Array(S*S*4).fill(255), unit=new T.BoxGeometry(1,1,1,3,3,3);
const faces=await fetch('./assets/skins/faces.json').then(r=>r.json());
const lime=!!faces.hero.hoodie;
function put(x,y,c) {
  const i=4*(x+y*S);
  pixels[i]=c>>16; pixels[i+1]=(c>>8)&255; pixels[i+2]=c&255;
}
await Promise.all(['hero','mentor'].map(async(name,n)=>{
  // Read only the provided skin. Replace the painted expression with bare skin
  // where the moving lids, eyes and mouth will go.
  const img=await new T.ImageLoader().loadAsync('./assets/skins/'+name+'.png');
  const read=new OffscreenCanvas(64,64).getContext('2d');
  read.drawImage(img,0,0);
  const a=read.getImageData(0,0,64,64).data;
  for(let y=0;y<64;y++) pixels.set(a.subarray(y*256,(y+1)*256),4*(n*64+y*S));
  let f=faces[name], [x0,y0]=f.face_origin_in_skin;
  const skin=(x,y,c)=>put(n*64+x0+x,y0+y,c);
  for (let [x,y] of [...f.eyes,...f.iris,...f.brows,...f.mouth]) skin(x,y,n?0xe8a585:0xf0b98c);
  if(n)for(let y=5;y<8;y++)for(let x=0;x<8;x++)skin(x,y,y===7?0xdb906e:0xe8a585);
  else if(lime){
    for(let x=0;x<8;x++)for(let y=0;y<8;y++)skin(x,y,0xffbe80);
    for(let x of [0,1,6,7])skin(x,5,0xff9a57);
  }
  else {
    for(let i=1;i<7;i++)skin(i,2,0xf0b98c);
    for(let i of [1,3,4,6])skin(i,5,0xecaa7e);
    skin(0,6,0xe29b6b); skin(1,7,0xecac7c);
    // Break the horizontal side-face stripe into a second small coal smudge.
    for(let i=16;i<20;i++)put(i,14,[0xd69069,0xeb9f73,0x95664f,0xe49d73][i-16]);
  }
}));

function tile(x,y,w,h,fn) {
  for(let b=0;b<h;b++)for(let a=0;a<w;a++)put(x+a,y+b,fn(a,b));
  return [x,y,w,h];
}
const r=rng(731);
const choice=a=>a[Math.floor(r()*a.length)];
const fur=tile(0,64,12,10,(x,y)=>y>=8||((x===0||x===11)&&y>=6)?0xd74e16:
  x<2&&y<2||x>9&&y<3?0xee6516:choice([0xff801a,0xff821d,0xfc7918,0xff8a21]));
const tailFur=tile(12,64,8,8,(x,y)=>y===0?0xffab49:y>5?0xcf4d14:choice([0xe86013,0xe76819,0xe96518]));
const belly=tile(20,64,8,8,(x,y)=>x===0||x===7||y>=7?0xe86113:
   (x===1||x===6)&&y>4?0xf78e41:choice([0xfff1de,0xffe8d2,0xffe6ce]));
const hide=tile(28,64,8,8,(x,y)=>y===7?0xac3c19:y===6?0xd64b16:choice([0xe96012,0xec6314,0xf57119]));
const brass=tile(36,64,12,6,(x,y)=>y===0?choice([0xffcf56,0xffdf7c,0xffcc48]):
   x>9&&y>2||x<3&&y>3?0xda8517:choice([0xfeb923,0xf5ab1e,0xffbb27,0xffbd3d]));
const moss=[0x59712c,0x82933b,0x698529,0xb0a651,0x849e48];
const slate=[0x696267,0x656467,0x82766c,0x746e6d,0x6a6770];
const rock=tile(48,64,16,16,(x,y)=>choice(y<1.6+r()*3+(x<4?3:0)||x<3&&y>13-r()*3||x>13&&y>13?moss:slate));
const lichen=tile(64,64,12,12,(x,y)=>choice(r()<.7?moss:slate));
const shale=tile(76,64,8,8,(x,y)=>choice(x<2&&y>4?moss:slate));
const scarf=tile(84,64,8,3,(x,y)=>y===0?0xe75505:choice([0xf55c04,0xeb5105,0xff6706]));
const stache=tile(92,64,8,5,(x,y)=>y===0?0xddd4c8:y>3?0x8c8584:choice([0xbeb9b8,0xcac6c2,0xaba7a7]));
const hideBelt=tile(100,64,12,2,(x,y)=>choice(y?[0x843d24,0x93492b]:[0xa35737,0x93442b]));
const fabric=tile(112,64,8,4,()=>choice([0x4b888b,0x549292,0x539295,0x55999a]));
const ash=tile(0,82,16,16,(x,y)=>choice([0x483730,0x322729,0x413334,0x4f3d37,0x33262a]));

const sheet=new T.DataTexture(pixels,S,S,T.RGBAFormat);
sheet.colorSpace=T.SRGBColorSpace;
sheet.magFilter=sheet.minFilter=T.NearestFilter;
sheet.needsUpdate=true;
const base={map:sheet,vertexColors:true};
const cloth=new T.MeshStandardMaterial({...base,roughness:.78});
const alloy=new T.MeshStandardMaterial({...base,roughness:.39,metalness:.2});
const shine=(n=1)=>new T.MeshBasicMaterial({...base,color:new T.Color(n,n,n)});
const catchlight=shine(1.15), embers=shine(4.5);
const shade={};
function ink(c){return shade[c]??=new T.Color(c)}
const bare=[125,125,1,1];
// The classic net in Three.js cube face order. A row offset splits an elbow
// or knee without changing the UVs the artist painted over that joint.
function skin(g,x,y,w,h,d,row=0,length=h) {
  x+=g?64:0;
  let v=y+d+row;
  return [[x+d+w,v,d,length],[x,v,d,length],[x+d,y,w,d],[x+d+w,y,w,d],[x+d,v,w,length],[x+2*d+w,v,w,length]];
}
function add(parent,color,x,y,z,w,h,d,tex=bare,m=cloth,bevel=.004) {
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
const W=0xffffff, signs=[-1,1];

// The eyes and brows are shallow solids so the actors also read from oblique
// camera angles. Iris travel is limited by the moving lids.
function eyes(g,kind,y,z,offset) {
  const dog=kind==='fox', gus=kind==='mentor';
  const hero=lime&&!dog&&!gus; const w=dog?.089:hero?.154:.135, h=dog?.074:gus?.056:hero?.111:.083;
  const browC=gus?0x777378:dog?0xab4316:0x301913;
  const pair=signs.map(sign=>{
    const ex=offset*sign;
    const eye=group(g,ex,y,z);
    add(eye,gus?0xab6655:dog?0x9b4219:0xba724c,0,0,0,w+.011,h+.013,.006,bare,cloth,.001);
    add(eye,0xfffcf6,0,0,.0036,w,h,.006,bare,cloth,.0015);
    add(eye,dog?0x512317:0x693024,0,h*.48,.007,w+.002,.008,.003,bare,cloth,.0005);
    let pupil=group(eye,0,0,.008);
    const irisW=dog?.061:gus?.055:hero?.082:.058;
    const irisH=dog?h:.88*h;
    add(pupil,dog?0x371714:gus?0x311e1c:hero?0x77350f:0x087572,0,0,0,irisW,irisH,.003,bare,cloth,.0003);
    add(pupil,dog?0x211119:gus?0x1e1215:hero?0x29120a:0x064845,0,irisH*.25,.0018,irisW,irisH*.49,.0015,bare,cloth,.0002);
    add(pupil,dog?0x7b4323:gus?0x663829:hero?0xdb7724:0x27aca3,0,-irisH*.374,.0018,.77*irisW,.19*irisH,.0015,bare,cloth,.0002);
    if(hero)add(pupil,0x1d0d08,0,0,.0025,.043,.062,.001,bare,cloth,.0002);
    let shineSize=dog?.018:gus?.009:hero?.024:.013;
    add(pupil,W,-.22*irisW,irisH*.2,.0034,shineSize,shineSize,.002,bare,catchlight,.0002);
    if(!gus)add(pupil,0xffedd5,.29*irisW,-irisH*.235,.0035,.006,.006,.001,bare,catchlight,.0001);
    const lash=group(g,ex,y,z+.004);
    add(lash,dog?0x4c2016:0x542619,0,0,0,w,.009,.006,bare,cloth,.001);
    const brow=group(g,ex,y+h*.78,z+.022);
    add(brow,browC,0,0,0,w+.012,dog?.022:gus?.044:.039,.026,bare,cloth,.002);
    add(brow,gus?0x928e8b:dog?0xc95920:0x482519,.012*sign,dog?.006:.012,.0135,w*.61,.008,.003,bare,cloth,.0005);
    return {eye,pupil,brow,sign,lash};
  });
  return function({lookX=0,lookY=0,blink=0,wide=0,brow=0,arch=0,wink=0}={}) {
    lookX=clamp(lookX,-1,1);lookY=clamp(lookY,-1,1);
    for(const {eye,pupil,brow:ridge,sign,lash} of pair) {
      const closed=clamp(blink+Math.max(0,sign*wink));
      const raise=clamp(wide,-1,1);
      const openness=1+(raise<0?.58:dog?.32:gus?.85:.43)*raise;
      eye.scale.y=.035+(openness-.035)*(1-closed);
      eye.visible=closed<.9;
      lash.visible=!eye.visible;
      lash.rotation.z=-sign*brow*.071;
      pupil.scale.y=(1-.31*Math.max(0,raise))*(1-.38*Math.abs(lookY));
      pupil.scale.x=1-.12*Math.max(0,raise);
      pupil.position.x=(dog?.009:.024)*lookX-(dog?.002:.012)*sign*(1-Math.abs(lookX));
      pupil.position.y=h*.5*(1-.91*pupil.scale.y)*lookY;
      ridge.rotation.z=-sign*brow*(gus?.245:.33)-.07*arch;
      ridge.position.y=y+h*.5*openness+(dog?.018:gus?.026:.033)+.013*brow+.024*sign*arch-.012*closed;
    }
  };
}

// A hinged, variable-width smile, with independent upper teeth and tongue.
// Updating this tiny strip is cheaper than animating 36 separate cubes.
function mouth(face,gus) {
  const g=new T.BufferGeometry(),p=[],col=[],i=[];
  const bands=[0x451b1a,0xfff8e9,0x2a1019,0xe76864,0x55201b],N=10;
  for(let b=0;b<bands.length;b++)for(let j=0;j<N;j++) {
    const n=p.length/3,c=ink(bands[b]);
    for(let a=0;a<4;a++){p.push(0,0,0);col.push(c.r,c.g,c.b)}
    i.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  const pos=new T.Float32BufferAttribute(p,3);
  g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(i);
  const normal=new T.Float32BufferAttribute(new Float32Array(p.length),3);
  for(let n=0;n<normal.count;n++)normal.setZ(n,1);
  g.setAttribute('normal',normal);
  const m=new T.Mesh(g,new T.MeshStandardMaterial({roughness:.9,vertexColors:true}));
  m.position.set(0,gus?.064:.098,.242);
  if(lime&&!gus)m.scale.set(1.13,1.27,1);
  m.frustumCulled=false;face.add(m);
  return function({smile=0,open=0,arch=0}={}) {
    const a=Math.max(0,smile),o=clamp(open);
    const w=(gus?.124:.137)+a*.059+o*.016;
    for(let j=0;j<N;j++) {
      const x=2*(j+.5)/N-1, edge=j===0||j===N-1;
      const yy=smile*x*x*.026 + .008*x*arch + .004*x*a - .007*o;
      const H=.010+(.069*o+.019*a)*(1-.59*x*x);
      const lower=yy-H*.5,upper=yy+H*.5;
      const thickness=edge?.005:.0035;
      const tongue=Math.max(0,o-.22)*.023*clamp(1.4-1.6*Math.abs(x));
      const teeth=edge?0:Math.max(0,Math.min(.019*a+.008*o,H-2*thickness-tongue));
      const y=[lower,lower+thickness,lower+thickness+tongue,upper-thickness-teeth,upper-thickness,upper];
      const x0=(j/N-.5)*w,x1=x0+w/N+.00001;
      for(let b=0;b<5;b++) {
        const k=4*((4-b)*N+j);
        pos.setXYZ(k,x0,y[b],0); pos.setXYZ(k+1,x1,y[b],0);
        pos.setXYZ(k+2,x0,y[b+1],0);pos.setXYZ(k+3,x1,y[b+1],0);
      }
    }
    pos.needsUpdate=true;
  };
}

function hardhat(root) {
  const g=root.helmet=group(root.head,0,.24,0);
  add(g,W,0,.263,0,.552,.207,.548,brass,alloy,.009);
  add(g,0xffc549,0,.37,0,.462,.035,.465,brass,alloy,.006);
  add(g,0xffd24d,0,.39,0,.123,.023,.47,bare,alloy);
  add(g,0x6a331c,0,.202,0,.572,.087,.567,bare,cloth);
  add(g,0x965130,0,.237,0,.574,.012,.569,bare,cloth,.002);
  add(g,0xe69d20,0,.145,.041,.621,.043,.661,bare,alloy);
  add(g,0xffc236,0,.148,.366,.591,.046,.023,brass,alloy,.004);
  add(g,0x86501a,0,.122,.329,.568,.008,.074,bare,alloy,.001);
  for(const a of signs) {
    add(g,0x502e19,.287*a,.206,.055,.022,.104,.119,bare,alloy);
    add(g,0xd18a33,.299*a,.207,.055,.011,.078,.073,bare,alloy);
    add(g,0x80552d,.306*a,.207,.055,.009,.027,.023,bare,alloy,.002);
    add(g,0xefd291,.239*a,.207,.29,.021,.022,.012,bare,alloy,.002);
    add(g,0xffc337,.242*a,.33,.264,.039,.058,.032,bare,alloy);
  }
  add(g,0x39211b,0,.283,.299,.246,.239,.068,bare,alloy,.007);
  add(g,0x94613a,0,.284,.34,.241,.235,.047,bare,alloy,.006);
  add(g,0x49332b,0,.284,.361,.196,.195,.024,bare,alloy,.005);
  root.bulb=shine(2.7);
  add(g,0xffc968,0,.284,.375,.165,.164,.013,bare,root.bulb,.003);
  add(g,0xfff2af,0,.284,.383,.131,.131,.006,bare,root.bulb,.001);
  add(g,0xfff7df,0,.284,.387,.096,.096,.004,bare,root.bulb,.001);
  root.lamp=new T.PointLight(0xffdf98,0,9,2);
  root.lamp.position.set(0,.285,.557);
  g.add(root.lamp);
}

function whiskers(root) {
  const face=root.head, g=root.moustache=group(face,0,.157,.26);
  add(face,0xdc8867,0,.205,.264,.121,.052,.068,bare,cloth,.005);
  add(face,0xc97961,0,.183,.254,.103,.031,.061);
  add(g,W,0,-.015,.026,.186,.061,.082,stache);
  for(const a of signs) {
    add(face,0xcd7960,.25*a,.216,.013,.043,.119,.078,bare,cloth,.006);
    add(face,0xb75f49,.275*a,.211,.014,.017,.068,.04,bare,cloth,.003);
    add(g,W,a*.09,-.004,.012,.077,.081,.082,stache);
    add(g,W,a*.135,-.034,.017,.062,.105,.093,stache);
    add(g,W,a*.189,-.062,.007,.072,.118,.098,stache);
    add(g,W,a*.245,-.068,-.003,.067,.108,.089,stache);
    add(g,0xaca8a9,a*.282,-.064,-.037,.049,.075,.123,stache);
    add(g,0x999390,a*.253,-.03,-.103,.041,.063,.071);
    add(g,0xbab8b6,a*.254,-.014,-.148,.037,.045,.04);
    add(g,0x998f89,a*.21,-.117,.009,.121,.047,.07);
    add(g,0xb9ada7,a*.185,-.133,.022,.05,.034,.052);
    add(g,0xe4ddcd,a*.165,-.028,.069,.056,.031,.013);
    add(g,0x847b79,a*.158,-.073,.063,.009,.024,.014,bare,cloth,.0015);
    add(g,0x8a8482,a*.222,-.092,.05,.009,.052,.014,bare,cloth,.0015);
  }
}

function singed(root) {
  const g=root.soot=group(root.head);
  g.visible=false;
  const rand=rng(6217);
  for(let i=0;i<36;i++) {
    const x=(rand()-.5)*.443, y=.027+rand()*.444;
    if(Math.abs(y-.263)<.052&&Math.abs(x)<.197)continue;
    const c=choiceSeeded([0x3e302c,0x63504b,0x492f25,0x362a2b],rand);
    const w=.018+rand()*.046;
    add(g,c,x,y,.241+.0001*i,w,w*.81,.003,bare,cloth,.0004);
  }
  for(const a of signs) {
    add(g,W,.241*a,.194,.036,.007,.146,.204,ash);
    add(g,W,.153*a,.442,.214,.123,.079,.063,ash);
    add(g,W,.209*a,.085,.319,.053,.034,.013,ash);
    add(g,W,.208*a,.06,.311,.081,.039,.016,ash);
    const twig=group(g,a*.206,.08,.314);
    twig.rotation.z=-a*.37;
    add(twig,0xf1ba47,a*.071,0,.006,.21,.012,.012);
    add(twig,0xfad369,a*.133,0,.006,.088,.028,.02);
    add(twig,0xbd7725,a*.149,.014,.007,.012,.01,.016);
  }
  const sprig=group(g,-.034,.492,.088);
  sprig.rotation.z=.31;
  add(sprig,0xe1aa39,0,0,0,.34,.022,.021);
  add(sprig,0xffdc74,-.136,0,0,.102,.044,.024);
  add(sprig,0xffc645,-.172,0,0,.079,.038,.029);
  const blade=group(g,.116,.48,-.012);
  blade.rotation.z=-.66;
  add(blade,0xe8a739,0,.087,0,.013,.244,.017);
  add(blade,0xffd469,0,.207,0,.025,.089,.024);
}
function choiceSeeded(a,rand){return a[Math.floor(rand()*a.length)]}

function curls(head) {
  for(const a of signs) {
    add(head,0x3f1e15,.234*a,.35,.091,.065,.201,.287);
    add(head,0x4f2817,.25*a,.286,.07,.07,.154,.107);
    add(head,0x331915,.25*a,.236,-.02,.054,.127,.097);
    add(head,0x4b2217,.248*a,.169,-.073,.043,.148,.091);
    add(head,0x401a12,.255*a,.109,-.129,.041,.101,.084);
    add(head,0x592c20,.268*a,.198,-.178,.059,.074,.073);
    add(head,0x51231a,.293*a,.176,-.212,.064,.045,.076);
    add(head,0x3c1b15,.222*a,.338,.245,.066,.136,.047);
  }
  add(head,0x432016,-.097,.369,.251,.225,.07,.054);
  add(head,0x542a1b,.126,.369,.25,.168,.075,.049);
  add(head,0x5d301e,-.044,.342,.259,.055,.065,.048);
  add(head,0x502315,-.022,.315,.255,.041,.033,.036);
  add(head,0x382019,.188,.343,.253,.061,.062,.058);
  add(head,0xdd8b61,0,.166,.243,.059,.034,.009,bare,cloth,.001);
}

export function miner(isGus=false) {
  const g=isGus;
  const root=group(), body=root.body=group(root,0,.72), head=root.head=group(body,0,.72);
  add(body,W,0,.36,0,.48,.72,.24,skin(g,16,16,8,12,4),cloth,.005);
  add(head,W,0,.24,0,.48,.48,.48,skin(g,0,0,8,8,8),cloth,.006);
  const gaze=eyes(head,g?'mentor':'hero',g?.267:lime?.236:.214,.242,.12), emote=mouth(head,g);
  if(g) {
    whiskers(root); singed(root);
    for(const a of signs) {
      add(body,0x572811,a*.149,.405,.119,.047,.567,.019);
      add(body,0x937e78,a*.149,.509,.13,.048,.044,.015,bare,alloy);
      add(body,0x512313,a*.149,.702,0,.047,.039,.25);
    }
    add(body,0x342624,0,.092,0,.503,.072,.263);
    add(body,0x685556,0,.092,.134,.161,.075,.027,bare,alloy);
    add(body,0x938786,-.039,.111,.149,.061,.021,.008,bare,alloy);
  } else {
    if(lime) hoodie(root);
    else {
    curls(head);hardhat(root);
    add(body,W,0,.118,0,.499,.102,.262,hideBelt);
    add(body,0x7d3822,-.25,.079,.034,.067,.152,.162);
    add(body,0x602713,-.264,.122,.036,.071,.043,.175);
    add(body,0x4d2416,0,.119,.14,.132,.096,.022);
    for(const a of signs) {
      add(body,0xf1b44d,0,.119+a*.044,.154,.148,.028,.021,bare,alloy);
      add(body,a>0?0xc88021:0xfddb79,.061*a,.119,.154,.026,.065,.023,bare,alloy);
      add(body,0xffe6bc,.19*a,.659,.126,.076,.113,.035);
      add(body,0xf2d6a5,.164*a,.596,.132,.069,.073,.03);
    }
    add(body,0xf6b84a,.041,.119,.158,.053,.019,.027,bare,alloy);
    add(body,0xc44900,0,.689,0,.321,.081,.319);
    for(let i=0;i<7;i++) {
      add(body,W,0,.676-i*.041,.143-i*.0005,.324-.042*i,.05,.043,scarf);
    }
    const knot=root.bandana=group(body,0,.656,-.135);
    add(knot,0xcc3f03,0,0,-.029,.104,.089,.09);
    add(knot,0xeb5000,.039,-.108,-.052,.082,.182,.042);
    add(knot,0xff690a,.065,-.208,-.061,.059,.067,.026);
    add(knot,0xeb5805,-.048,-.078,-.031,.066,.152,.039);
    add(knot,0xf56b10,-.071,-.161,-.028,.04,.056,.027);
  }
  }
  for(const a of signs) {
    const side=a<0?'L':'R', armX=a<0?40:32,legX=a<0?0:16, uvY=a<0?16:48;
    const arm=root['arm'+side]=group(body,.36*a,.61);
    const elbow=root['elbow'+side]=group(arm,0,-.249);
    const hand=root['hand'+side]=group(elbow,0,-.291);
    add(arm,W,0,-.07,0,.24,.374,.24,skin(g,armX,uvY,4,12,4,0,6),cloth,.006);
    add(elbow,W,0,-.18,0,.239,.369,.24,skin(g,armX,uvY,4,12,4,6,6),cloth,.005);
    if(lime&&!g){
      add(elbow,0x389a0a,0,-.16,0,.252,.071,.254);
      add(elbow,0x66cb17,0,-.129,0,.256,.018,.257);
    }else{
    add(elbow,g?0xb71e23:W,0,-.089,0,.256,.087,.257,g?skin(g,armX,uvY,4,12,4,4,2):fabric);
    add(elbow,g?0x671218:0x326469,0,-.129,0,.251,.019,.253);
    add(elbow,g?0x971d20:0x337277,0,-.007,0,.223,.142,.209);
    }
    if(g&&a>0) {
      const finger=root.finger=group(hand,-.045,-.081,.063);
      add(finger,0xe69d78,0,-.1,0,.084,.239,.087,bare,cloth,.006);
      add(finger,0xf5c1a2,0,-.174,.043,.059,.069,.009,bare,cloth,.002);
      add(finger,0xd68965,0,-.095,.043,.082,.009,.006,bare,cloth,.001);
    }
    const leg=root['leg'+side]=group(root,.121*a,.72), knee=root['knee'+side]=group(leg,0,-.36);
    add(leg,W,0,-.18,0,.238,.37,.236,skin(g,legX,uvY,4,12,4,0,6),cloth,.005);
    add(knee,W,0,-.177,0,.238,.366,.236,skin(g,legX,uvY,4,12,4,6),cloth,.005);
    add(knee,g?0x60582f:0x29253c,0,.005,0,.222,.155,.209);
    if(!g) {
      add(leg,0x312f47,0,-.273,.116,.137,.144,.034);
      add(leg,0x394358,.015*a,-.27,.134,.083,.086,.009);
    }
    if(lime&&!g){
      add(knee,0x181b28,0,-.289,.041,.249,.113,.326);
      add(knee,0xfff4e4,0,-.34,.041,.253,.042,.336);
      add(knee,0x84df25,0,-.263,.204,.145,.025,.009);
    }else{
    add(knee,g?0x292529:0x442619,0,-.087,0,.251,.045,.251);
    add(knee,g?0x292426:0x663821,0,-.26,.084,.249,.126,.207,bare,cloth,.006);
    add(knee,g?0x0e0b0c:0x311911,0,-.332,.031,.255,.056,.32);
    add(knee,g?0x3a3536:0x583322,0,-.143,.122,.141,.064,.036);
  }
  }
  root.act=(opts={})=>{
    gaze(opts);emote(opts);
    if(g)root.moustache.rotation.z=(opts.arch||0)*.05;
  };
  root.act(g?{brow:-.75}:{smile:.58,brow:-.25});
  return packed(root);
}

export function pick() {
  const g=group();
  add(g,0x46240f,0,.283,0,.083,1.012,.083);
  for(let i=0;i<12;i++){
    add(g,i%2?0x905929:0x673915,0,-.177+i*.069,0,.091,.069,.092,bare,cloth,.002);
    add(g,i%2?0xb68144:0x834c1b,0,-.177+i*.069,.042,.054,.069,.014,bare,cloth,.001);
  }
  add(g,0x512a14,0,.743,0,.105,.099,.098);
  add(g,0xb2773e,0,.776,0,.111,.059,.067);
  add(g,0x414651,0,.67,0,.107,.144,.265,bare,alloy);
  add(g,0x8c939b,0,.659,0,.117,.091,.253,bare,alloy);
  for(const a of signs) {
    const blades=[[.138,.672,.122],[.222,.634,.116],[.302,.59,.103],[.358,.52,.094]];
    for(let i=0;i<blades.length;i++) {
      const [z,y,d]=blades[i],h=.155-i*.018,t=.094-.008*i;
      add(g,0x33394c,0,y,a*z,t,h,d,bare,alloy);
      add(g,0x91a9c8,0,y+.008,a*z,t+.007,h*.62,d*.99,bare,alloy,.002);
      add(g,0xc0e1fc,0,y+h*.35,a*z,t+.011,.019,d*.98,bare,alloy,.002);
    }
    add(g,0xc7cfd5,0,.669,.052*a,.121,.112,.053,bare,alloy);
  }
  return packed(g);
}

export function fox() {
  const root=group(), head=root.head=group(root,0,.388,.196);
  add(root,W,0,.27,-.015,.247,.245,.423,[hide,hide,tailFur,belly,belly,hide],cloth,.007);
  add(root,0xffeddb,0,.159,.079,.153,.045,.221);
  for(let i=0;i<5;i++)add(root,i===0?0xbc4111:0xef5b0d,0,.355-i*.023,.201,.232-.041*i,.029,.035);
  add(head,W,0,.162,.054,.394,.337,.344,[hide,hide,fur,belly,fur,hide],cloth,.009);
  // Muzzle, white bib, rounded stepped cheek ruffs
  add(head,0xffbd67,0,.13,.224,.046,.069,.009);
  add(head,0xff9f47,0,.111,.227,.087,.033,.014);
  add(head,0xfff0de,0,.038,.268,.136,.073,.15,bare,cloth,.007);
  add(head,0xff8730,0,.089,.267,.136,.04,.151,bare,cloth,.005);
  add(head,0x2d1920,0,.088,.343,.066,.044,.035,bare,cloth,.004);
  add(head,0x72403c,-.016,.103,.362,.024,.009,.005,bare,cloth,.001);
  add(head,0x392020,0,.012,.34,.058,.009,.008,bare,cloth,.001);
  const jaw=group(head,0,0,.255);
  add(jaw,0xffe6d3,0,.002,.013,.112,.026,.13);
  add(jaw,0x522017,0,.021,.036,.087,.033,.069);
  add(jaw,0xca5553,0,.012,.067,.042,.016,.027);
  const ears=root.ears=[];
  for(const a of signs) {
    add(head,0xffecd4,.127*a,.036,.185,.145,.072,.118);
    add(head,0xfff5e1,.17*a,.051,.172,.104,.045,.125);
    add(head,0xee6f13,.119*a,.078,.223,.171,.033,.038);
    add(head,0xfff2db,.192*a,.064,.091,.031,.052,.086);
    const ear=group(head,.136*a,.299,.138);
    add(ear,0x432121,0,.09,0,.146,.142,.062,bare,cloth,.006);
    add(ear,0xf77a1e,0,.033,0,.147,.105,.065,bare,cloth,.004);
    add(ear,0xffddbe,0,.081,.034,.087,.101,.016);
    add(ear,0xfff0dc,0,.093,.041,.067,.065,.01);
    add(ear,0xe68c4e,.024*a,.041,.044,.039,.037,.011);
    add(ear,0x352022,0,.14,.012,.143,.049,.048);
    add(ear,0x301c21,.059*a,.112,.032,.029,.061,.013);
    add(ear,0x301c21,-.059*a,.111,.033,.029,.059,.013);
    ears.push(ear);
  }
  root.legs=[];
  for(const f of [1,-1])for(const a of signs) {
    const leg=group(root,.076*a,.171,f*.15-.012);
    add(leg,W,0,-.052,0,.069,.136,.081,hide);
    add(leg,0x291721,0,-.136,.006,.071,.07,.092);
    add(leg,0x362022,a*.016,-.095,.025,.037,.038,.033);
    root.legs.push(leg);
  }
  const tail=root.tail=group(root,0,.278,-.214);
  add(tail,W,0,0,-.077,.158,.147,.193,hide);
  add(tail,W,0,.022,-.178,.238,.246,.198,tailFur,cloth,.008);
  add(tail,W,0,.036,-.289,.256,.258,.128,tailFur,cloth,.009);
  add(tail,0xffebd8,0,.036,-.386,.212,.211,.119,bare,cloth,.008);
  add(tail,0xfff5de,0,.037,-.451,.16,.154,.052,bare,cloth,.007);
  add(tail,0xffefd7,.018,.119,-.321,.112,.051,.058);
  const gaze=eyes(head,'fox',.143,.228,.105);
  root.act=(opts={})=>{
    const {droop=0,open=0}=opts;
    gaze(opts);
    ears.forEach((ear,i)=>{
      ear.rotation.z=-signs[i]*(.033+1.26*droop);
      ear.rotation.x=-.48*droop;
    });
    jaw.rotation.x=.37*open;
  };
  root.act({brow:.6});
  return packed(root);
}

// A hollow voxel shell. The same jagged seam defines the growing fissure and
// the two independent halves. Interior faces remain intact after the hatch.
function shell(root) {
  const rand=rng(981);
  const cap=root.cap=group(root);
  const shellMaterial=root.glow=shine(1.45);
  const seam=Array.from({length:34},()=>-2-Math.floor(rand()*3.8));
  const inside=(x,y,z,inner=0)=>{
    let v=y/(13.65-inner),i=x/(10.45*(1-.174*v)-inner),k=z/(10.45*(1-.174*v)-inner);
    return i*i+v*v+k*k<=1;
  };
  function sample(x,y,z) {
    if(!inside(x,y,z)||inside(x,y,z,1.3))return 0;
    let j=(Math.atan2(x,z)/Math.PI+1)*.5*seam.length;
    return y<=seam[Math.floor(j)%seam.length]?1:2;
  }
  const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const cube=new T.BoxGeometry();
  const levels=[0x087aaa,0x06a3d8,0x19c9eb,0x40def9,0x83f3ff,0xd3ffff];
  const size=.025;
  return [1,2].map(part=>{
    const p=[],co=[],idx=[],fractures=[];
    for(let x=-11;x<=11;x++)for(let y=-13;y<=13;y++)for(let z=-11;z<=11;z++) {
      if(sample(x,y,z)!==part)continue;
      const seamY=seam[Math.floor((Math.atan2(x,z)/Math.PI+1)*.5*seam.length)%seam.length];
      const gleam=Math.sin(x*.73+y*.23+z*.8)+Math.sin(z*1.35+x*.41-y*.13);
      let value=clamp(Math.round(1.45+(.9*rand()-.45)*2+y*.105+.72*gleam),0,5);
      if(rand()<.078)value=Math.min(5,value+2);
      let crack=0;
      if(y===seamY)crack=x<3&&x>-8&&z>0?1:2;
      if(z>0&&y>=seamY&&y<6&&x===Math.round(Math.sin(y*1.17)*1.6)+1)crack=1;
      if(z>0&&y<-1&&y>=-8&&x===Math.round(Math.cos(y*1.53)*1.3)-5)crack=2;
      if(z>0&&y>=0&&y<4&&x===y+2)crack=2;
      for(let f=0;f<6;f++){
        let [dx,dy,dz]=axes[f],adj=sample(x+dx,y+dy,z+dz);
        if(adj===part)continue;
        let c=ink(levels[adj?5:value]),start=p.length/3,lit=[.9,.78,1.15,.62,1,.87][f];
        if(crack)fractures.push({offset:co.length,crack});
        for(let i=4*f;i<4*f+4;i++) {
          const attr=cube.attributes.position;
          p.push((x+attr.getX(i))*size,(y+attr.getY(i))*size,(z+attr.getZ(i))*size);
          co.push(c.r*lit,c.g*lit,c.b*lit);
        }
        idx.push(start,start+2,start+1,start+2,start+3,start+1);
      }
    }
    const geo=new T.BufferGeometry(),color=new T.Float32BufferAttribute(co,3);
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',color);
    geo.setAttribute('uv',new T.Float32BufferAttribute(Array(p.length/3*2).fill(.972),2));
    geo.setIndex(idx);
    const mesh=new T.Mesh(geo,shellMaterial);
    mesh.castShadow=true;
    (part===1?root:cap).add(mesh);
    let status=0;
    return t=>{
      const phase=t>=27.45?0:t>=27.22?2:+(t>=27);
      if(phase===status)return;
      for(let {offset,crack} of fractures)for(let j=offset;j<offset+12;j++){
        color.array[j]=crack<=phase?[.005,.028,.075][j%3]:co[j];
      }
      color.needsUpdate=true;
      status=phase;
    };
  });
}
function hatchling(baby) {
  const head=group(baby,0,.074,0);
  add(baby,W,0,-.013,0,.193,.18,.168,shale);
  add(head,W,0,.119,0,.286,.247,.25,[rock,rock,lichen,shale,rock,rock],cloth,.007);
  add(head,W,0,.246,0,.257,.013,.222,lichen);
  const eyes=[],arms=[];
  for(const a of signs) {
    const eye=group(head,.066*a,.104,.125);
    add(eye,0x432919,0,0,0,.081,.078,.013);
    add(eye,0xff9834,0,0,.007,.065,.067,.008,bare,embers);
    add(eye,0xff9f23,0,0,.006,.056,.08,.008,bare,embers);
    add(eye,0x381c0c,0,.003,.012,.05,.058,.006);
    add(eye,0xffec84,-.012,.015,.015,.021,.022,.005,bare,embers);
    add(eye,0xffcf45,.017,-.014,.016,.009,.009,.004,bare,catchlight);
    eyes.push(eye);
    add(head,0x43332a,.157*a,.178,.009,.057,.046,.069);
    add(head,0x634537,.184*a,.199,.009,.04,.055,.061);
    add(head,0x9a775e,.203*a,.221,.009,.018,.052,.044);
    const arm=group(baby,.119*a,.038,.013);
    add(arm,W,0,-.057,0,.064,.125,.071,shale);
    add(arm,0x97918a,0,-.111,.005,.071,.061,.071,rock);
    arms.push(arm);
    add(baby,W,.073*a,-.049,.101,.079,.084,.093,shale);
    add(baby,W,.073*a,-.037,.15,.076,.065,.04,rock);
  }
  add(head,0x749137,-.078,.272,.049,.015,.06,.015);
  add(head,0x95bc48,-.098,.268,.065,.02,.031,.023);
  add(head,0x486925,-.046,.264,.039,.023,.023,.024);
  add(head,0xffcf32,-.078,.306,.05,.032,.011,.011,bare,catchlight);
  add(head,0xffd438,-.078,.306,.05,.011,.032,.012,bare,catchlight);
  add(head,0xd66312,-.078,.306,.057,.01,.01,.004);
  const lip=group(head,0,.046,.125);
  add(lip,0x201419,0,0,.002,.058,.012,.006);
  add(lip,0x291b1c,.03,.006,.003,.009,.009,.007);
  add(lip,0x291b1c,-.03,.006,.003,.009,.009,.007);
  add(lip,0xfff8d7,.018,.002,.006,.011,.007,.003);
  const steam=[];
  for(let i=0;i<8;i++){
    const puff=group(head);
    add(puff,i%2?0xd4c4be:0xfcf1e5,0,0,0,.032,.032,.032,bare,catchlight);
    steam.push(puff);
  }
  return t=>{
    const u=s(27.445,27.68,t),blink=s(27.65,27.7,t)-s(27.70,27.76,t);
    const peep=s(27.76,27.81,t)-s(27.81,27.98,t);
    baby.visible=t>=27.445;
    baby.position.y=-.14+.145*u+.045*Math.sin(u*Math.PI)+.019*peep;
    baby.scale.setScalar(.41+.59*u+.07*Math.sin(u*Math.PI));
    head.rotation.x=.43*(1-u)-.21*peep;
    head.rotation.z=-.075+.182*peep;
    eyes.forEach((g,i)=>g.scale.y=Math.max(.01,1-blink));
    arms.forEach((arm,i)=>arm.rotation.set(-1.07-.43*peep,0,signs[i]*(.23+.46*peep)));
    lip.scale.y=1+1.65*peep;
    steam.forEach((puff,i)=>{
      const v=clamp((t-27.8-.017*i)/.34);
      puff.visible=v>0&&v<1;
      puff.position.set(.03+v*(.199+.034*Math.sin(i*12)),.046+.12*v*v+v*.046*Math.cos(i*13.8),.142+.14*v);
      puff.scale.setScalar(Math.sin(Math.PI*v)*(.74+.14*(i%4)));
      puff.rotation.z=.53*v+i*.19;
    });
  };
}

export function egg() {
  const root=group(),parts=shell(root),baby=root.baby=group(root);
  const animate=hatchling(baby);
  root.hatch=(t=0)=>{
    parts.forEach(f=>f(t));
    const u=Math.max(0,t-27.445);
    root.cap.visible=u<.61;
    root.cap.position.set(-1.98*u,4.7*u-8.6*u*u,-1.47*u);
    root.cap.rotation.set(-4.83*u,1.7*u,9.3*u);
    animate(t);
  };
  root.hatch();
  return packed(root);
}

// Lime uses the native miner skeleton, with independent fringe and drawstrings.
function hoodie(root){
 const {head,body}=root;
 head.scale.setScalar(1.18);
 const cocoa=0x62250c, chestnut=0x913c14, copper=0xd26a24;
 add(head,cocoa,0,.442,-.024,.554,.188,.543);
 add(head,0x451806,0,.265,-.231,.52,.388,.102);
 const fringe=root.fringe=group(head,0,.477,.205);
 function lock(parent,x,y,z,width,height,angle,tint){
  const g=group(parent,x,y,z);g.rotation.z=angle;
  add(g,tint,0,0,0,width,height,.107);
  add(g,cocoa,-width*.12,-height*.57,-.002,width*.73,.047,.098);
  add(g,copper,width*.05,height*.34,.054,width*.74,.018,.005);
 }
 for(let a of signs){
  add(head,0xffaf72,a*.253,.157,0,.063,.117,.074);
  add(head,cocoa,a*.242,.342,-.017,.092,.205,.456);
  add(head,chestnut,a*.264,.359,.169,.063,.144,.142);
  add(head,0x49200c,a*.247,.25,.169,.039,.11,.085);
  lock(head,a*.234,.475,-.087,.113,.187,a*.31,chestnut);
 }
 for(let j=0;j<4;j++)lock(head,-.19+j*.128,.536+.026*Math.sin(2*j),-.056,.151,.104,-.19+j*.12,j%2?cocoa:chestnut);
 lock(fringe,-.225,-.012,.014,.144,.138,-.59,chestnut);
 lock(fringe,.227,-.02,.013,.117,.152,.32,cocoa);
 lock(fringe,.15,.026,.038,.176,.12,-.35,chestnut);
 lock(fringe,-.115,.037,.051,.186,.121,-.38,0x9e4113);
 lock(fringe,.057,.063,.061,.152,.124,-.28,chestnut);
 lock(fringe,.008,-.033,.097,.087,.152,-.32,0x742707);
 lock(fringe,-.141,-.021,.079,.127,.082,-.53,chestnut);
 add(body,0x368808,0,.51,-.172,.545,.291,.189);
 add(body,0x55b809,0,.589,-.259,.496,.177,.058);
 add(body,0x1f5008,0,.663,0,.49,.117,.36);
 add(body,0x1d1e21,0,.624,.133,.17,.133,.029);
 add(body,0x409d0e,0,.185,.127,.349,.148,.041);
 add(body,0x5bc418,0,.219,.148,.287,.116,.022);
 root.cords=[];
 for(let a of signs){
  const fold=group(body,.149*a,.632,.124);fold.rotation.z=a*.36;
  add(fold,0x72db0d,0,0,0,.163,.146,.124);
  add(fold,0xabf921,0,.052,.061,.165,.029,.022);
  const c=group(body,a*.098,.61,.197);root.cords.push(c);
  add(c,0xfffef5,0,-.143,0,.032,.286,.034);
  add(c,0xdadcc9,0,-.286,0,.038,.045,.039);
 }
}
