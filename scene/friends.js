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
function landscape(p){
 let [a,done]=terrain(p);
 floor(p,'grass_top',-.014,140,140,0,0x85cc46,108,108);
 for(let k=0;k<78;k++){
  let x=(k%2?1:-1)*(6.6+R()*17),z=R()*64-37,h=1.9+R()*3.6;
  a(k%3?'oak_log':'birch_log',x,h/2,z,.64,h,.64);
  for(let i=0;i<3;i++)a('oak_leaves',x,h+i*.89,z,3.8-i*.88,1.13,3.8-i*.88,[0x569239,0x64ad34,0x8dc437][i]);
 }
 for(let i=0;i<84;i++){
  let x=R()*78-39,z=-32-R()*20,h=2+R()*12;
  a(0xffffff,x,h/2,z,5,h,4,0x688b7c);
  a(0xffffff,x,h,z,5.1,.55,4.1,0x9cce71);
  a(0xffffff,x,h+1,z,3,2,3,0x629174)
 }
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
 for(const [x,z,roof] of [[-5,-4,0xab3926],[5,-5,0x245875],[-2.45,-10,0xd04a21],[3,-12,0x56685c],[0,-18,0x943534]]){
  a('cobblestone',x,.42,z,4.66,.84,4.1);
  for(let j=0;j<3;j++)a('oak_planks',x,1.24+j*.91,z,4.46,.94,4);
  for(let side of [-1,1]){
   for(let f of [-1,1])a('oak_log',x+side*2.13,1.83,z+f*1.92,.32,3.65,.32);
   let X=x+1.31*side;
   a(ink,X,1.94,z+2.06,1.1,1.27,.15);
   for(let r of [-1,1])for(let q of [-1,1])a(glowWindow,X+r*.221,1.94+q*.25,z+2.15,.38,.43,.06)
   a(0x592715,X,1.23,z+2.17,1.32,.29,.36);
   for(let i=0;i<5;i++)a(i%2?0xe7353a:0x388521,X-.47+i*.23,1.46,z+2.19,.2,.25,.2);
  }
  a(0x522b16,x,1.12,z+2.06,.96,2.24,.12);a(0xeaa137,x+.31,1.09,z+2.15,.14,.14,.11);
  for(let i=0;i<6;i++)a(roof,x,3.57+i*.335,z,5.46-i*.87,.389,4.83);
  a('stone',x+1.25,4.87,z,.58,1.85,.63);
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
 const coat=town?0x853641:0x04b8d4;
 box(body,coat,0,.353,0,.51,.712,.31);
 box(body,0x182444,0,.094,0,.535,.104,.34);
 box(body,0xffac20,0,.089,.185,.147,.105,.027);
 box(body,town?0xf3bf67:0x07899e,0,.66,0,.56,.14,.398);
 if(town)box(body,0xff7320,.157,.494,.165,.105,.239,.04);
 if(town){
  box(head,skin,0,.237,0,.569,.532,.535);box(head,0x622d15,0,.455,-.02,.609,.164,.56);
  box(head,0x59200c,0,.272,-.24,.59,.38,.123);box(head,0x814b1a,0,.582,0,.646,.154,.625);
  box(head,0xe6b453,0,.491,.031,.94,.085,.89);box(head,0x99552b,0,.69,0,.498,.083,.5)
 }else{
  const dirt=tex('dirt').clone();dirt.repeat.set(.55,.55);dirt.needsUpdate=true;
  const mud=new T.MeshLambertMaterial({map:dirt,color:0xffcead});
  box(head,mud,0,.266,0,.673,.661,.648);
  box(head,0x7b411e,0,.294,.322,.586,.392,.018);
  for(let j=0;j<9;j++)box(head,[0x603318,0x955529,0x743c18][j%3],-.296+j*.074,.551-(j%3)*.018,.326,.075,.088+(j%3)*.036,.019);
  box(head,0x210e0e,0,.141,.344,.324,.228,.018);
  box(head,0xa92f25,0,.071,.357,.247,.072,.012);
  box(head,0xff7277,-.037,.092,.366,.171,.041,.01);
  box(head,0xfff9df,-.076,.216,.359,.109,.05,.012);
  const drip=f.drip=group(head,.113,.098,.381);
  box(drip,0x13b5ff,0,-.126,0,.075,.256,.047);
  box(drip,0x98f6ff,-.012,-.114,.024,.023,.222,.006);
  box(drip,0x2acbff,0,-.254,0,.088,.078,.056);
  box(body,0x008fa4,0,.055,.155,.497,.08,.016);
  for(let j=0;j<5;j++)box(body,0x02aec8,-.175+j*.075,.371,.157,.043,.32+.053*(j%3),.013);
 }
 f.eyes=[];f.brows=[];
 for(let i of [-1,1]){
  if(town)box(head,0x7a3214,i*.264,.35,.224,.074,.193,.12);
  const e=group(head,i*(town?.136:.166),town?.229:.365,town?.277:.349);f.eyes.push(e);
  box(e,0xffffff,0,0,0,town?.153:.245,town?.143:.176,.021);
  box(e,0x140e0b,town?-i*.019:i*.068,0,.014,town?.079:.102,town?.125:.177,.018);
  if(town)box(e,0xffffff,-.031,.033,.028,.027,.028,.011);
  f.brows.push(box(head,0x502610,i*(town?.136:.17),town?.34:.492,town?.287:.355,town?.165:.174,.032,.028));
  if(town)box(head,0xf59266,i*.194,.122,.272,.093,.034,.017);
  let q=i==1?'R':'L',arm=f['arm'+q]=group(body,i*.386,.605),el=f['elbow'+q]=group(arm,0,-.303);
  box(arm,coat,0,-.089,0,.246,.445,.295);
  box(el,town?coat:0xbb7440,0,-.083,0,.237,.184,.28);box(el,town?skin:0xb56932,0,-.255,0,.231,.187,.253);
  let leg=f['leg'+q]=group(f,i*.132,.72),knee=f['knee'+q]=group(leg,0,-.36);
  box(leg,0x3545a6,0,-.18,0,.249,.367,.271);box(knee,0x313e96,0,-.13,0,.248,.29,.266);
  box(knee,ink,0,-.279,.035,.258,.157,.36);
  box(knee,0xeceae1,0,-.335,.04,.259,.052,.37)
 }
 f.mouth=box(head,0x371513,0,.132,.345,.314,.053,.015);
 if(town){box(head,0x59311a,0,.042,.248,.54,.168,.105);box(head,skin,0,.172,.32,.111,.137,.109)}
 return f
}
// A single instance buffer for the entire moving crowd.
function crowd(scene){
 const noise=new Uint8Array(8*8*4),rng1=rng(683);
 for(let i=0;i<64;i++){const c=196+Math.floor(rng1()*60);noise.set([c,c,c,255],i*4)}
 const skinMap=new T.DataTexture(noise,8,8);skinMap.needsUpdate=true;
 const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map:skinMap}),4200);
 inst.castShadow=true;inst.frustumCulled=false;scene.add(inst);
 const ob=new T.Object3D(),mat=new T.Matrix4(),tr=new T.Matrix4(),col=new T.Color();let n=0;
 function part(x,y,z,w,h,d,c,angle=0){
  ob.position.set(x,y,z);ob.scale.set(w,h,d);ob.rotation.set(angle,0,0);ob.updateMatrix();
  inst.setMatrixAt(n,mat.multiplyMatrices(tr,ob.matrix));inst.setColorAt(n++,col.set(c))
 }
 return {begin(){n=0},end(){inst.count=n;inst.instanceMatrix.needsUpdate=true;if(n)inst.instanceColor.needsUpdate=true},
  add(j,x,z,angle,t,fall=0){
   const step=sin(t*9+j*5),c=[0x56924d,0x448748,0x609a50][j%3],shirt=[0x00a4ac,0x0796a4,0x0da8ae][j%3];
   ob.position.set(x,.058*abs(step)+.314*fall,z);ob.rotation.set(-fall*1.56,angle,.041*step,'YXZ');ob.scale.setScalar(.98+.05*cos(j*18));ob.updateMatrix();tr.copy(ob.matrix);
   part(0,1.06,0,.525,.786,.287,shirt);
   part(0,1.755,.034,.626,.626,.626,c);
   part(0,1.94,.351,.216,.085,.012,0x579043);
   part(-.233,1.876,.352,.157,.078,.012,0x417136);
   part(.192,1.987,.352,.081,.152,.014,0x7abd56);
   part(.188,1.579,.352,.083,.079,.012,0x538833);
   part(0,1.593,.356,.306,.082,.023,0x214124);
   part(0,1.544,.354,.157,.046,.017,0x294825);
   part(0,1.68,.359,.144,.102,.035,0x497538);
   part(.154,.966,.155,.064,.285,.025,0x007f89);part(-.16,1.114,.155,.057,.27,.025,0x048e91);part(0,1.379,.15,.174,.13,.026,c);
   part(-.132,.685,.138,.092,.151,.029,0x174375);
   part(.076,.77,.153,.092,.146,.026,0x097782);
   for(const a of [-1,1]){
    part(a*.158,1.773,.354,.154,.089,.022,0x10221b);
    part(a*.219,1.709,.358,.049,.056,.028,0x426932);
    part(a*.388,1.331+.052*step*a,(j===0&&t>51?.19:.366),.248,.814,.254,c,(j===0&&t>51?-.55:-1.57)+.14*step*a);
    part(a*.388,1.337,.091,.26,.332,.27,shirt,-1.57);
    part(a*.388,1.34+.052*step*a,(j===0&&t>51?.26:.61),.253,.071,.26,0x48833a,(j===0&&t>51?-.55:-1.57)+.14*step*a);
    part(a*.132,.34,-.157*step*a,.254,.738,.268,0x463d99,step*.46*a);
    part(a*.132,.086+.08*abs(step),-.278*step*a+.04,.257,.148,.327,0x2d2942)
   }
  }}
}
function guardian(p){
 const g=group(p);
 box(g,'stone',0,2.1,0,1.6,1.5,.84);box(g,0x32565c,0,2.65,0,2.04,.4,1.03);
 box(g,0x90a1a3,0,3.31,0,1.05,1.02,.95);box(g,ink,0,3.31,.478,.94,.33,.09);
 box(g,0xd38731,0,3.89,0,1.27,.21,1.13);box(g,0x284d55,0,4.13,0,.74,.32,.65);
 for(let u of [-1,1]){
  box(g,glow(0x4effed,2),.248*u,3.3,.54,.252,.102,.044);
  box(g,'stone',u*.45,.76,0,.719,1.53,.71);
  box(g,0x284f55,u*.45,.22,.07,.84,.45,1.07);
  box(g,'cobblestone',u*1.22,1.93,0,.69,1.85,.77);
  box(g,0xb17a35,u*1.22,1.3,0,.752,.24,.81);
 }
 box(g,0x224450,0,2.09,.468,.65,.65,.14).rotation.z=.785;
 box(g,glow(0x35ffff),0,2.09,.568,.378,.38,.14).rotation.z=.785;return g
}
export function friends(scene,rig){
 rig.key.shadow.mapSize.set(1536,1536);const A=miner();scene.add(A);const B=pal(scene),C=pal(scene,true),D=pal(scene,true);D.scale.setScalar(.83);
 const all=[A,B,C,D],sh=all.map(m=>contact(scene,0,0,0,1.53,1.05,.68)),Z=crowd(scene);
 const world=group(scene);landscape(world);
 const street=group(scene);floor(street,'gravel',.001,5,60,0,0xffe5bb,6,65);
 const villageSet=group(scene);village(villageSet);const G=guardian(scene);
 const dust=air(scene,175,18,7,15,.022),pow=burst(scene,'dirt',48,5,{speed:2.38,size:.104}),star=burst(scene,glow(0xffbe36),32,8,{speed:3.3,size:.069,life:.58});
 const lake=group(scene),water=box(lake,0x21a4cf,0,-.068,1,45,.129,11);
 box(lake,'sand',0,-.068,-4.94,34,.143,.96);
 const ripple=[];for(let i=0;i<82;i++)ripple.push(box(lake,i%2?0x5ccbd8:0x9deaf9,R()*16-8,.009,R()*10-4,.15+R()*.68,.014,.046));
 const drops=burst(scene,0x96f9ff,74,2,{g:8,speed:1.82,width:.81,up:1.75,size:.085});
 const track=group(scene);box(track,0xb94526,0,0,0,6,.045,52);
 for(let x of [-3,-1,1,3])box(track,0xffedd0,x,.029,0,.072,.016,52);
 for(let j=0;j<14;j++)box(track,j%2?ink:0xffffff,-2.79+j*.429,.03,1,.428,.021,.394);
 for(let x of [-3,3])box(track,0x353241,x,1.74,1,.12,3.53,.12);
 for(let i=0;i<16;i++)for(let j=0;j<2;j++)box(track,(i+j)%2?ink:0xfdf9de,-2.82+i*.375,3.28+j*.28,1,.38,.28,.15);
 const bed=group(scene);
 floor(bed,'oak_planks',.022,11,12,0,0xffffff,6,8);
 for(let i=0;i<6;i++)box(bed,'oak_planks',0,i*.76,-2.2,11,.75,.25);
 for(let x of [-3.4,0,3.4])box(bed,'oak_log',x,2,-2,.35,4,.34);
 for(let a of [-1,1]){
  box(bed,0x26376c,a*1.39,2,-2,1.66,1.54,.18);
  box(bed,glowWindow,a*1.39,2.44,-1.88,.34,.35,.05);
  box(bed,ink,a*1.39,2,-1.83,.08,1.52,.09);
  box(bed,ink,a*1.39,2,-1.83,1.69,.08,.09);
  box(bed,0x6c321b,a*.968,.252,0,1.54,.485,3);
  box(bed,0xffedd9,a*.968,.564,0,1.51,.17,2.94);
  box(bed,a>0?0xbb283a:0x115a90,a*.968,.71,.51,1.54,.25,1.92);
  box(bed,0xfffafa,a*.968,.74,-1.08,1.18,.21,.675)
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
  world.visible=!inside;track.visible=park;street.visible=!wet&&!park&&!inside;
  lake.visible=wet;bed.visible=inside;G.visible=t>=36.72&&t<39.1;stone.visible=t>=11.35&&t<13.65;
  decor.visible=t<11.33||t>54.7;villageSet.visible=t>=27.58&&!inside;conf.visible=t>=3.05&&t<5||t>=54.68;
  const dusk=s(22,29,t)-s(35,36.72,t);
  scene.fog.color.set(0x8ed9fd).lerp(new T.Color(0xeaa571),dusk);scene.fog.density=.021;
  rig.hemi.intensity=inside?1.15:1.44;rig.key.color.set(inside?0xffb553:0xffe9bf);rig.rim.intensity=2.65;
  rig.key.intensity=inside?2.8:3.65;rig.set(0,1,t>7.1&&t<13.65?(t-7.1)*2.65-11.4:0,14,[-.78,.85,.49]);rig.bounce.intensity=.74;
  rig.opts.ray=0;rig.opts.exposure=inside?1.12:1.01;rig.opts.bloom=.094;
  dust(t);Z.begin();
  for(let i=0;i<all.length;i++){
   let m=all[i];m.visible=false;m.rotation.set(0,0,0);
   m.body.rotation.set(0,0,0);m.head.rotation.set(0,0,0);
   stride(m,0,0);m.armL.rotation.z=-.12;m.armR.rotation.z=.12;
   m.body.rotation.x=.023*sin(t*4+i);m.head.rotation.z=.063*cos(t*3+i);
  }
  let scare=t>=7.1&&t<13.65||t>=37.5&&t<41.62||t>=46.58&&t<50;
  let brave=t>=43.45&&t<54.68;
  A.act({smile:scare?-.77:brave?-.13:.95,open:scare?.71:brave?.09:.84,brow:scare?.86:brave?-1:.14,lookX:.25*sin(t*4),blink:blink(t%3.13,1.34),wide:scare?.56:.07});
  A.fringe.rotation.x=.072*sin(7*t);A.cords.forEach((g,i)=>g.rotation.z=.12*cos(t*6+i));
  B.drip.scale.y=.83+.19*sin(9*t);B.drip.rotation.z=.16*sin(11*t);B.mouth.scale.y=scare?.234:.13;B.eyes.forEach(e=>e.scale.y=(t>34.85&&inside)?.05:1-.94*blink(t%3.2,.86));
  B.brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(scare?-.27:brave?.35:.07));
  flakes.forEach((f,i)=>{f.position.y=5-((i*.713+t*2)%5);f.rotation.set(t*4,i+t*2,t+i)});
  const shot=(eye,at,fov=39,tilt=0)=>{eye[0]+=.115*k;aim(cam,eye,at,fov-2.4*k,tilt)};
  const run=(m,x,z,d,speed=1)=>{person(m,x,z);stride(m,d,speed);m.body.rotation.x=.21;m.body.rotation.y=.15*sin(d*5.41);m.head.rotation.x=-.17;m.position.y+=.039*abs(sin(d*5.41))};
  function army(z,cols=10){for(let j=0;j<100;j++){
    let x=(j%cols-(cols-1)/2)*1.09+.11*cos(t*2+j);
    Z.add(j,x,z-Math.floor(j/cols)*1.16+.19*sin(t*3+j),0,t)
  }}
  pow(t-12.5,.8,.25,1.32);star(t-52.74,.21,1.46,.93);
  drops(t-(23.76+Math.floor((t-23.76)/.55)*.55),.72,.04,.55);if(!wet)drops(-1);
  if(t<7.1){
   person(A,-.48,0);person(B,.61,-.1);army(-3.7);
   A.armL.rotation.z=-.18-2.31*s(.65,1.55,t);
   B.armR.rotation.z=.16+2.17*s(5.05,5.62,t);
   B.elbowR.rotation.z=.43*sin(t*12);B.head.rotation.z=.15*sin(t*4);B.position.y+=.19*sin(PI*s(5,5.58,t));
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
   let fast=t<18.87,z=fast?min(1.7,(t-16)*4):min(1.5,(t-20.66)*2.25);
   if(fast)run(A,-.62,z,(t-13.65)*3.6,1-s(16.05,16.43,t));else{run(B,.51,z,(t-18.87)*1.72,1-s(21,21.34,t));B.head.rotation.x=.14;B.body.rotation.x=.36;}
   if(idx===10)shot([-2.51,.68,z+2.42],[-.62,1.12,z],44);
   if(idx===11)shot([4,3.52,6],[0,.98,z],48);
   if(idx===12){let up=s(16.14,16.81,t);A.armR.rotation.z=1.92*up;A.armL.rotation.z=-2.12*up;A.position.y+=.36*sin(PI*up);A.head.rotation.z=-.17*up;}if(idx===12)shot([-.41,1.01,6.7],[-.3,1.51,1],43);
   if(idx===13)shot([1.86,1.06,z+3.3],[.53,1.12,z],42);
   if(idx===14){B.body.rotation.x=.52+.14*cos(14*t);B.head.rotation.x=-.37;B.armL.rotation.x=-.49;B.armR.rotation.x=-.48;}if(idx===14)shot([-.24,1.35,z+2.88],[.51,1.36,z],42,.045);
  }else if(wet){
   ripple.forEach((o,i)=>{o.scale.x=.36+.3*sin(i+t*4);o.position.y=.017+.01*sin(i+t*2)});
   army(-5.63);let z=min(3.75,-3.77+(t-21.85)*1.89);
   for(let [i,m] of [A,B].entries()){
    person(m,i?.71:-.77,z-i*.4);m.rotation.x=i?.67:.88;
    m.position.y=i?-1.01+.064*sin(12*t):-.78+.083*sin(9*t);
    m.armR.rotation.x=-1.69+sin(t*13+i)*.99;m.armL.rotation.x=-1.69-sin(t*13+i)*.99;m.elbowR.rotation.x=-.86*abs(cos(t*13));m.elbowL.rotation.x=-.73*abs(sin(t*13));m.armR.rotation.z=.42;m.armL.rotation.z=-.42;m.head.rotation.x=-m.rotation.x+.05;
   }
   if(idx===15)shot([3.56,5.42,7.72],[0,.21,-2.35],49);
   if(idx===16)shot([1.41,.65,z+2.89],[.45,.42,z+.69],34);
   if(idx===17)shot([-.6,1.52,-.7],[0,.81,-5.9],42);
  }else if(t<32.95){
   if(t<30.05){
    person(A,-.79,1.7,2.84);person(B,.65,1.45,3.36);
    A.armR.rotation.x=-1.62;
    if(idx===18){B.visible=false;shot([-1.43,1.92,-.66],[-.71,1.57,1.48],39);}
    else shot([-.41,2.19+k*2.69,5.44],[0,1.7,-3],52);
   }else{
    person(A,-.77,.29,.92);person(B,-1.72,-.11,.79);person(C,.63,-.08,-1);person(D,1.53,-.32,-.7);
    A.armR.rotation.x=-1.23+.37*cos(t*11);A.armL.rotation.x=-1.21-.34*cos(t*11);
    C.head.rotation.x=.26*sin(t*9);C.armL.rotation.x=-s(32.04,32.53,t)*1.64;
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
   if(G.visible){G.position.set(1.83,.09*abs(sin(4*t)),-2.93+s(36.72,38.51,t)*1.22);G.rotation.y=-.55;}
   A.head.rotation.y=t<41.6?.75:.44*sin(3*t);
   B.armR.rotation.z=.15+2.05*(s(39,39.34,t)-s(40,40.56,t));B.elbowR.rotation.z=.56*sin(13*t);
   if(idx===24)shot([2.86,1.01,6.85],[.74,1.95,-.49],44);
   if(idx===24)G.position.x=2.47; if(idx===25){shot([1.15,1.65,1.68],[1.83,3.03,-1.71],46);A.visible=B.visible=false;}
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
    let a=j*PI/5,rad=j===0?2.35-.91*s(50.47,52.1,t)+fall*.66:4.06-1.34*s(46.58,48.64,t);
    if((t>=50.12&&[1,2,3,4].includes(j))||(idx===33&&[4,5,6,7].includes(j)||idx===32&&j<2))continue;Z.add(j,sin(a)*rad,cos(a)*rad,a+PI,t,j===0?fall:0)
   }
   const prep=s(51.12,51.99,t),recover=s(52.87,53.75,t),coil=prep-hit;
   B.position.y=-.156*coil+.045*sin(hit*PI);
   B.position.z=.31*hit-.14*coil;B.legR.rotation.x=.53*coil+.28*hit;B.kneeR.rotation.x=.63*coil;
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
