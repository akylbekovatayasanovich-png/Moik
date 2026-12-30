import * as T from 'three'
import {actor,noob} from 'models'
const {sin,cos,PI,abs,max,min,sqrt,acos,atan2,exp}=Math,V=(...a)=>new T.Vector3(...a),cl=x=>min(1,max(0,x)),S=x=>cl(x)**2*(3-2*cl(x)),ramp=(a,b,t)=>S((t-a)/(b-a)),pulse=(t,a,b,c)=>ramp(a,b,t)*(1-ramp(b,c,t)),lerp=(a,b,u)=>a+(b-a)*u
let seed=45,R=()=>((seed=seed*16807%2147483647)/2147483647)
const scene=new T.Scene,c=new T.PerspectiveCamera(38,16/9,.4,900),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(r.domElement);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
scene.fog=new T.FogExp2(0xffbe92,.0034)
let sky=new T.Mesh(new T.SphereGeometry(690,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v);float a=distance(d,normalize(vec3(-.33,.205,-1.)));vec3 k=mix(vec3(1.,.43,.19),vec3(.15,.085,.27),smoothstep(.015,.47,d.y));gl_FragColor=vec4(k+vec3(1.,.6,.23)*(.25/(a*5.+.2)+1.-smoothstep(.056,.06,a)),1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)
scene.add(new T.HemisphereLight(0xffe3ff,0x917488,1.16))
let sun=new T.DirectionalLight(0xffbd74,3.15);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-69,right:69,top:65,bottom:-65,near:.4,far:340});sun.shadow.normalBias=.095;sun.shadow.bias=-.00019
let fill=new T.DirectionalLight(0xc9eaff,1.94);fill.position.set(38,60,75);scene.add(fill)
let unit=new T.BoxGeometry,entries=[],box=(x,y,z,w,h,d,col)=>entries.push([x,y,z,w,h,d,col])
box(-130,-5,0,740,9,260,0x413340)
for(let i=-31;i<13;i++)for(let j=-5;j<=3;j++){
let x=i*14,z=j*14
box(x,-1,z,13.96,2,13.96,[0x806571,0x806d71,0x8a7074,0x755f6a][Math.floor(R()*4)])
for(let a=0;a<4;a++)box(x+R()*11-5,.013,z+R()*11-5,R()*3+.43,.04,1.3,R()<.5?0x715d69:0x977a77)
if(abs(j)>=2){for(let q=0;q<9;q++)box(x+R()*12-6,R(),z+R()*10,.7,1+3*R(),.71,R()<.5?0xcc8831:0x96813c)}
}
for(let i=0;i<49;i++){
let x=i*18-550,z=-120-R()*90,h=22+R()*86
for(let j=0;j<4;j++)box(x,h*(.28+j*.205),z,64-j*14,h*.56,48-j*10,j===3&&h>85?0xd3b5ad:0x594366)
}
for(let i=-12;i<=5;i++){
let x=i*37,z=-72-R()*40
box(x,17,z,5,35,5,0x412834)
for(let a=0;a<9;a++)box(x+R()*28-14,24+R()*19,z+R()*17,14+R()*14,8+R()*11,20,[0x913548,0xc54524,0xe66f24,0x6e2639][a%4])
}
for(let i of [-6,-4,-2,1]){
let x=i*64+33,z=-35
for(let k of [-1,1]){
let p=x+k*23
for(let j=0;j<6;j++)box(p,4+j*8,z,8,7.88,8,j%2?0x53475a:0x625061)
for(let y of [2,42,47])box(p,y,z,12,3.2,12,0x3d3044)
box(p,33,z,8.52,1.6,8.52,0xe5a852)
box(p,21,z+5,3,7,3,0xffc967)
for(let y of [17,25])box(p,y,z+5,5,1,5,0x30273a)
}
box(x,51,z,65,5,11,0x433142);box(x,54,z,70,1,12,0xa94a25);box(x,46,z,47,4,5,0x9d3524)
}
for(let i=-9;i<4;i++)for(let z of [-20]){
let x=i*41+15;box(x,3,z,5,6,5,0x352936);box(x,7,z,7,2,7,0x533d44);box(x,10,z,4,5,4,0xffb235);box(x,13,z,7,1,7,0x342737)}
for(let i=0;i<0;i++){box(-97,i*3+1.5,0,16-i*3,2.98,13,0x503d3b);box(-97,i*3+1.5,0,2,3,13.3,0xbb8a63)}
for(let i=0;i<96;i++){
let x=-400+R()*530,y=R()*26,z=-48-R()*12
box(x,y*.46,z,2+R()*4,y+1,2.5,0x402337)
for(let k=0;k<4;k++)box(x+R()*9-4,y+R()*8,z,5+R()*6,3+R()*5,6,[0xbc3720,0xe4671c,0x94313d,0x9b2523][k])
}
for(let x=-328;x<=160;x+=82){
let z=-137+R()*24,h=37+R()*42
for(let j=0;j<4;j++){
 let y=h+j*12,w=44-j*8
 box(x,y,z,w-10,11,w-10,0x752335)
 for(let k=-2;k<=2;k++)box(x+k*4,y,z+w/2-4,2,6,1,0xffcb61)
 for(let k=0;k<3;k++)box(x,y+5+k*1.6,z,w-6*k,2,w-6*k,k?0x283049:0x471d32)
}
box(x,h+52,z,1,16,1,0xffb946)
}
for(let x=-308;x<142;x+=7){
 for(let z of [-14,14]){
 box(x,.04,z,6.7,.09,.53,0xc49254)
 box(x,.05,z*.94,2,.1,.76,0xe2b668)
 }
 for(let j=0;j<8;j++){
 let X=x+7*R(),z=-18-10*R(),y=1+R()*3
 box(X,y/2,z,.49,y,.45,0x799442)
 if(j%3===0)box(X,y,z,1.14,.88,.96,j===3?0xffc343:0xed5535)
 }
 if(x%21===0){
 box(x,5,-28,2,10,2,0x642e28);box(x,8,-28,21,1,1,0x753524);box(x,4,-28,21,.8,1,0x69332c)
 }
}
for(let i=0;i<390;i++){
 let x=R()*380-260,z=R()*27-14
 box(x,.071,z,.34+R()*.64,.05,.4,[0xd87328,0xdf4922,0x994124,0xf4af39][i%4])
}

let env=new T.InstancedMesh(unit,new T.MeshLambertMaterial(),entries.length)
entries.forEach(([x,y,z,w,h,d,col],i)=>{env.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));env.setColorAt(i,new T.Color(col))});env.receiveShadow=true;scene.add(env)
const H=actor(scene,4),D=noob(scene)
function blade(m,col){
let sw=m.sw=new T.Group;scene.add(sw)
let gem=m===H
let grid=[
'.............aaa',
'............ahhb',
'...........ahchb',
'..........ahchb',
'.........ahctb',
'........ahctb',
'..gg...atctb',
'..gmg.atctb',
'...gkgtktb',
'...gkqmtb',
'....gmgd',
'...RSbggb',
'..RTU.bbgd',
'ggSU....bb',
'gmb',
'bbb']
let colors=gem?{a:0x0e4039,b:0x082622,c:0x27c4ae,h:0xa4fff1,t:0x2be9ca,g:0x0d3e37,k:0x218979,q:0x218979,m:0x165f55,d:0x092822}:{a:0x424242,b:0x424242,c:0xd7d7d7,h:0xffffff,t:0xffffff,g:0x262626,k:0x969696,q:0x262626,m:0x696969,d:0x262626}
Object.assign(colors,{R:0x4b3516,S:0x694d1e,T:0x896627,U:0x2a1c0d})
if(!gem)Object.assign(grid,{1:'............ahcb',4:'.........ahchb',5:'........ahchb',6:'..gg...ahchb',7:'..gmg.ahchb',8:'...gkghchb',9:'...gkgchb',10:'....gkgg',11:'...RSgkmg',12:'..RTU.ggmg',13:'ggSU....gg',14:'gkg',15:'ggg'})
let pixels=new Map
grid.forEach((row,y)=>[...row].forEach((key,x)=>{if(key!=='.')pixels.set(x+','+y,[x+y-15,x-y+9,colors[key],1.32])}))
const mesh=new T.InstancedMesh(unit,new T.MeshStandardMaterial({roughness:.49,metalness:.12,emissive:gem?0x001512:0x13171b}),pixels.size)
let j=0;for(let [x,y,color,d] of pixels.values()){
 let mat=new T.Matrix4().makeRotationZ(PI/4).scale(V(1.28,1.28,d)).setPosition(x*.905,y*.905,0)
 mesh.setMatrixAt(j,mat);mesh.setColorAt(j++,new T.Color(color))
}
mesh.castShadow=true;sw.add(mesh)
if(gem){let l=new T.PointLight(0x38ffd8,49,19);l.position.y=11;sw.add(l)}
}
blade(H,0x24deff);blade(D,0xe3ebf7)
let flash=new T.PointLight(0xffb833,0,55);scene.add(flash)
const spark=new T.InstancedMesh(unit,new T.MeshBasicMaterial({color:0xffe29a}),32);scene.add(spark);spark.frustumCulled=false
let motes=new T.InstancedMesh(unit,new T.MeshBasicMaterial({color:0xffc967}),140);scene.add(motes);motes.frustumCulled=false
let sparks=Array.from({length:32},()=>V(R()*2-1,R()*2-1,R()-.5).multiplyScalar(27+R()*43)),obj=new T.Object3D
const cv=document.createElement('canvas');cv.width=cv.height=128
let ctx=cv.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#190e20df');grad.addColorStop(1,'#190e2000');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
for(const m of [H,D]){m.sh=new T.Mesh(new T.PlaneGeometry(24,14),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}));m.sh.rotation.x=-PI/2;scene.add(m.sh)}
const down=V(0,-1,0),up=V(0,1,0)
function arm(m,k,goal){
let a=m['a'+k],e=m['e'+k];a.updateWorldMatrix(true,false)
let origin=a.getWorldPosition(V()),ray=goal.clone().sub(origin),d=min(8.98,max(2,ray.length()));ray.normalize()
let bend=V(0,-1,1.1);bend.addScaledVector(ray,-ray.dot(bend)).normalize()
let along=(d*d-9)/(2*d),v=ray.clone().multiplyScalar(along).addScaledVector(bend,sqrt(max(0,16-along*along)))
function point(g,dir){g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromUnitVectors(down,dir.normalize()))}
point(a,v.clone());point(e,ray.multiplyScalar(d).sub(v));return e.localToWorld(V(0,-5,0))
}
function pose(m,dir,x,y,yaw,lean,twist,hip){
m.position.set(x,y+hip-12,0);m.rotation.y=dir*yaw;m.body.rotation.set(lean,dir*twist,0,'YXZ')
m.head.rotation.set(-lean*.67,-dir*(twist*.8+.06),.02*sin(x));m.brows.forEach((q,i)=>q.rotation.z=i?.18:-.18)
}
function leg(m,k,z,height){
let h=max(1,height),L=min(11.98,Math.hypot(z,h)),bend=acos(L/12)
m['l'+k].rotation.x=-atan2(z,h)-bend;m['n'+k].rotation.x=2*bend
}
const marks=[[4.8,1,26],[5.58,-1,19],[6.37,1,23],[7.5,1,29],[8.16,-1,16],[9.38,-1,23],[11.55,1,30],[12.32,1,23],[13,-1,17],[14.12,-1,26],[15.8,1,23],[17.65,-1,27],[18.43,1,22],[19,-1,18],[19.71,1,26],[21,1,16],[23.29,-1,29],[24.48,1,21],[25.07,1,26],[26.2,-1,19],[27.52,1,24],[30.6,1,29],[31.31,-1,18],[32.13,1,25],[33.04,-1,23],[34.9,-1,30],[36.24,1,19],[36.82,1,26],[37.5,-1,17],[39,1,25],[41.4,1,28],[42.45,-1,23],[43.1,-1,16],[44,1,20],[44.68,-1,27],[46.23,1,29],[47.6,-1,18],[49,-1,26],[50.7,1,21],[51.3,-1,17],[51.94,1,27],[52.76,-1,21],[54.4,1,30],[55.67,-1,22],[56.45,-1,27]]
const route=[[0,-14],[3,-14],[5,-14],[9,37],[11,23],[14,-20],[16,-20],[21,54],[23,48],[27,8],[29,-69],[31,-76],[35,-110],[39,-54],[41,-38],[45,-95],[49,-148],[50,-148],[54,-90],[57,-78],[60,-78]]
function path(t){let i=max(1,route.findIndex(a=>a[0]>=t)),[a,x]=route[i-1],[b,y]=route[i];return lerp(x,y,ramp(a,b,t))}
let leaves=new T.InstancedMesh(unit,new T.MeshLambertMaterial(),86);leaves.frustumCulled=false;scene.add(leaves)
for(let i=0;i<86;i++)leaves.setColorAt(i,new T.Color([0xfda21a,0xff5323,0xad3032][i%3]))
const cuts=[[0,-.55,43,113],[3,.28,12,90],[6.75,-.36,24,79],[10,.27,8,99],[13.4,-.54,28,83],[16,.32,15,78],[19.4,-.13,48,90],[22,-.39,12,96],[25.5,.39,21,78],[27.88,-.22,50,120],[30,.23,13,84],[33.67,-.26,9,103],[36,.38,34,81],[38.4,-.36,17,76],[40,.19,38,107],[42,-.26,12,83],[45,.34,14,107],[47,-.36,25,86],[49.5,.24,13,79],[52.41,-.34,35,93],[55,.24,11,86],[57.5,-.5,23,96]]
function face(m,i){
 const mask=new T.Group();m.head.add(mask);mask.position.set(0,i?5.64:1.12,i?5.63:4.54)
 function chip(col,x,y,z,w,h){
 let q=new T.Mesh(unit,new T.MeshStandardMaterial({color:col}));mask.add(q);q.position.set(x,y,z);q.scale.set(w,h,.14);return q
 }
 let mouth=chip(0x220f18,0,0,0,3,1),teeth=chip(0xfff2df,0,.2,.12,2,.4),tongue=chip(0xc63346,0,-.3,.11,2,.4)
 let tips=[-1,1].map(k=>chip(0x291319,k*1.5,.3,.015,.55,.55))
 let sweat=chip(0x7ed9ff,i?3.98:-3.38,2,.03,.41,.61)
 let bases=m.brows.map(b=>b.position.y)
 return function(t,anger,shock,joy,effort,tilt){
 let blink=pulse((t+i*.7)%3.13,1.34,1.4,1.49)
 m.brows.forEach((b,j)=>{
 let k=j?1:-1
 b.rotation.z=k*(.05+.37*anger-.36*shock-.26*joy+.15*effort)+.11*tilt
 b.position.y=bases[j]+.48*shock-.3*anger+.24*joy+.2*k*tilt
 b.scale.y=1.28+.36*anger
 let e=m.eyes[j]
 e.scale.y=max(.05,(1-.94*blink)*(1+.47*shock-.49*effort-.33*anger-.47*joy))
 e.rotation.z=k*(.18*anger-.18*joy)
 })
 let w=3.1+.87*joy-1.37*shock+.21*effort,h=.46+1.41*shock+.76*anger+.66*effort+.92*joy
 mouth.scale.set(w,h,.16)
 teeth.scale.set(w*.87,max(.01,h*(.67*effort+.47*anger+.39*joy)),.14);teeth.position.y=h*.35-teeth.scale.y*.38
 tongue.scale.set(w*.56,h*(.25+.07*shock),.15);tongue.position.y=-h*.31;tongue.visible=effort<.5
 tips.forEach((q,j)=>{q.visible=joy+anger+effort>.25;q.position.set((j?1:-1)*w*.49,1.04*joy-.41*anger+.14*tilt*(j?1:-1),.013)})
 sweat.visible=shock>.37;sweat.position.y=(i?.85:2.32)-.54*sin(t*6)
 mask.rotation.z=.11*tilt+.07*joy
 m.head.rotation.z+=.11*tilt+.1*shock-.1*anger
 if(i){m.drip.position.y=5.39-h*.51;m.drip.position.z=5.76;m.drip.scale.y=.53+.31*shock-.24*joy}
 }
}
const masks=[face(H,0),face(D,1)]

window.draw=(n,width=1280)=>{
if(r.domElement.width!==width)r.setSize(width,width*9/16,false)
let t=n/24,x=path(t),last=marks.findLastIndex(a=>a[0]<=t+1e-6),age=last<0?12:t-marks[last][0]
let press=0,tw=0,wind=[0,0],block=[0,0],high=0,hit=0,bump=0,side=0
for(let [j,[b,a,h]] of marks.entries()){
 let d=t-b,u=pulse(d,-.32,0,.34),w=pulse(d,-.52,-.238,-.013)
 press+=u;tw+=a*u;high+=u*(h-22);wind[a>0?0:1]+=w;block[a<0?0:1]+=w
 hit+=pulse(d,-.143,0,.18);bump+=a*pulse(d,0,.085,.35);side+=u*(j%2?1:-1)
}
let bind=pulse(t,15.8,16.02,17.21)+pulse(t,39,39.21,40.22),end=ramp(56.45,57.38,t),draw=ramp(.83,2.6,t)
let space=22+19*(1-ramp(2.91,4.67,t))+9*pulse(t,9.51,10.34,11.51)+15*pulse(t,27.62,28.76,30.58)+10*pulse(t,39.5,40.4,41.37)+7*pulse(t,48,49.88,50.65)
let lead=x+2.6*tw+1.7*bump,contact=V(lead,22+high+2*bind,4.6+side*2)
for(let [i,m] of [H,D].entries()){
 let dir=i?-1:1,w=wind[i],a=tw*dir,jump=0,load=0,duck=0
 for(let b of i?[23.29,34.9,49,56.45]:[11.55,30.6,41.4,46.23,54.4]){
 let u=cl((t-b+.82)/1.05);jump+=4*u*(1-u);load+=pulse(t,b-1.03,b-.82,b-.64)+pulse(t,b+.21,b+.33,b+.6)}
 for(let b of i?[10.36,28.84,40.56]:[22,33.89,48.32])duck+=pulse(t,b-.4,b,b+.46)
 let miss=0;for(let b of i?[22,33.89,48.32]:[10.36,28.84,40.56])miss+=pulse(t,b-.39,b,b+.46)
 let fall=i?0:end,dist=space-5.25*press-4*bind+w*1.1+fall*13-5*end*i-4*miss
 let X=lead-dir*dist,hop=jump*9+fall*(1-fall)*17
 let velocity=(path(min(t+.035,60))-path(max(0,t-.035)))/.07
 let run=cl(abs(velocity)/19+1-ramp(4.43,4.68,t)-(1-ramp(2.96,3.35,t)))
 let phase=(x-dir*space)*dir*PI/11.5+i*PI*.34
 let hip=10.52+.24*sin(t*4+i)-1.23*press-.83*w-1.96*load-3.75*duck-4*fall-.7*bind-.62*run*abs(sin(phase))
 let lean=.12+(i?.07:-.055)*(1-press)+.27*a+.09*press-.22*w+.76*duck+.35*load+.33*fall+.19*miss-.25*jump+.14*run*dir*Math.sign(velocity)
 pose(m,dir,X,hop,1.04+(i?-.14:.15)*(1-press)+.14*sin(t*2+i)+.23*run,lean,-.41*w+.29*a+.24*dir*bump+.54*miss,hip)
 m.head.rotation.x+=.06*sin(5*t+i)+.46*fall+.2*end*i
 if(i){m.drip.rotation.z=.15*sin(t*8)+.26*jump;m.eyes.forEach(e=>e.scale.y=1-.94*pulse(t%3.13,1.34,1.4,1.49))}
 let shock=i?max(1-ramp(1.3,2.6,t),duck,pulse(t,10.8,11.13,11.59),pulse(t,38.92,39.5,40.43)):max(end,duck,pulse(t,22.39,22.9,23.42))
 let joy=i?max(pulse(t,8.2,8.73,9.22),ramp(57.14,58.42,t)):max(1-ramp(1.73,2.85,t),pulse(t,27,27.7,28.72))
 let effort=cl(max(w,press,bind,load))*(1-end)
 let anger=cl(.33+.74*w+.61*press+.56*bind+.32*sin(t*2+i))*(1-joy)*(1-shock)
 masks[i](t,anger,shock,joy,effort,.62*sin(4*t+i)+.36*a)
 if(i&&t>58)m.head.rotation.x-=.23*abs(sin(6*t))*joy
 for(let k of [-1,1]){
 let front=k===-dir,f=front?1:-1,step=phase+(front?0:PI)
 let reach=4.5+1.36*press+1.6*w+1.15*duck
 let z=lerp(f*reach,5.66*cos(step),run*.82);z=lerp(z,f*5.8,jump)
 leg(m,k,z,hip-(front?2.3*w:0)-run*4*max(0,-sin(step))-jump*(front?5:2)-(!front?fall*4:0))
 }
 m['a'+dir].rotation.set(.22+(i?-.53:.4)+.88*a-.69*w+.71*jump-.64*duck-.71*bind+.43*run*sin(phase),0,dir*(.38+.49*press+.51*w+.49*duck));m['e'+dir].rotation.x=-.85-(i?.6:0)-.57*w-.39*bind
 let goal=V(X+dir*(8-8*w-2*fall+3*miss),hop+15+.56*high+10*w+1.6*a+sin(t*5+i)-10*fall-5*duck+2*bind,4.6-2*w+4*miss)
 let grip=arm(m,-dir,goal),theta=.96+(i?.21:-.31)*(1-press)+.27*sin(t*2.27+i*4)*(1-press)+(i?1.55:1.93)*w+.31*block[i]+.17*sin(t*4+i)-.72*jump-.48*miss-1.54*(1-draw)-.57*end
 let vec=V(dir*cos(theta),sin(theta),.06+miss*.75+sin(phase)*.12*run+.28*w)
 vec.lerp(contact.clone().sub(grip).normalize(),cl(hit+.47*max(0,press-hit)+1.5*bind)).normalize()
 m.sw.position.copy(grip);m.sw.quaternion.setFromUnitVectors(up,vec)
 if(!i&&t>56.45){
 let u=cl((t-56.45)/1.36)
 m.sw.position.lerp(V(-91,1.36,10),S(u));m.sw.position.y+=44*u*(1-u)
 m.sw.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(0,0,1),1.57),u);m.sw.rotateZ(PI*4*u);m.sw.rotateY(PI*.5*u)
 }
 if(age>=0&&age<.042)console.log('touch',n,i,grip.distanceTo(contact))
}
let b=marks[last]||marks[0],p=V(path(b[0])+2.6*b[1],b[2],4.6+(last%2?2:-2))
spark.visible=age<.34
if(spark.visible){sparks.forEach((v,i)=>{obj.position.copy(p).addScaledVector(v,age);obj.position.y-=54*age*age;obj.scale.set(.3,2.05,.29).multiplyScalar(1-age/.35);obj.quaternion.setFromUnitVectors(up,v.clone().normalize());obj.updateMatrix();spark.setMatrixAt(i,obj.matrix)});spark.instanceMatrix.needsUpdate=true}
flash.position.copy(p);flash.intensity=630*exp(-24*age)
for(let i=0;i<86;i++){obj.position.set((i*71.3+t*4)%390-239,50-(t*(3+i%3)+i*21.27)%50,-25+i%40+3*sin(t+i));obj.scale.set(1,.14,.55);obj.rotation.set(t*2+i,t+i,t*.72);obj.updateMatrix();leaves.setMatrixAt(i,obj.matrix)}leaves.instanceMatrix.needsUpdate=true
let idx=cuts.findLastIndex(a=>a[0]<=t),[start,angle,h,radius]=cuts[idx],u=S((t-start)/((cuts[idx+1]?.[0]||60)-start))
angle*=1-1.64*u;radius-=6*u
let sh=.026*exp(-16*age)*cos(88*age)
c.position.set(x+radius*sin(angle),h+5*sin(PI*u),radius*cos(angle));c.lookAt(x-6*end,17+1.65*press+2*bind,0);c.rotateZ(sh+.025*sin(t*2));c.fov=40;c.updateProjectionMatrix()
for(let [lo,hi,m,dir] of [[.58,1.48,D,-1],[1.48,2.48,H,1],[15.99,16.53,H,1],[16.53,17.05,D,-1],[39.28,40.02,D,-1],[57.9,58.64,H,1],[58.64,59.56,D,-1]]){
 if(t>=lo&&t<hi){
 let at=m.head.localToWorld(V(0,m===D?4.95:3.75,0)),u=S((t-lo)/(hi-lo))
 c.position.copy(at).add(V(dir*(15+2*u),m===H&&t>57?-7:2.2,21-2*u));c.lookAt(at);c.fov=43;c.updateProjectionMatrix()
 }}
for(let m of [H,D]){m.sh.visible=m.visible;m.sh.position.set(m.position.x,.092,0);m.sh.material.opacity=.71-.52*cl(m.position.y/14)}
sky.position.copy(c.position);sun.position.set(x-65,93,-75);sun.target.position.set(x,0,0)
for(let i=0;i<140;i++){obj.position.set(x+((i*57.7+140-t*3)%144)-72,(i*13.24+t*2)%44,-30+(i*27.41)%49);obj.scale.setScalar(.09+.12*(i%4)/4);obj.rotation.set(t,i,t*2);obj.updateMatrix();motes.setMatrixAt(i,obj.matrix)}motes.instanceMatrix.needsUpdate=true
r.render(scene,c);return r.domElement.toDataURL('image/jpeg',.954).split(',')[1]}
