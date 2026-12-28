import * as T from 'three';
import {box,batch,group,s,clamp,aim,rng,mat} from './lib.js';
import {miner} from './cast.js';
import {blink,stride} from './actors.js';
import {glow,point,contact,air,burst,shake} from './stage.js';
const {sin,cos,PI}=Math;
export function bridge(scene,rig){
 const m=miner(),rand=rng(89),dark=0x242136,brass=0xc57024;
 scene.add(m);
 scene.background=new T.Color(0x233569);scene.fog=new T.FogExp2(0x334884,.068);
 rig.key.shadow.mapSize.set(1024,1024);rig.bounce.color.set(0x7896ff);
 const gold=glow(0xffa738,3.6),cyan=glow(0x43edff,3),shadow=contact(scene,0,0,0,1.3,.87);
 const blocks=[],windows=[],rails=[],flags=[];
 for(const side of [-1,1])for(let j=0;j<14;j++){
  const x=side*(5+rand()*2),z=j*2.9-26,h=rand()*8+1;
  blocks.push([x,h-11,z,3.4,22,2.8,0,0,0,[0x604054,0x243867,0x653741][j%3]]);
  for(let f=0;f<7;f++){
   const y=h-f*1.7;
   rails.push([x,y,z,3.65,.15,3]);
   for(let k=-1;k<=1;k++){
    if(rand()>.25)windows.push([x-side*1.72,y-.88,z+k*.84,.08,.83,.47]);
    if(rand()>.27)windows.push([x+k*.98,y-.88,z+1.43,.57,.81,.09]);
   }
   if(rand()>.65)for(let k=-3;k<=3;k++)flags.push([x-side*2,y-.28,z+k*.4,1.15,.09,.397,0,0,side*.36,k%2?0xbc2631:0xf7c693]);
  }
  for(let k=0;k<4;k++)rails.push([x,h+k*.31,z,3.92-k*.75,.33,3.3-k*.65]);
 }
 for(const [material,list] of [[0xffffff,blocks],[gold,windows],[dark,rails],[0xffffff,flags]])batch(scene,material,list).castShadow=false;
 for(const z of [-7,-11,-15])for(let k=-9;k<=9;k++){
  let y=2.95+.022*k*k;
  box(scene,dark,k*.51,y,z,.55,.034,.036).rotation.z=.086*k;
  box(scene,k%3?gold:cyan,k*.51,y-.106,z,.103,.18,.11);
 }
 const rows=[],lamp=point(scene,0xff9231,4,4,1.42,1.5,-3),planks=mat('oak_planks');
 let bulb;
 for(let z=-10;z<=10;z++){
  let row=group(scene,0,0,z);rows.push(row);
  for(let j=-1;j<=1;j++)box(row,planks,j*1.1,-.145,0,1.095,.29,.985);
  for(let a of [-1,1]){
   let x=1.55*a;
   box(row,dark,x,-.16,0,.24,.42,.99);
   box(row,cyan,x,.053,0,.065,.024,.97);
   if(z%3)continue;
   box(row,'oak_log',x,.63,0,.145,1.26,.145);
   for(let y of [1.23,1.88])box(row,dark,x,y,0,.5,.11,.5);
   let b=box(row,gold,x,1.55,0,.394,.56,.394);
   if(a===1&&z===-3)bulb=b;
   for(let i of [-1,1])box(row,brass,x+i*.19,1.55,.2,.038,.57,.036);
  }
 }
 const bot=group(scene,.69,0,1),head=group(bot,0,.35,0);
 box(bot,brass,0,0,0,.52,.42,.43);box(head,0xf9a237,0,0,0,.72,.45,.55);
 box(head,dark,0,0,.28,.62,.31,.045);
 const eyes=[],arms=[];
 for(const a of [-1,1]){
  eyes.push(box(head,cyan,a*.15,0,.311,.092,.14,.02));
  let arm=group(bot,a*.317,.12,0);arms.push(arm);
  box(arm,brass,0,-.127,0,.111,.29,.18);box(arm,dark,0,-.27,0,.134,.114,.175);
  box(bot,dark,.153*a,-.26,0,.155,.14,.216);
  box(head,0x7e4531,a*.377,0,0,.06,.23,.27);
 }
 box(head,dark,0,.304,0,.043,.19,.05);box(head,gold,0,.42,0,.11,.11,.11);
 let heart=group(bot,0,0,.235);
 for(const [x,y,w,h] of [[0,0,.21,.11],[0,-.08,.108,.063],[-.066,.073,.08,.06],[.066,.073,.08,.06]])box(heart,cyan,x,y,0,w,h,.034);
 box(bot,0x451526,0,0,.22,.29,.29,.022);
 const light=point(bot,0x42deff,0,2,0,0,.42);
 contact(scene,.69,0,1,.99,.69);box(scene,dark,1.27,.14,.57,.4,.28,.44);
 box(scene,0x9192a6,1.27,.5,.57,.066,.51,.075).rotation.x=.41;
 box(scene,0xe12621,1.27,.75,.68,.27,.12,.145);
 const sparks=burst(scene,glow(0xffbd41,3),63,7,{speed:1.23,g:4,up:2.8,size:.061,life:1.56});
 const chips=burst(scene,'oak_planks',95,34,{speed:2,g:12,up:1.4,width:3,size:.14});
 const dust=air(scene,420,13,9,18,.022);
 return (t,cam)=>{
  const u=clamp((t-6)/2.24),d=4.64*u,z=d-4,x=-.43;
  const run=s(0,.085,u)-s(.915,1,u),jump=.32*Math.sin(PI*clamp((t-16)/.59));
  const fear=s(3.05,3.38,t)-s(13.1,14,t),look=s(7.8,8.45,t)-s(14.3,15,t);
  const reach=s(8,8.43,t)-s(9.1,9.64,t),power=s(12.88,13.13,t);
  m.position.set(x,0,z);shadow.position.set(x,.007,z);
  stride(m,d,run,reach*1.34,jump);
  m.body.rotation.set(.022*sin(5*t)+run*.22+reach*.19,.125*run*sin(PI*d/.58)+look*.45,.04*sin(5*t));
  m.head.rotation.set(.36*look-.19*run-.11*sin(PI*fear),.48*look+.32*(s(1,2,t)-s(4,4.6,t)),.07*sin(t*3));
  m.act({blink:blink(t,1.14,3.28,6.14,8.76,11.33,14.7),lookX:.86*look+.64*(s(.7,1.5,t)-s(4,4.5,t)),lookY:-.84*look,brow:.72*fear-.39*run,wide:.76*fear,smile:.85-1.5*fear,open:.11+.65*fear+.43*jump});
  m.bandana.rotation.x=.28*sin(t*8)+run*.79;
  rig.set(0,.75,z,9);rig.opts.bloom=.21;rig.opts.exposure=1.04;
  bulb.material=t>=3.05&&t<15?mat(dark):gold;lamp.intensity=bulb.material===gold?4:0;
  rows.forEach((row,i)=>{
   if(i<12)return;
   let a=s(4.86+(i-12)*.047,5.57+(i-12)*.047,t)*(1-s(14.55+(i-12)*.089,15.08+(i-12)*.089,t));
   row.position.y=-12*a;row.rotation.x=a*.88;
  });
  bot.position.y=.395+.039*sin(5*t)+.325*power;
  head.rotation.z=.14*sin(4*t);head.rotation.y=-.35*(s(8,9,t)-s(11,11.6,t));
  arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.23+power*(1.3+.27*sin(8*t))));
  eyes.forEach(e=>e.scale.y=.139-.125*blink(t,10.89,14.98));
  heart.visible=t>=12.92;light.intensity=power*.6;
  sparks(t-12.92,.69,.7,1.31);chips(t-4.9,0,.1,3);dust(t);
  const shots=[
   [0,[.27,1.55,-1.67],[x,1.5,-4],39],
   [1.48,[-2.54,3.35,1.27],[0,.95,-3.65],43],
   [2.48,[.68,1.46,-1.62],[1.55,1.53,-3],38],
   [3.38,[.09,1.66,-2.54],[x,1.68,z],38],
   [4,[2.78,4.38,7.4],[0,.1,2.15],49],
   [5.52,[.5,1.12,-1.8],[x,1.48,z],41],
   [6,[-1.12,1,z+3.61],[x,1.03,z],43],
   [8.1,[1.12,1.84,2.75],[x,1.45,z],43],
   [9.46,[-.15,1.58,3.09],[.92,.66,1],40],
   [10.5,[1.23,.8,2.78],[.69,.71,1],42],
   [12,[.48,.37,2.23],[.69,bot.position.y+.087,1],36],
   [13.5,[.27,1.06,3.94],[.07,1.13,.89],42],
   [14.51,[-3.32,3.85,7.92],[0,.19,3.53],47],
   [15.94,[.35,1.27,5.05],[.12,1.32,.84],44]
  ];
  let [at,from,to,fov]=shots.findLast(q=>t>=q[0]),zoom=s(0,1.38,t-at);
  from[0]+=.087*zoom;aim(cam,from,to,fov-2*zoom,.013*cos(t*3));
  if(t>=4.9&&t<5.4)shake(cam,t,.018*(1-s(4.9,5.4,t)));
 };
}
