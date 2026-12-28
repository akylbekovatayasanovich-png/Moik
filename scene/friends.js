import * as T from 'three';
import {box,batch,mat,tex,group,aim,s,clamp,rng,mix} from './lib.js';
import {miner} from './cast.js';
import {air,burst,contact,shake,glow} from './stage.js';
import {stride,blink} from './actors.js';
const {sin,cos,PI,abs,max,min}=Math, R=rng(510), ink=0x281b2b, skin=0xffbe8e, navy=0x283459;
const cuts=(await fetch('story.json').then(r=>r.json())).beats.map(b=>b.t[0]);
function terrain(parent){
 const bins=new Map();
 function add(c,x,y,z,w,h,d,color=0xffffff,rx=0,ry=0,rz=0){
  if(!bins.has(c))bins.set(c,[]);
  bins.get(c).push([x,y,z,w,h,d,rx,ry,rz,color])
 }
 function done(){for(let [k,b] of bins)batch(parent,k,b)}
 return [add,done]
}
function floor(p,c,y,w,d,z=0,color=0xffffff,rx=14,rz=14){
 const t=tex(c).clone();t.repeat.set(rx,rz);t.needsUpdate=true;
 const plane=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map:t,color}));
 plane.position.set(0,y,z);plane.rotation.x=-PI/2;plane.receiveShadow=true;p.add(plane);return plane
}
function garden(parent,town){
 const r=rng(town?87:130),plants={},[a,finish]=terrain(parent);
 function sprout(name,x,z,h){
  (plants[name]??=[]).push([x,z,h,r()*PI])
 }
 const flowers=['flowers_rose','flowers_dandelion_yellow','flowers_viola','flowers_dandelion_white'];
 for(let side of [-1,1]){
  for(let n=0;n<(town?165:380);n++){
   let x=2.68+r()*(town?7:5),z=r()*(town?16:39)-(town?5:24);
   if(town&&((x>3&&z<-.45)||(x>5.2&&z<3.75)))continue;
   let f=flowers[n%4];
   for(let i=0;i<7;i++){
    let X=side*max(2.55,x+r()*.96-.48),Z=z+r()*1.23-.61;
    sprout(i===0&&n%2?f:'default_grass_'+(3+Math.floor(r()*3)),X,Z,.36+r()*.61)
   }
   if(n%14===0&&x>3.8)for(let j=0;j<3;j++)a('oak_leaves',side*(x+j*.63),.25,z,.74,.57+.48*r(),.73,0xbeff74);
  }
  if(town){
   for(let n=0;n<170;n++){let X=side*(2.55+r()*.52),Z=-1-r()*7;sprout(n%13?"default_grass_4":"flowers_rose",X,Z,.39+r()*.41);sprout("default_grass_5",side*(8.3+r()*3),Z,.95)}
   for(let i=0;i<6;i++){
    a('oak_log_top',side*(5.7+i*.6),.12,3.55,.6,.25,.54);
    for(let j=0;j<5;j++){
     let x=side*(5.7+i*.6),z=.45+j*.62;
     a('dirt',x,.03,z,.6,.085,.62,0x905b41);
     sprout('farming_wheat_8',x,z,.87+r()*.38)
    }
   }
   for(let i=0;i<6;i++){
    const x=side*(3.37+i*.34);
    a('oak_leaves',x,.23,-.84,.39,.49,.64,0xc7f575);
    sprout(flowers[i%4],x,-.49,.89)
   }
   for(let i=0;i<4;i++){
    a('oak_log',side*5.33,.5,i+.26,.19,1,.19);
    for(let h of [.33,.74])a('pine',side*5.33,h,i+.76,.115,.145,1,0xc59460)
   }
  }
 }
 finish();
 for(let [name,items] of Object.entries(plants)){
  let geom=new T.PlaneGeometry(1,1),o=new T.Object3D();
  let mesh=new T.InstancedMesh(geom,new T.MeshLambertMaterial({map:tex(name),alphaTest:.48,side:T.DoubleSide}),items.length*2);
  let i=0;for(let [x,z,h,ang] of items)for(let q of [0,PI/2]){
   o.position.set(x,h*.5-.018,z);o.scale.setScalar(h);o.rotation.y=ang+q;o.updateMatrix();mesh.setMatrixAt(i++,o.matrix)
  }
  mesh.receiveShadow=true;mesh.castShadow=town;parent.add(mesh)
 }
}

function sprinter(p){
 const m=group(p),b=m.body=group(m,0,.72),h=m.head=group(b,0,.824),tone=0x86432c,dark=0x20171b,gold=0xffcf0e;
 box(b,0x12191d,0,.39,0,.597,.777,.331);
 box(b,gold,0,.464,0,.545,.676,.372);
 box(b,tone,0,.82,0,.295,.18,.258);
 box(b,0x1e764b,0,.759,.194,.24,.046,.018);
 function label(text,y,w,ht,bg){
  let c=document.createElement('canvas');c.width=384;c.height=100;let ctx=c.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,384,100);ctx.fillStyle='#12151b';ctx.font='bold 85px DejaVu Sans';ctx.textAlign='center';ctx.fillText(text,192,82,358);
  let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  let mesh=new T.Mesh(new T.PlaneGeometry(w,ht),new T.MeshBasicMaterial({map}));mesh.position.set(0,y,.191);b.add(mesh)
 }
 label('JAMAICA',.621,.492,.115,'#ffcc13');label('BOLT',.397,.44,.177,'#ffffff');
 box(h,tone,0,.29,0,.554,.593,.517);
 box(h,dark,0,.579,-.026,.571,.103,.497);
 box(h,dark,0,.425,-.194,.568,.255,.156);
 box(h,0x321b18,0,.042,.212,.441,.098,.12);
 box(h,dark,0,.007,.23,.241,.093,.113);
 box(h,0x461e17,0,.123,.266,.24,.076,.023);
 box(h,0xffe8cd,0,.133,.282,.174,.028,.012);
 box(h,0x9e5231,0,.216,.276,.092,.085,.061);
 for(let i of [-1,1]){
  box(h,tone,i*.28,.236,-.012,.064,.135,.122);
  box(h,0xffeee4,i*.124,.322,.263,.148,.068,.016);
  box(h,dark,i*.119,.32,.274,.067,.068,.014);
  box(h,dark,i*.134,.391,.263,.184,.042,.018).rotation.z=i*.157;
  box(h,dark,i*.246,.482,.237,.071,.107,.041);
  box(h,0x482218,i*.237,.097,.243,.059,.138,.046);
  let q=i>0?'R':'L',arm=m['arm'+q]=group(b,i*.407,.685),el=m['elbow'+q]=group(arm,0,-.363),leg=m['leg'+q]=group(m,i*.149,.72),knee=m['knee'+q]=group(leg,0,-.36);
  box(arm,tone,0,-.128,0,.213,.463,.247);box(el,tone,0,-.133,0,.172,.314,.194);box(el,tone,0,-.33,0,.188,.152,.207);
  if(i<0)box(el,0x36a7ef,0,-.23,0,.182,.041,.203);
  box(leg,0x171923,0,-.126,0,.264,.344,.286);box(leg,gold,i*.135,-.126,0,.013,.249,.043);
  box(leg,tone,0,-.322,0,.224,.13,.238);box(knee,tone,0,-.139,0,.193,.308,.201);
  box(knee,i>0?gold:0x762d91,0,-.297,.054,.22,.112,.356);box(knee,0xfff1bf,0,-.346,.054,.221,.034,.357)
 }
 m.scale.setScalar(1.08);return m
}

function valley(world){
 const [a,done]=terrain(world),r=rng(822),wheels=[],birds=[],sheep=[];
 for(let i=0;i<84;i++){
  let angle=i*2*PI/84,x=sin(angle),z=cos(angle),radius=23+5*r()+6*abs(z),h=Math.floor(6+4*sin(angle*6)+4*r()+3*cos(3*angle));
  for(let j=0;j<6;j++){
   let X=Math.round(x*(radius+3*j)),Z=Math.round(z*(radius+3*j)),H=max(1,Math.floor((h+3)*(.19+j*.175)+r()*2));
   a(j>2?'stone':'dirt',X,H*.5-.28,Z,4,H,4,j>2?0x9aa5bf:0x956f53);
   a(H>16?0xeefaff:'grass_top',X,H-.08,Z,4.04,.45,4.04,H>16?0xffffff:[0x9bcd61,0xc8ed88,0x9fd795][i%3]);
   if(r()<.38&&j<4){
    a('oak_log',X,H+1,Z,.57,2.3,.57);
    for(let q=0;q<3;q++)a('oak_leaves',X,H+1.7+q,Z,3-q,1.33,3-q,0x76bd84)
   }
  }
 }
 for(let [X,Z] of [[-8,-19],[12,14],[17,-11]]){
  for(let k=0;k<7;k++)a(k<2?'cobblestone':'oak_planks',X,k+.5,Z,4-k*.23,1,3.7-k*.15);
  for(let k=0;k<4;k++)a(0x963a22,X,7+k*.55,Z,4-k,.58,4-k);
  let rotor=group(world,X,6,Z+(Z>0?-2.1:2.1));wheels.push(rotor);
  for(let i=0;i<4;i++){
   let blade=group(rotor);blade.rotation.z=i*PI/2;
   box(blade,0x583529,0,1.99,0,.16,4,.15);
   box(blade,0xfff4c4,.44,2.53,0,.78,2.78,.1);
   box(blade,0xba4330,.44,3.64,.01,.79,.28,.15)
  }
  box(rotor,'oak_log_top',0,0,0,.69,.69,.6)
 }
 for(let i=0;i<14;i++){
  let bird=group(world);birds.push(bird);
  for(let side of [-1,1]){let g=group(bird);box(g,0x334565,side*.26,0,0,.55,.079,.19)}
 }
 for(let i=0;i<16;i++){
  let p=group(world,(i%2?-1:1)*(5.4+r()*2.8),0,-14+27*r());sheep.push(p);
  box(p,0xfff4da,0,.65,0,.74,.69,1.12);p.face=group(p,0,.85,.49);
  box(p.face,0xe4bc97,0,0,.22,.47,.49,.43);
  for(let side of [-1,1]){
   box(p.face,ink,side*.165,.07,.443,.074,.065,.02);
   for(let v of [-1,1])box(p,0x795339,side*.215,.2,v*.34,.15,.42,.16)
  }
  p.rotation.y=i*4
 }
 done();
 return t=>{
  wheels.forEach((g,i)=>g.rotation.z=.48*t+i);
  birds.forEach((g,i)=>{g.position.set(18*sin(t*.19+i*.13),7+i%4+sin(t+i),i<8?-16:17);g.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*.55*cos(t*7+i))});
  sheep.forEach((g,i)=>{g.visible=t<13.65||(t>=21.85&&t<27.58?g.position.z< -5.6:t>=27.58&&g.position.z>5);g.face.rotation.x=.45+.65*sin(t*2+i);g.face.rotation.y=.24*cos(t+i)})
 }
}

function landscape(p){
 let [a,done]=terrain(p);
 floor(p,'grass_top',-.014,140,140,0,0xcaff99,108,108);
 const tree=[[-1, 4, -3, 1], [0, 4, -3, 1], [1, 4, -3, 1], [0, 5, -3, 1], [-2, 4, -2, 1], [-1, 4, -2, 1], [0, 4, -2, 2], [1, 4, -2, 1], [2, 4, -2, 1], [-2, 5, -2, 1], [-1, 5, -2, 1], [0, 5, -2, 1], [1, 5, -2, 1], [2, 5, -2, 1], [-1, 6, -2, 1], [0, 6, -2, 1], [1, 6, -2, 1], [-3, 4, -1, 1], [-2, 4, -1, 1], [-1, 4, -1, 3], [2, 4, -1, 1], [3, 4, -1, 1], [-2, 5, -1, 1], [-1, 5, -1, 1], [1, 5, -1, 3], [2, 5, -1, 1], [-2, 6, -1, 1], [-1, 6, -1, 1], [0, 6, -1, 1], [1, 6, -1, 1], [2, 6, -1, 1], [0, 7, -1, 1], [0, 0, 0, 3], [0, 1, 0, 3], [0, 2, 0, 3], [0, 3, 0, 3], [-3, 4, 0, 1], [-2, 4, 0, 2], [0, 4, 0, 3], [2, 4, 0, 2], [3, 4, 0, 1], [-3, 5, 0, 1], [-2, 5, 0, 1], [2, 5, 0, 1], [3, 5, 0, 1], [-2, 6, 0, 1], [-1, 6, 0, 1], [0, 6, 0, 1], [1, 6, 0, 1], [2, 6, 0, 1], [-1, 7, 0, 1], [0, 7, 0, 1], [1, 7, 0, 1], [-3, 4, 1, 1], [-2, 4, 1, 1], [1, 4, 1, 3], [2, 4, 1, 1], [3, 4, 1, 1], [-2, 5, 1, 1], [-1, 5, 1, 3], [1, 5, 1, 1], [2, 5, 1, 1], [-2, 6, 1, 1], [-1, 6, 1, 1], [0, 6, 1, 1], [1, 6, 1, 1], [2, 6, 1, 1], [0, 7, 1, 1], [-2, 4, 2, 1], [-1, 4, 2, 1], [0, 4, 2, 2], [1, 4, 2, 1], [2, 4, 2, 1], [-2, 5, 2, 1], [-1, 5, 2, 1], [0, 5, 2, 1], [1, 5, 2, 1], [2, 5, 2, 1], [-1, 6, 2, 1], [0, 6, 2, 1], [1, 6, 2, 1], [-1, 4, 3, 1], [0, 4, 3, 1], [1, 4, 3, 1], [0, 5, 3, 1]];
 for(let k=0;k<78;k++){
  let x=(k%2?1:-1)*(8.9+R()*17),z=R()*64-37,u=.71+R()*.28;
  if(k>=32)continue;
  for(let [i,j,l,v] of tree)if(v!==2)a(v===3?(k%3?'oak_log':'birch_log'):'oak_leaves',x+i*u,(j+.5)*u,z+l*u,u,u,u,v===3?0xffffff:[0xcafa96,0xffefac,0x99e798][k%3]);
 }
 for(let i=0;i<252;i++)R();
 for(let i=0;i<430;i++){
  const x=(i%2?1:-1)*(2.6+R()*6),z=R()*57-32; if(z>-5&&z<7&&abs(x)<6.8)continue;
  a(0x44982b,x,.13,z,.052,.3,.052);
  a(0xffffff,x,.29,z,.18,.162,.18,[0xff3955,0xffefbf,0xffbb00,0x9576ff][i%4])
 }
 for(let k=0;k<38;k++)a(0xfffdf2,R()*70-35,8+R()*6,-R()*17-13,2+R()*10,.57+R()*.8,3)
 done()
}
function village(p){
 let [a,done]=terrain(p);

 for(const [x,z] of [[-5.6,-4],[5.6,-5],[-3,-11],[3,-13],[0,-19]]){
  function cube(c,i,j,k,t=0xffffff){a(c,x+i,j+.5,z+k,1,1,1,t)}
  for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){
   if(max(abs(i),abs(k))!==2)continue;
   for(let j=0;j<4;j++){
    const post=abs(i)*abs(k)===4;
    if(i===0&&k===2&&j<2)continue;
    if(j===2&&!post&&(abs(i)===1&&k===2||k===0)){
     cube(0x87cfe6,i,j,k);
     if(k===2){
      a(glowWindow,x+i,2.5,z+2.508,.88,.88,.02);
      a('pine',x+i,2.5,z+2.53,.07,1,.04);
      a('pine',x+i,2.5,z+2.53,1,.07,.04);
      a('pine',x+i,1.92,z+2.61,1.08,.16,.31)
     }
    }else cube(post?'oak_log':j?'oak_planks':(i===-1?'moss':'cobblestone'),i,j,k)
   }
  }
  for(let j=0;j<2;j++)a('pine',x,j+.5,z+2.36,1,1,.21,0xc48757);
  for(let i of [-1,1])for(let j of [1.32,1.68])a(glowWindow,x+.18*i,j,z+2.48,.26,.26,.04);
  a(ink,x+.34,.87,z+2.51,.14,.14,.1);
  for(let k=-3;k<=3;k++)for(let i=-3;i<=3;i++){
   let y=4+3-abs(i);
   if(abs(k)===2)for(let j=4;j<y;j++)cube('oak_planks',i,j,k);
   a('pine',x+i,y+.25,z+k,1,.5,1,x<0?0x996246:0x654638);
   a('pine',x+i-Math.sign(i)*.25,y+.75,z+k,i?.5:1,.5,1,x<0?0xb87954:0x855638);
   if(abs(i)===3)a('oak_log',x+i,3.5,z+k,1,1,1,0xffffff,PI/2)
  }
  for(let j=4;j<8;j++)cube('cobblestone',2,j,-1);
  for(let side of [-1,1]){
   a('oak_log_top',x+side*3,3.5,z+3.51,1,1,.03);
   a('pine',x+side,1.23,z+2.7,.16,.6,.16,0xbb7943,-.4);
   a(glowWindow,x+side,1.57,z+2.84,.19,.26,.19)
  }
 }
 for(let i=0;i<29;i++){
  const x=(i-14)*.38,y=3.2+.045*x*x;
  a(ink,x,y,-1.8,.42,.027,.03,0xffffff,0,0,.09*x);
  if(i%2)a(0xffffff,x,y-.25,-1.8,.31,.46,.04,[0xec3a26,0xfab919,0x208ab2][i%3])
 }
 done()
}
const glowWindow=glow(0xffca59,1.3);
function pal(p,town=false){
 const f=group(p),body=f.body=group(f,0,.72),head=f.head=group(body,0,.71);
 const coat=town?0x72402a:0x06b4b4;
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
  const u=.077,skinTone=0xbc846d;
  box(head,skinTone,0,.274,0,8*u,8*u,8*u);
  box(head,0x301e10,0,.546,0,.622,.081,.623);
  box(head,0x402714,0,.422,-.269,.617,.224,.091);
  for(let q of [-1,1])box(head,0x422810,q*.306,.477,-.12,.011,.085,.367);
  box(head,0x100910,0,.389,.312,u*4,u,.018);
  box(head,0x0e080f,-u*.5,.312,.312,u,u,.018);
  box(head,0xd62735,u,.312,.312,2*u,u,.019);
  const drip=f.drip=group(head,0,.274,.332);
  for(const [x,y] of [[0,0],[1,1],[1,2],[0,3]])box(drip,0x2382ff,(x+.5)*u,-(y+.5)*u,0,u+.001,u+.002,.021);
  box(body,skinTone,0,.654,.158,.242,.152,.023);
  box(body,skinTone,0,.543,.159,.127,.071,.021);
  box(body,0x008fa4,0,.055,.155,.497,.08,.016);
  for(let j=0;j<5;j++)box(body,0x02aec8,-.175+j*.075,.371,.157,.043,.32+.053*(j%3),.013);
 }
 f.eyes=[];f.brows=[];
 for(let i of [-1,1]){
  const e=group(head,i*(town?.136:.231),town?.272:.466,town?.277:.313);f.eyes.push(e);
  box(e,0xffffff,0,0,0,town?.153:.154,town?.085:.077,.021);
  box(e,town?0x176442:0x140e0b,town?-i*.019:i*.0385,0,.014,town?.079:.077,town?.085:.077,.018);
  let q=i==1?'R':'L',arm=f['arm'+q]=group(body,i*.386,.605),el=f['elbow'+q]=group(arm,0,-.303);
  box(arm,coat,0,-.089,0,.246,.445,.295);
  box(el,town?coat:0xbc846d,0,-.083,0,.237,.184,.28);box(el,town?skin:0xbc846d,0,-.255,0,.231,.187,.253);
  let leg=f['leg'+q]=group(f,i*.132,.72),knee=f['knee'+q]=group(leg,0,-.36);
  box(leg,town?coat:0x483c9d,0,-.18,0,.249,.367,.271);box(knee,town?0x47322a:0x473b95,0,-.13,0,.248,.29,.266);
  box(knee,0x554c49,0,-.304,.025,.254,.11,.32);
  box(knee,0x403635,0,-.343,.025,.255,.032,.321)
 }
 return f
}
// A single instance buffer for the entire moving crowd.
function crowd(scene){
 const noise=new Uint8Array(8*8*4),rng1=rng(683);
 for(let i=0;i<64;i++){const c=196+Math.floor(rng1()*60);noise.set([c,c,c,255],i*4)}
 const skinMap=new T.DataTexture(noise,8,8);skinMap.needsUpdate=true;
 const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map:skinMap}),5300);
 inst.castShadow=true;inst.frustumCulled=false;scene.add(inst);
 const ob=new T.Object3D(),mat=new T.Matrix4(),tr=new T.Matrix4(),col=new T.Color();let n=0;
 function part(x,y,z,w,h,d,c,angle=0){
  ob.position.set(x,y,z);ob.scale.set(w,h,d);ob.rotation.set(angle,0,0);ob.updateMatrix();
  inst.setMatrixAt(n,mat.multiplyMatrices(tr,ob.matrix));inst.setColorAt(n++,col.set(c))
 }
 return {begin(){n=0},end(){inst.count=n;inst.instanceMatrix.needsUpdate=true;if(n)inst.instanceColor.needsUpdate=true},
  add(j,x,z,angle,t,fall=0){
   const lake=t>=21.85&&t<27.58,phase=j*2.39,breath=sin(t*(2.4+.21*(j%5))+phase);
   const wait=lake?s(22.14+.11*(j%6),22.87+.11*(j%6),t):t<7.1?1:t<14?0:j===0?1-(s(50.37,50.68,t)-s(51.8,52.12,t)):s(47.98,48.63,t);
   const pace=lake?10.3:t<7?2.4:t<14?12.9:5.4;
   const step=sin(t*pace+phase)*(1-wait)*(1-fall),c=[0x46703a,0x3b682e,0x507a3c][j%3],shirt=[0x00a4ac,0x0796a4,0x0da8ae][j%3];
   const lean=lake?wait*(.075+.048*breath+.105*sin(PI*s(25.37,26.76,t))):.045*(1-wait);
   ob.position.set(x,.05*abs(step)+.012*(1+breath)*wait+.33*fall+.19*sin(PI*fall),z);ob.rotation.set(lean-fall*1.56,angle+.065*step+wait*.14*sin(t*1.9+phase),.045*step+.025*wait*breath,'YXZ');ob.scale.setScalar(.98+.05*cos(j*18));ob.updateMatrix();tr.copy(ob.matrix);
   part(0,1.06,0,.525,.786,.287,shirt);
   const base=tr.clone(),neck=new T.Matrix4().makeTranslation(0,1.46,0);
   neck.multiply(new T.Matrix4().makeRotationY(wait*(.22*sin(phase+t*2.6)+(lake?.35*cos(phase+2*t):0))));
   neck.multiply(new T.Matrix4().makeRotationX(.049*step+wait*.09*breath));
   tr.multiply(neck.multiply(new T.Matrix4().makeTranslation(0,-1.46,0)));
   part(0,1.755,.034,.626,.626,.626,c);
   part(0,1.91,.351,.472,.158,.009,0x618347);
   part(-.077,1.828,.354,.468,.079,.009,0x648844);
   part(-.235,2.03,.351,.157,.077,.009,0x365e28);
   part(.213,1.988,.354,.073,.076,.006,0x518135);
   part(0,1.607,.354,.446,.147,.017,0x0b0b0a);
   for(let tooth=0;tooth<4;tooth++){
    part(-.17+.104*tooth,1.555,.367,.093,.041,.014,0xb8a171);
    part(-.154+.1*tooth,1.657,.366,.083,.04,.015,0x675c3d);
   }
   tr.copy(base);part(.154,.966,.155,.064,.285,.025,0x007f89);part(-.16,1.114,.155,.057,.27,.025,0x048e91);part(0,1.379,.15,.174,.13,.026,c);
   part(-.132,.685,.138,.092,.151,.029,0x174375);
   part(.076,.77,.153,.092,.146,.026,0x097782);
   for(const a of [-1,1]){
    part(a*.158,1.779,.364,.156,.078,.022,0x0c0807);
    part(a*.158,1.773,.38,.081,.062,.018,0xf00008);
    let reach=lake?wait*(.87+.38*breath*a+.28*sin(t*4+phase+a)-.81*s(25.6,26.3,t)*(1-s(26.67,27.45,t))):wait*.46;
    let arm=-1.47+reach+.22*step*a+.13*sin(phase+t*3+a)+.75*fall;
    if(j===0&&t>51)arm+=.72*s(51,52.2,t);
    for(let [d,h,w,color] of [[.134,.285,.27,shirt],[.5,.49,.246,c],[.779,.092,.251,0x48833a]])
      part(a*.388,1.36-d*cos(arm),-d*sin(arm),w,h,w,color,arm);
    let leg=step*.56*a;
    part(a*.132,.72-.34*cos(leg),-.34*sin(leg),.254,.69,.268,0x463d99,leg);
    part(a*.132,.72-.64*cos(leg),-.64*sin(leg)+.04,.257,.148,.327,0x595354,leg)
   }
  }}
}
function guardian(p){
 const g=group(p),rnd=rng(144),bins={};
 for(let [name,x,y] of [['base',0,0],['head',0,3.04],['l',-.48,1.39],['r',.48,1.39],['L',-1.212,2.98],['R',1.212,2.98]]){g[name]=group(g,x,y);bins[name]=terrain(g[name])}
 function a(c,x,y,z,...args){
  let name=abs(x)> .96?'LR'[+(x>0)]:y<1.38?'lr'[+(x>0)]:y>3.04?'head':'base';
  bins[name][0](c,x-g[name].position.x,y-g[name].position.y,z,...args)
 }
 const ivory=0xdac9b9,iron=0xb9c6c5,tan=0xb7967c,shade=0x856959,moss=0x558e22;
 function block(x,y,z,w,h,d,c){a(0xffffff,x,y,z,w,h,d,c)}
 function mottled(x,y,z,w,h,d,n,m){
  block(x,y,z,w,h,d,ivory);
  for(let r=0;r<m;r++){
   let c=[ivory,iron,0xe6dad0,0xc8aa93][r%4];
   for(let j=0;j<n;j++)block(x-w/2+(j+.5)*w/n,y+h/2-(r+.5)*h/m,z+d/2+.003,w/n+.001,h/m+.001,.009,rnd()<.22?[0xc2abaa,0xb2bdbb,ivory,tan][Math.floor(rnd()*4)]:c)
  }
 }
 mottled(0,2.41,0,1.93,1.29,.91,17,12);
 mottled(0,1.55,0,1.04,.45,.73,9,4);
 for(let side of [-1,1]){
  mottled(.48*side,.699,0,.6,1.4,.587,5,13);
  block(.48*side,.065,0,.615,.13,.61,shade);
  mottled(1.212*side,1.72,0,.485,2.88,.524,4,23);
  block(1.212*side,3.135,0,.49,.158,.542,shade);
  block(.88*side,1.88,.476,.158,.229,.028,shade);
  block(.88*side,2.976,.476,.168,.152,.028,shade);
 }
 const x=.119;
 mottled(0,3.592,.12,.948,1.184,.81,8,10);
 block(0,4.089,.124,.956,.213,.828,0xc8cbce);
 block(0,3.656,.543,.958,.12,.057,0x462e21);
 for(let side of [-1,1]){
  block(side*.236,3.479,.537,.239,.242,.04,0x240709);
  block(side*.296,3.423,.561,.115,.117,.021,0xb10026);
  block(side*.236,3.3,.545,.242,.115,.042,0x967661)
 }
 block(0,3.11,.625,.239,.487,.222,0x8f746a);
 block(0,3.297,.738,.239,.117,.012,0xb39d8e);
 for(let [ix,iy] of [[-7,0],[-6,0],[-5,0],[-5,1],[-4,1],[-6,2],[-6,3],[-6,4],[-6,5],[-6,6],[-3,3],[-3,5],[-2,6],[-2,7],[-2,8],[-5,7],[-4,7],[-5,8],[-5,9],[-6,10],[-6,11],[-4,10],[-4,11]]){
  block(ix*.11,3.005-iy*.108,.476,.111,.112,.035,rnd()<.35?0x7aaf2d:moss)
 }
 for(let i=0;i<13;i++)block(-.48+.11*Math.round(sin(i*.81)),1.32-.096*i,.314,.116,.126,.033,moss);
 for(let i=0;i<4;i++)block(1.102+i*.063,3.16-.112*i,.284,.18,.14,.046,moss);
 for(let [X,Y,Z] of [[-.247,2.69,.503],[-.564,2.23,.503],[1.337,2.91,.323],[-.437,.88,.351],[-.36,.514,.351]])block(X,Y,Z,.105,.105,.024,0xffcf05);
 Object.values(bins).forEach(b=>b[1]());return g
}
export function friends(scene,rig){
 rig.key.shadow.mapSize.set(2048,2048);const A=miner();scene.add(A);const B=pal(scene),C=pal(scene,true),D=pal(scene,2);D.scale.setScalar(.83);
 const all=[A,B,C,D],sh=all.map(m=>contact(scene,0,0,0,1.53,1.05,.68)),Z=crowd(scene);
 const world=group(scene);landscape(world);const animateWorld=valley(world);
 const street=group(scene);floor(street,'gravel',.001,5,60,0,0xffedcb,6,65);
 const villageSet=group(scene);village(villageSet);garden(villageSet,true);const verge=group(street);garden(verge,false);const G=guardian(scene);
 const dust=air(scene,175,18,7,15,.022),pow=burst(scene,'dirt',48,5,{speed:2.38,size:.104}),star=burst(scene,glow(0xffbe36),32,8,{speed:3.3,size:.069,life:.58});
 const lake=group(scene),water=box(lake,0x21a4cf,0,-.068,1,45,.129,11);
 box(lake,'sand',0,-.068,-4.94,34,.143,.96);
 const ripple=[];for(let i=0;i<82;i++)ripple.push(box(lake,i%2?0x5ccbd8:0x9deaf9,R()*16-8,.009,R()*10-4,.15+R()*.68,.014,.046));
 const splashes=Array.from({length:4},(_,i)=>burst(scene,i%2?0xe1ffff:0x84ceff,18,87+i,{g:8,speed:.95,width:.18,up:1.45,size:.052}));
 const wakes=Array.from({length:40},()=>box(lake,0xbffaff,0,0,0,.1,.012,.12));
 const drops=burst(scene,0x96f9ff,74,2,{g:8,speed:1.82,width:.81,up:1.75,size:.085});
 const track=group(scene);box(track,0xb94526,0,0,0,6,.045,52);
 for(let x of [-3,-1,1,3])box(track,0xffedd0,x,.029,0,.072,.016,52);
 for(let j=0;j<14;j++)box(track,j%2?ink:0xffffff,-2.79+j*.429,.03,1,.428,.021,.394);
 for(let x of [-3,3])box(track,0x353241,x,1.74,1,.12,3.53,.12);
 for(let i=0;i<16;i++)for(let j=0;j<2;j++)box(track,(i+j)%2?ink:0xfdf9de,-2.82+i*.375,3.28+j*.28,1,.38,.28,.15);
 const bolt=sprinter(track),shadowBolt=contact(track,0,0,0,1.6,1,.75);
 const [stad,sealStadium]=terrain(track),rndseat=rng(67);
 for(let side of [-1,1])for(let i=0;i<5;i++){
  let x=side*(5+i*.89),y=i*.56;
  stad(0x254779,x,y+.3,-5,.94,.69,28);
  for(let j=0;j<30;j++){
   let z=-18+j*.87;
   stad([0xffcc17,0x0e9755,0xee503c,0xf6eee6,0x1e70c4][Math.floor(rndseat()*5)],x,y+.89,z,.49,.58,.45);
   for(let a of [-1,1])stad(ink,x-side*.217,y+1.42,z+a*.086,.016,.056,.052);
   stad([0x975035,0xe9a56c,0x703927][j%3],x,y+1.39,z,.418,.438,.43)
  }
 }
 sealStadium();
 const bed=group(scene);
 floor(bed,'oak_planks',.022,11,12,0,0xffffff,6,8);
 for(let i=0;i<6;i++)for(let j=-6;j<=6;j++)box(bed,'oak_planks',j*.76,i*.76,-2.2,.76,.76,.25);
 for(let x of [-3.4,0,3.4])box(bed,'oak_log',x,2,-2,.35,4,.34);
 for(let a of [-1,1]){
  box(bed,0x26376c,a*1.39,2,-2,1.66,1.54,.18);
  box(bed,glowWindow,a*1.39,2.44,-1.88,.34,.35,.05);
  box(bed,ink,a*1.39,2,-1.83,.08,1.52,.09);
  box(bed,ink,a*1.39,2,-1.83,1.69,.08,.09);
  const x=a*.968,cloth=a>0?0xbc2739:0x164d9d,edge=a>0?0xfa6651:0x53bbeb;
  for(let side of [-1,1]){
   for(let end of [-1,1]){
    let h=end<0?1.19:.64;
    box(bed,'oak_log',x+side*.73,h/2,end*1.49,.158,h,.164);
    box(bed,'oak_log_top',x+side*.73,h,end*1.49,.183,.071,.186);
    box(bed,0xffb23e,x+side*.73,h-.1,end*1.49,.168,.053,.174)
   }
   box(bed,'pine',x+side*.7,.378,0,.127,.237,2.93)
  }
  for(let j=0;j<5;j++)box(bed,'oak_planks',x+(j-2)*.286,.757,-1.49,.277,.634,.11);
  box(bed,'pine',x,1.09,-1.49,1.51,.103,.154);
  box(bed,'oak_planks',x,.34,1.48,1.4,.26,.153);
  box(bed,0xffedd9,x,.53,0,1.51,.22,2.94);
  box(bed,cloth,x,.711,.51,1.54,.232,1.92);
  for(let j=0;j<6;j++)for(let k=0;k<7;k++){
   let tone=(j+k)%2?cloth:a>0?0xa92538:0x225db0;
   box(bed,tone,x+(j-2.5)*.25,.824,k*.258-.272,.242,.044,.25);
   if(k===5||k===1)box(bed,edge,x+(j-2.5)*.25,.85,k*.258-.27,.17,.014,.07)
  }
  for(let j=0;j<2;j++)box(bed,edge,x,.72,1.48-j*.075,1.56,.244,.039);
  box(bed,0xffebce,x,.84,-.36,1.552,.12,.22);
  box(bed,0xfff8ec,x,.727,-1.06,1.27,.173,.67);
  box(bed,0xffffff,x,.816,-1.06,1.145,.074,.544);
  for(let side of [-1,1])box(bed,0xc9d9ec,x+side*.53,.852,-1.06,.028,.009,.527);
  const nx=2.43*a;
  box(bed,'pine',nx,.426,-1.27,.971,.85,.86);
  for(let j=0;j<2;j++){box(bed,'oak_planks',nx,.252+j*.361,-.83,.837,.31,.05);box(bed,0xe9a62e,nx,.252+j*.361,-.77,.135,.091,.086)}
  for(let j=0;j<3;j++)box(bed,[0x962c32,0xfdce7b,0x287572][j],nx-a*.23,.9+j*.078,-1.15,.4,.07,.49);
  box(bed,'pine',nx,2.86,-1.79,1.26,.11,.49);
  for(let j=0;j<7;j++)box(bed,[0x1b727e,0xeea232,0xa52e24][j%3],nx+(j-3)*.144,3.15,-1.75,.135,.48+.1*sin(j),.29);

 }
 const decor=group(street),[detail,seal]=terrain(decor);
 for(let side of [-1,1])for(let i=0;i<41;i++){
  let z=i-24,x=side*(2.61+.12*cos(i*11));
  if(i%4!==0)detail('cobblestone',x,.065,z,.35,.19,.95);
  if(i%6===0){
   detail('oak_log',x+side*.29,1.05,z,.21,2.15,.22);
   detail(0x462521,x+side*.29,2.17,z,.59,.096,.58);
   detail(glowWindow,x+side*.29,1.88,z,.42,.42,.395);
   detail(0x462521,x+side*.29,1.64,z,.5,.08,.5);
  }
  if(i%2===0)detail('grass_top',x+side,0,z,1.38,.23,.91,0x87d23d);
 }
 seal();
 const stone=box(scene,'cobblestone',.78,.104,0,.52,.28,.52);
 for(let a of [-1,1]){
  box(bed,'oak_planks',a*4.1,2.05,0,.32,4.32,7);
  box(bed,'oak_log',a*2.69,1.12,-1.54,.11,1.72,.11);
  box(bed,glowWindow,a*2.69,2,-1.54,.29,.41,.29)
 }
 const conf=group(scene);
 const flakes=Array.from({length:80},(_,i)=>box(conf,[0xffbc00,0xe23232,0x00c5da,0x95ec33][i%4],R()*8-4,0,R()*4-3,.046,.131,.03));
 function person(m,x,z,yaw=0){
  m.visible=true;m.position.set(x,0,z);m.rotation.set(0,yaw,0);
  return m
 }
 return (t,cam)=>{
  const idx=cuts.findLastIndex(k=>t>=k),u=t-cuts[idx],k=s(0,1.55,u);
  const park=t>=13.65&&t<21.85,wet=t>=21.85&&t<27.58,inside=t>=32.95&&t<36.72;
  animateWorld(t);world.visible=!inside;track.visible=park;street.visible=!wet&&!park&&!inside;
  lake.visible=wet;bed.visible=inside;G.visible=t>=36.72&&t<39.1;stone.visible=t>=11.35&&t<13.65;
  verge.visible=t<27.58;decor.visible=t<11.33||t>54.7;villageSet.visible=t>=27.58&&!inside;conf.visible=t>=3.05&&t<5||t>=54.68;
  const dusk=s(22,29,t)-s(35,36.72,t);
  scene.fog.color.set(0x8ed9fd).lerp(new T.Color(0xeaa571),dusk);scene.fog.density=.016;
  rig.hemi.color.set(0xb2ccff);rig.hemi.groundColor.set(0xb29add);rig.hemi.intensity=1.68;rig.key.color.set(inside?0xffb553:0xffdfae);rig.rim.intensity=3.85;
  rig.key.intensity=inside?3.5:4.95;rig.set(0,1,t>7.1&&t<13.65?(t-7.1)*2.65-11.4:0,15,[-.88,.84,.43],[.68,.27,-1]);rig.bounce.color.set(0xb5caff);rig.bounce.intensity=.95;
  rig.opts.ray=.07;rig.opts.sun=[.89,1.14];rig.opts.exposure=inside?1.16:1.05;rig.opts.bloom=.23;
  dust(t);Z.begin();
  for(let i=0;i<all.length;i++){
   let m=all[i];m.visible=false;m.rotation.set(0,0,0);
   m.body.rotation.set(0,0,0);m.head.rotation.set(0,0,0);
   m.elbowL.rotation.set(0,0,0);m.elbowR.rotation.set(0,0,0);stride(m,0,0);m.armL.rotation.z=-.12;m.armR.rotation.z=.12;
   m.body.rotation.x=.023*sin(t*4+i);m.head.rotation.z=.063*cos(t*3+i);
  }
  let scare=wet||t>=7.1&&t<13.65||t>=37.5&&t<41.62||t>=46.58&&t<50;
  let brave=t>=43.45&&t<54.68;
  A.act({smile:scare?-.77:brave?-.13:.95,open:scare?.71:brave?.09:.84,brow:scare?.86:brave?-1:.14,lookX:.25*sin(t*4),blink:blink(t%3.13,1.34),wide:scare?.56:.07});
  A.fringe.rotation.x=.072*sin(7*t);A.cords.forEach((g,i)=>g.rotation.z=.12*cos(t*6+i));
  B.drip.scale.y=1+.036*sin(9*t);B.drip.rotation.z=.021*sin(11*t);B.eyes.forEach(e=>e.scale.y=(t>34.85&&inside)?.05:1-.94*blink(t%3.2,.86));
  B.brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(scare?-.27:brave?.35:.07));
  flakes.forEach((f,i)=>{f.position.y=5-((i*.713+t*2)%5);f.rotation.set(t*4,i+t*2,t+i)});
  const shot=(eye,at,fov=39,tilt=0)=>{eye[0]+=.115*k;aim(cam,eye,at,fov-2.4*k,tilt)};
  const run=(m,x,z,d,speed=1)=>{person(m,x,z);stride(m,d,speed);let ph=d*PI/.58;m.body.rotation.x=.19+.055*cos(2*ph);m.body.rotation.y=.24*sin(ph);m.body.rotation.z=.07*cos(ph);m.head.rotation.x=-.17+.035*sin(2*ph);m.head.rotation.y=-.16*sin(ph);m.position.y+=.065*sin(ph)**2*speed;for(let side of ['L','R']){m['elbow'+side].rotation.x-=.59*speed;m['arm'+side].rotation.x+=.22*speed}};
  function army(z,cols=10){for(let j=0;j<100;j++){
    let row=Math.floor(j/cols),offset=(j%cols-(cols-1)/2)*1.09;
    let q=clamp((t-21.85-.11*(j%6))/1.02),dist=wet?-2.1*(1-q)**2:t<7.1?.015*sin(j):.31*sin(j*17)+.16*sin(.94*t+j);
    Z.add(j,offset+.13*sin(j*19)+(wet?0:.09*cos(t*1.47+j)),z-row*1.21+dist+.085*sin(9*j),wet?-.066*offset:0,t)
  }}
  pow(t-12.5,.8,.25,1.32);star(t-52.74,.21,1.46,.93);
  for(let splash of splashes)splash(-1);drops(-1);
  if(t<7.1){
   person(A,-.48,0);person(B,.61,-.1);army(-3.7);
   A.armL.rotation.z=-.18-2.31*s(.65,1.55,t);
   B.armR.rotation.z=.16+2.17*s(5.05,5.62,t);
   B.elbowR.rotation.z=.43*sin(t*12)*(s(5,5.4,t)-s(6.3,6.7,t));B.head.rotation.z=.15*sin(t*4);B.position.y+=.19*sin(PI*s(5,5.58,t));
   if(idx===0)B.visible=false;if(idx===0)shot([-.29,1.64,1.86+k*.55],[-.46,1.71,0],39);
   if(idx===1)shot([3.12-k*3,6+k*3.1,5],[0,.33,-5],49);
   if(idx===2)shot([-.51,.42,4.35-k*.46],[0,1.23,0],43);
   if(idx===3)shot([-1.29,1.52,2.8],[.21,1.35,0],42);
   if(idx===4)A.visible=false;if(idx===4)shot([.91,1.72,1.74],[.61,1.62,0],39,.07);
  }else if(t<13.65){
   let d=(t-7.1)*2.65,z=d-11.4,f=s(11.78,12.56,t);
   run(A,-.67,z,d);run(B,.74,min(.85,z-.69),d+.1,1-f);
   army(z-4.32);
   B.rotation.x=1.51*f;B.position.y+=.3*sin(f*PI)+.323*f;B.armR.rotation.z+=f*.85;B.armL.rotation.z-=f*.85;
   B.armR.rotation.x-=f*1.93;B.armL.rotation.x-=f*1.93;B.kneeL.rotation.x+=.93*sin(PI*f);B.legR.rotation.x+=.57*sin(PI*f);B.head.rotation.x=-.14*f;
   B.body.rotation.x*=1-f;
   A.head.rotation.y=.96*s(11.5,12.66,t);
   if(idx===5)shot([.17+.16*sin(4*t),1.18+.035*sin(15*t),z+4.45],[0,1.12,z],39);
   if(idx===6)shot([2.58,5.94,z+4.25],[0,1,z-4.55],54,-.056);
   if(idx===7)shot([-2.34,1.46,z+1.9],[-.11,1.43,z-.85],41);
   if(idx===8)shot([3.58,.83,z+1.12],[.75,.91,z-.34],43,-.045);
   if(idx===9){shot([3.87,1.01,3.29],[.72,.53,1.84],42);shake(cam,t,.029*(1-s(12.45,12.84,t)))}
  }else if(park){
   let fast=t<18.87,z=min(1.5,(t-20.66)*2.25);
   if(fast){
    let d=t-13.65,after=max(0,t-16.1),pos=1+4.25*(min(0,t-16.1)+after-.177*after*after),effort=1-s(16.2,18.86,t);
    run(bolt,-.58,pos,pos+10,effort);
    bolt.body.rotation.x=.18*effort+.36*sin(PI*s(15.88,16.38,t));
    bolt.head.rotation.y=.86*s(16.16,16.89,t)-.42*s(17.85,18.8,t);
    bolt.head.rotation.x=-.14*effort;
    bolt.armL.rotation.z=-.12;bolt.armR.rotation.z=.12;
    bolt.elbowL.rotation.x=-1.32*effort-.36;bolt.elbowR.rotation.x=-1.28*effort-.41;
    bolt.armL.rotation.x+=.39*effort;bolt.armR.rotation.x+=.39*effort;
    let phase=(pos-1)*PI/.86+1.84;
    for(let [i,q] of ['L','R'].entries()){
      let v=phase+PI*i;
      bolt['leg'+q].rotation.x=effort*(-.35-.94*sin(v));
      bolt['knee'+q].rotation.x=effort*(.135+1.48*max(0,cos(v))+.45*max(0,sin(v)));
      bolt['arm'+q].rotation.x=.18+.91*effort*sin(v);
    }
    bolt.position.y=.02+effort*(.096*sin(phase)**2-.027);
    shadowBolt.position.set(-.58,.052,pos);
    if(t<15.03)shot([.45-.78*k,1.16,pos+2.96],[-.58,1.56,pos],38,-.036);
    else if(t<16.48)shot([3.62,1.01,2.91],[-.58,1.1,pos],42,-.061);
    else shot([.27+1.2*k,1.47,pos+3.21],[-.58,1.41,pos],39);
   }else{bolt.visible=false;run(B,.51,z,(t-18.87)*1.72,1-s(21,21.34,t));B.head.rotation.x=.14;B.body.rotation.x=.36;}
   shadowBolt.visible=fast;
   if(idx===13)shot([1.86,1.06,z+3.3],[.53,1.12,z],42);
   if(idx===14){B.body.rotation.x=.52+.14*cos(14*t);B.head.rotation.x=-.37;B.armL.rotation.x=-.49;B.armR.rotation.x=-.48;}if(idx===14)shot([-.24,1.35,z+2.88],[.51,1.36,z],42,.045);
  }else if(wet){
   ripple.forEach((o,i)=>{o.scale.x=.36+.3*sin(i+t*4);o.position.y=.017+.01*sin(i+t*2)});
   army(-5.32);let z=-3.77+(t-21.85)*1.61;
   for(let [i,m] of [A,B].entries()){
    let X=i?.71:-.77,Z=z-i*(.38+.14*(t-21.85)),rate=i?9.7:7.45,cycle=(t-21.85)*rate+i;
    person(m,X,Z);m.rotation.x=i?.71:1.015;
    m.position.y=(i?-1.04:-.64)+.074*cos(2*cycle);m.body.rotation.y=.24*sin(cycle);
    m.head.rotation.x=-m.rotation.x+.08*sin(cycle);m.head.rotation.y=-.25*sin(cycle)+.67*(s(23.26,23.66,t)-s(24.07,24.55,t))*(i?-1:1);
    for(let j=0;j<2;j++){
     let side=j?'R':'L',sign=j?1:-1,v=cycle+j*PI;
     m['arm'+side].rotation.x=i?-1.89-.57*cos(v):-1.55-1.36*cos(v);m['arm'+side].rotation.z=sign*(i?.33+.17*sin(v):.52+.38*sin(v));
     m['elbow'+side].rotation.x=-.42-.59*max(0,sin(v));m['leg'+side].rotation.x=.33*sin(2*cycle+PI*j);
     m['knee'+side].rotation.x=.55*max(0,cos(2*cycle+PI*j));
     let age=((v+PI*.34)%(2*PI))/rate;
     splashes[2*i+j](age,X+.51*sign,.016,Z+1.26-1.61*age);
     for(let l=0;l<10;l++){
      let w=wakes[20*i+10*j+l],a=(t*1.31+.1*l)%1;
      w.position.set(X+sign*(.31+a*.59),.032+.008*sin(7*a),Z+.96-1.7*a);w.scale.set(.1*(1-a),.012,.25*(1-a));w.rotation.y=-sign*.42
     }
    }
   }
   if(idx===15)shot([3.56,5.42,7.72],[0,.21,-2.35],49);
   if(idx===16)shot([1.14,.92,z+3.78],[.31,.32,z+.69],34);
   if(idx===17)shot([-.55,1.49,-2.72-.55*k],[-.48,1.31,-5.76],36);
  }else if(t<32.95){
   if(t<30.05){
    person(A,-.79,1.7,2.84);person(B,.65,1.45,3.36);
    A.armR.rotation.x=-1.62;
    if(idx===18){B.visible=false;shot([-1.43,1.92,-.66],[-.71,1.57,1.48],39);}
    else shot([-1.15+k,4.5+k*2.28,7.22],[0,2.35,-3],57);
   }else{
    person(A,-.77,.29,.92);person(B,-1.72,-.11,.79);person(C,.63,-.08,-1);person(D,1.53,-.32,-.7);
    A.armR.rotation.x=-1.23+.37*cos(t*11);A.armL.rotation.x=-1.21-.34*cos(t*11);
    for(let [j,m] of [C,D].entries()){
     m.armL.rotation.x=m.armR.rotation.x=-.51;m.elbowL.visible=m.elbowR.visible=false;
     m.head.rotation.x=.21*sin((t-j*.32)*8);m.head.rotation.y=.48*(s(30.8,31.19,t)-s(31.6,32.12,t))*(j?-1:1);
     m.body.rotation.x=.12*sin(PI*s(31+j*.39,31.66+j*.39,t));m.eyes.forEach(e=>e.scale.y=1-.91*blink(t,31.47+j*.46))
    }
    if(idx===20)shot([1.08,1.47,3.25],[-.57,1.44,.05],39);
    else shot([-.65,1.58,2.53],[.68,1.46,0],39);
   }
  }else if(inside){
   let rest=s(34.41,34.99,t);
   person(A,-.96,-.69);A.position.y=.76;A.head.rotation.y=.68;
   person(B,.97,mix(-.58,1.09,rest));B.rotation.x=-1.57*rest;B.position.y=.81+.31*rest+.026*sin(t*6);B.legL.rotation.x=-.45*sin(rest*PI);B.armL.rotation.z=-.1-.56*sin(rest*PI);B.armR.rotation.z=.1+.56*sin(rest*PI);
   if(idx===22)shot([.61,3.89,5.9],[0,1.21,0],44);
   else shot([1.44,2.75,.37],[.95,1.18,-.61],42,-.09);
  }else if(t<46.58){
   let hide=s(40,40.81,t)*(1-s(41.34,42.14,t));person(A,-.53,0);person(B,.68-hide*.89,-.04-hide*.89);
   if(G.visible){let progress=s(36.72,38.19,t),step=sin(progress*2*PI);
    G.position.set(1.83,.065*step*step,-2.93+progress*1.22);G.rotation.y=-.19;
    G.l.rotation.x=step*.27;G.r.rotation.x=-step*.27;G.L.rotation.x=-step*.21-.21*progress;G.R.rotation.x=.21*step-.13*progress;
    G.head.rotation.y=-.33*s(37.42,38.35,t);G.head.rotation.x=.29*s(37.65,38.45,t);}
   A.head.rotation.y=t<41.6?.75:.44*sin(3*t);
   B.armR.rotation.z=.15+2.05*(s(39,39.34,t)-s(40,40.56,t));B.elbowR.rotation.z=.56*sin(13*(t-39.3))*(s(39.21,39.41,t)-s(39.95,40.19,t));
   if(hide>0){stride(B,hide*1.25,abs(sin(PI*hide)));B.body.rotation.x=.32*hide;B.head.rotation.y=.75*hide}
   A.body.rotation.y=.26*sin(t*3);A.head.rotation.z=.093*cos(t*4);
   if(idx===29){A.armR.rotation.x=-1.36*s(43.45,44,t);A.elbowR.rotation.x=-.99*s(43.85,44.3,t)}
   if(idx===24)shot([.48,1.95,7.03],[.88,2.06,-.64],39);
   if(idx===24)G.position.x=2.08; if(idx===25){shot([1.44,2.91,1.88],[1.83,3.15,-1.71],41);A.visible=B.visible=false;}
   if(idx===26)shot([.25,1.35,3.51],[.29,1.31,0],42);
   if(idx===27)shot([1.11,1.62,2.79],[-.35,1.55,-.31],37);
   if(idx===28){A.armL.rotation.z=-1.14;A.armR.rotation.z=1.14;shot([-.63,1.39,3.76],[0,1.24,0],42)}
   if(idx===29)shot([.24,1.78,2.06],[-.53,1.72,.01],39);
   if(idx===30){B.position.set(.6,0,0);A.armR.rotation.z=.1+.245*s(45.14,45.81,t);B.armL.rotation.z=-.1-.245*s(45.14,45.81,t);shot([-.14,1.24,2.96],[0,1.38,.04],42)}
  }else if(t<54.68){
   const arrive=s(48.9,50.21,t),hit=s(52.49,52.76,t),fall=s(52.75,53.76,t);
   person(B,0,0,.14);person(A,-1.04,3.58*(1-arrive)-.11,-.14);
   if(t<48.9)A.visible=false;
   if(arrive>0&&arrive<1){stride(A,3.69*arrive,1);A.rotation.y=PI}
   for(let j=0;j<10;j++){
    let a=j*PI/5,rad=j===0?2.35-.91*s(50.47,52.1,t)+fall*1.53:4.06-1.34*s(46.58,48.64,t);
    if((t>=50.12&&[1,2,3,4].includes(j))||(idx===33&&[4,5,6,7].includes(j)||idx===32&&j<2))continue;Z.add(j,sin(a)*rad,cos(a)*rad,a+PI,t,j===0?fall:0)
   }
   const prep=s(51.12,51.99,t),recover=s(52.87,53.75,t),coil=prep-hit;
   B.position.y=-.156*coil-.095*sin(PI*recover)+.045*sin(hit*PI);
   B.position.z=.46*hit-.14*coil;B.legR.rotation.x=.53*coil+.28*hit;B.kneeR.rotation.x=.63*coil;
   B.legL.rotation.x=-.71*coil-.48*hit;B.kneeL.rotation.x=.76*coil;
   B.armR.rotation.x=.83*coil-1.76*hit+1.27*recover;
   B.elbowR.rotation.x=-1.93*coil-.41*recover;B.armL.rotation.x=-1.04*prep+.92*hit;
   B.elbowL.rotation.x=-.78*prep;
   B.body.rotation.y=.69*coil-.49*hit+.4*recover;B.body.rotation.x=.22*coil+.25*(hit-recover);
   B.head.rotation.y=-.48*coil+.26*hit;B.head.rotation.x=-.23*prep;
   A.armR.rotation.x=-1.47*arrive;A.elbowR.rotation.x=-.38*arrive;
   if(idx===31)shot([.57,10.51,4.92],[0,.25,0],51,.035);
   if(idx===32)shot([.55,1.63,1.52],[.02,1.57,0],45);
   if(idx===33)shot([-1.85,2.24,-1.51],[-.86,1.18,1.09],54);
   if(idx===34)shot([-.44,1.68,1.38],[0,1.62,0],38);
   if(idx===35)shot([2.6,1.68,.59],[.11,1.26,.48],47,-.039);
   if(idx===36){shot([2.62,1.56,.56],[0,1.27,.48],46);shake(cam,t,.04*(s(52.68,52.75,t)-s(52.75,53.18,t)))}
   if(idx===37)shot([3.48,2.56,1.09],[0,.84,1.31],51);
  }else{
   person(A,-.61,0);person(B,.62,.03);
   const cheer=s(54.72,55.49,t)-s(57.04,57.63,t);
   A.position.y=.27*sin(PI*s(55.1,55.7,t));B.position.y=.27*sin(PI*s(55.22,55.82,t));A.armL.rotation.z=-.11-2.42*cheer;B.armR.rotation.z=.13+2.59*cheer;
   A.armR.rotation.z=.31+.67*cheer;B.armL.rotation.z=-.21-.64*cheer;
   if(idx===38)shot([.86,1.23,4.73],[0,1.07,0],39);
   if(idx===39)shot([-1.09,.48,3.29],[.02,1.49,0],42);
   if(idx===40){A.head.rotation.z=.16;A.armR.rotation.x=-1.28*s(57.77,58.59,t);shot([-.11,1.67,2.81],[0,1.53,.06],38)}
  }
  Z.end();all.forEach((m,i)=>{sh[i].visible=m.visible&&!inside&&!wet;sh[i].position.set(m.position.x,.049,m.position.z)});
 }
}
