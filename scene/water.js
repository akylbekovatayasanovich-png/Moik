import * as T from 'three'
import {box,mat,batch,group,rng,s,clamp,mix,aim,v,tex} from './lib.js'
import {contact,point,glow} from './stage.js'
const {sin,cos,PI,abs,max,min,sqrt}=Math, bell=(t,a,b,c)=>s(a,b,t)*(1-s(b,c,t)),arc=u=>4*clamp(u)*(1-clamp(u)),side=[-1,1]
let skin=await new T.TextureLoader().loadAsync('./assets/skins/runner.png');skin.colorSpace=T.SRGBColorSpace;skin.magFilter=skin.minFilter=T.NearestFilter
function sk(p,x,y,z,w,h,d,u,r,row=0,n=h){
 let g=new T.BoxGeometry(w/16,n/16,d/16),uv=g.attributes.uv
 let rect=[[u+d+w,r+d+row,d,n],[u,r+d+row,d,n],[u+d,r,w,d],[u+d+w,r,w,d],[u+d,r+d+row,w,n],[u+2*d+w,r+d+row,w,n]]
 for(let i=0;i<24;i++){let [a,b,c,e]=rect[i>>2];uv.setXY(i,(a+uv.getX(i)*c)/64,1-(b+(1-uv.getY(i))*e)/64)}
 let o=new T.Mesh(g,new T.MeshStandardMaterial({map:skin}));o.position.set(x,y,z);p.add(o);o.castShadow=o.receiveShadow=true
}
function actor(scene,dark){
 let m=group(scene),L=m.L=dark?.71:.375,B=m.B=dark?.84:.75,F=m.F=dark?.76:.365
 let b=m.b=group(m,0,L*2),h=m.h=group(b,0,B),black=0x141126
 if(dark){
 box(b,0x141122,0,.414,0,.52,.85,.28);box(h,black,0,.29,0,.58,.58,.58)
 let R=rng(444);for(let j=0;j<20;j++)box(h,j%2?0x1a152d:0x100e20,(R()-.5)*.49,.04+.5*R(),.291,.071,.069,.005)
 for(let k of side){
 let e=m['eye'+k]=group(h,.143*k,.25,.303)
 box(e,glow(0xfc48ff,3),0,0,0,.214,.061,.018);box(e,glow(0xbc00fb,2.5),0,0,.012,.069,.067,.014)
 }
 point(h,0xec24ff,.24,.95,0,.23,.41)
 }else{
 sk(b,0,.375,0,8,12,4,16,16);sk(h,0,.25,0,8,8,8,0,0)
 for(let k of side){let e=m['eye'+k]=group(h,k*.126,.221,.26);box(e,0xffffff,0,0,0,.135,.104,.017);box(e,0x33225c,-k*.018,.004,.014,.054,.072,.018);box(e,0x361919,0,.082,0,.15,.022,.02)}
 box(h,0x291221,0,.076,.259,.146,.073,.027);box(h,0xfa6053,0,.059,.277,.087,.029,.014)
 }
 for(let k of side){
 let a=m['a'+k]=group(b,k*(dark?.326:.375),B-.089),e=m['e'+k]=group(a,0,-F),l=m['l'+k]=group(m,k*.126,L*2),n=m['n'+k]=group(l,0,-L)
 m['hand'+k]=group(e,0,-F)
 if(dark){for(let q of [l,n,a,e]){let H=q===l||q===n?L:F;box(q,black,0,-H/2,0,.132,H+.033,.132)}}
 else{for(let j of [0,1]){sk(j?e:a,0,j?-.179:-.112,0,4,12,4,k<0?40:32,k<0?16:48,j*6,6);sk(j?n:l,0,-.187,0,4,12,4,k<0?0:16,k<0?16:48,j*6,6)}}
 }
 m.shadow=contact(scene,0,0,0,1.16,.76,.67)
 return m
}
function pose(m,x,y,z,angle,lean,nod,turn,step=0,crouch=0){
 m.position.set(x,y-crouch,z);m.rotation.set(0,angle,0);m.b.rotation.set(lean,.11*step,0);m.h.rotation.set(nod-lean*.7,turn,.044*sin(x*3))
 for(let k of side){
 let bend=Math.acos(clamp(1-crouch/(2*m.L)))
 m['l'+k].rotation.x=k*step-bend;m['n'+k].rotation.x=2*bend+.42*max(0,k*step)
 m['a'+k].rotation.set(-k*.58*step,0,k*.1);m['e'+k].rotation.set(-.14,0,0)
 }
 m.shadow.visible=m.visible&&y>-.12;m.shadow.position.set(x,y>.2?.01:y+.009,z);m.shadow.material.uniforms.opacity.value=.64/(1+abs(y))
}
function hand(m,k,goal,pole=v(0,-1,0)){
 let a=m['a'+k],e=m['e'+k],o=a.getWorldPosition(v()),d=goal.clone().sub(o),len=min(2*m.F-.0002,d.length());d.normalize()
 let bend=pole.addScaledVector(d,-pole.dot(d)).normalize().multiplyScalar(sqrt(m.F*m.F-len*len*.25)),q=d.multiplyScalar(len/2)
 for(let [g,k] of [[a,1],[e,-1]])g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromUnitVectors(v(0,-1,0),q.clone().addScaledVector(bend,k).normalize()))
 return m['hand'+k].getWorldPosition(v())
}
function bucket(scene){
 let g=group(scene)
 for(let k=-4;k<=4;k++){
 let H=abs(k)>3?4:abs(k)>2?6:7
 box(g,0x29273d,k*.061,-.03*H,0,.063,H*.062,.39)
 box(g,abs(k)<2?0xe4eaff:0x909ab1,k*.061,-.029*H,.2,.062,(H-1)*.061,.017)
 }
 box(g,0xc2d5eb,0,0,0,.57,.052,.4);g.water=box(g,glow(0x186eff,1.55),0,.033,0,.48,.016,.32)
 box(g,0x2545af,0,-.054,.224,.43,.061,.026)
 return g
}
function set(scene,rig,zone){
 const lake=zone===0,cave=zone===1,pink=zone===2,rain=zone===3,R=rng(863+zone)
 scene.background=new T.Color([0x275499,0x064451,0xd491f4,0x688794][zone]);let fog=[0x436ca9,0x125566,0xe59df5,0x72978f][zone]
 scene.fog=new T.FogExp2(fog,cave?.101:pink?.058:.041)
 rig.hemi.color.set(pink?0xffdeec:0xa7cbff);rig.hemi.groundColor.set(cave?0x2aceba:0x8f80ae);rig.hemi.intensity=1.33
 rig.key.color.set(pink?0xffcfda:cave?0x95ffe3:0x99bcff);rig.key.intensity=pink?2.19:1.54;rig.rim.color.set(pink?0xff96dd:0x69baff);rig.rim.intensity=3.11
 rig.bounce.color.set(0x9eafff);rig.bounce.intensity=.47
 rig.set(0,1,0,12,[-.48,1,.69],[.6,.5,-1])
 let batches=new Map
 function tile(c,...p){if(!batches.has(c))batches.set(c,[]);batches.get(c).push(p)}
 let leaf=mat(white(),{map:tex('oak_leaves')}),grass=mat(white(),{map:tex('grass_top')})
 function white(){return 0xffffff}
 const sand=mat(0xc1b59e,{map:tex('sand')})
 let moon
 if(lake){
 moon=group(scene,4,6,-20)
 box(moon,glow(0xceeaff,3),0,0,0,2.92,2.92,.14)
 for(let j=0;j<16;j++)box(moon,glow(0x849fd2,1.4),(R()-.5)*2.53,(R()-.5)*2.53,.09,.39,.39,.04)
 for(let j=0;j<76;j++)tile(0xd4f5ff,(R()-.5)*67,R()*16+2,-24,.049,.049,.049)
 let sea=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`varying vec3 p;uniform float t;
 void main(){float f=sin(4.*p.x+5.*p.z+t)+sin(2.4*p.x-7.8*p.z+t*1.7);float w=sin(32.*p.z+sin(5.*p.x+t)+t*3.+3.*f)*.17+sin(p.z*72.+p.x*2.-4.*t+2.*f)*.15+sin(13.*p.z+sin(p.x*2.)+t+f)*.12;float path=exp(-abs(p.x-1.1+.12*p.z+w*1.3)*.93);gl_FragColor=vec4(mix(vec3(.018,.083,.22),vec3(.062,.16,.37),.52+w)+vec3(.51,.8,1.)*path*pow(max(.0,w+.65),4.),1.);}`}))
 sea.rotation.x=-PI/2;sea.position.y=-.29;scene.add(sea);scene.userData.sea=sea
 let boat=group(scene,-2.18,.02,-1.85);boat.rotation.y=-.4
 box(boat,'oak_planks',0,.1,0,1.55,.19,.79)
 for(let k of side){box(boat,'oak_planks',0,.24,k*.39,1.62,.34,.1);box(boat,'oak_planks',k*.75,.25,0,.14,.34,.77);box(boat,0x855636,k*.59,.47,.36,.085,1.37,.086).rotation.z=k*.63}
 for(let i=0;i<29;i++){let x=-3.46+R()*2.75,h=1.17+R()*1.87;for(let j=0;j<5;j++)tile(j%2?0x89bd49:0x56a448,x,j*h/5,-3.35+i%3*.2,.114,h*.21,.127)}
 }
 for(let i=-13;i<=12;i++)for(let j=-12;j<=6;j++){
 let x=i+.5,z=j+.5
 if(lake&&(i>=0||j< -4))continue
 let flat=lake&&i>=-4||!lake&&abs(i)<5&&j>=-3
 let h=flat?0:Math.floor((abs(i)+abs(j))*.17+R()*.7)*.65
 tile(cave?'stone':lake&&flat?sand:'grass_side',x,h-.53,z,1,1.05,1)
 if(!cave&&!(lake&&flat))tile(grass,x,h-.02,z,1,.04,1,0,0,0,pink?0x86cc67:0x508543)
 if(cave&&j<-4){let H=R()*8+4;tile('stone',x,H/2,z,1,H,1)}
 if(!flat||!lake&&abs(z)>1.2)for(let r=0;r<3;r++){
 let X=x+R()-.5,Z=z+R()-.5
 tile(cave?0x25936f:0x669739,X,h+.1,Z,.034,.25+R()*.26,.04)
 if(R()<.35)tile(cave?0x78ffe7:pink?0xffbcec:0xffcd52,X,h+.31,Z,.13,.14,.13)
 }
 }
 for(let j=0;j<57;j++){
 let x=(R()-.5)*44,z=-5-R()*19,H=2+R()*6
 if(lake){if(x>0&&z>-14)continue;if(abs(x)<6)x+=x<0?-9:9;H*=.56;tile('grass_side',x,-.21,z,4.6,.6,3.3)}
 if(cave){
 let Y=2+R()*5;for(let a=0;a<7;a++){tile(0x205336,x,Y+a*.44,z,.2,.48,.22);if(a%3===0)tile(0xff9a1e,x,Y+a*.44,z,.36,.34,.33)}
 }else{
 tile('oak_log',x,H/2-.3,z,.85,H+.7,.85)
 for(let r=0;r<11;r++)tile(leaf,x+R()*3-1.5,H+R()*2,z+R()*3,1.9,1.5,2,0,0,0,pink?[0xff92d7,0xec53ab,0xffd3f5][r%3]:0x2c643a)
 }}
 if(cave){for(let j=0;j<40;j++){
 let x=R()*17-8.5,z=-2-R()*5,y=2+R()*3
 tile(0x2a6547,x,y+1,z,.15,2,.16)
 for(let k=0;k<3;k++)tile(glowGold,x+sin(k)*.12,y+k*.31,z,.17,.19,.18)
 }point(scene,0x4cffe4,36,13,0,4,-2)}
 if(pink||rain)for(let k of side){
 let x=k*3.18
 for(let j=0;j<5;j++)tile('oak_log',x+.37*k*Math.floor(j/2),j+.5,-2,1,1,1)
 for(let j=0;j<32;j++)tile(leaf,x+R()*4-2,3.15+R()*2.91,-2+R()*3-1.5,1.1,1,1.1,0,0,0,pink?[0xff78c4,0xffb6df,0xc64397][j%3]:0x358e46)
 }
 if(pink)for(let j=0;j<510;j++)tile(j%2?0xf598d6:0xffd0f5,R()*10-5,.016,R()*5-2,.09+R()*.19,.021,.15)
 for(let [c,a] of batches){let q=batch(scene,c,a);q.castShadow=false}
 let airy=new T.InstancedMesh(new T.BoxGeometry(),glow(pink?0xffa3d9:rain?0x8abdcb:cave?0x80fff5:0xbb48ff,1.6),rain?700:132);airy.frustumCulled=false;scene.add(airy)
 return t=>{
 if(lake)scene.userData.sea.material.uniforms.t.value=t
 for(let i=0;i<airy.count;i++){let y=7-((i*17.93+t*(rain?10:.53))%7)
 let d=rain?.009:pink?.047:.017
 airy.setMatrixAt(i,new T.Matrix4().makeScale(d,rain?.59:d,d).setPosition((i*5.67)%14-7+.4*sin(i+t),y,(i*4.62)%10-7))}
 airy.instanceMatrix.needsUpdate=true
 }
}
const glowGold=glow(0xff9f22,1.4)
function direct(scene,rig,Z){
 const tick=set(scene,rig,Z),E=actor(scene,true),P=actor(scene,false),bucket1=bucket(scene),block=box(scene,'dirt',0,0,0,.94,.94,.94),road=[0,1,2,3].map(i=>box(scene,'dirt',0,0,0,1,.56,1))
 let D=new T.Mesh(new T.OctahedronGeometry(.055),glow(0x218bff,3));scene.add(D);point(D,0x318aff,.51,.95,0,0,0)
 let water=box(scene,glow(0x3587fc,1.1),0,0,0,.22,.4,.2)
 let fume=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xdceafa,transparent:true,opacity:.46,depthWrite:false}),124);scene.add(fume);fume.frustumCulled=false
 let eyes=[]
 if(Z===2)for(let j=0;j<3;j++){let o=actor(scene,true);eyes.push(o);box(scene,mat(0x479e46,{map:tex('oak_leaves')}),j-1,.36,-4,1.05,1,1)}
 return (t,cam)=>{
 tick(t);rig.opts.exposure=Z===2?.96:1.08;rig.opts.bloom=.35
 const shot=(x,y,z,X,Y,F=38,T=0)=>{aim(cam,[x+.038*sin(t*2.1),y+.027*sin(t*1.6),z+.052*cos(t*1.93)],[X,Y,T],F);cam.userData.aperture=.135}
 let steam=-1,loc=v(),size=1,haze=(p,a,k=1)=>{loc=p;steam=a;size=k}
 let grip=(k,p)=>hand(E,k,p,v(.65*k,-1,0)),drop=(p,z=1)=>{D.visible=true;D.position.copy(p);D.scale.setScalar(z)}
 let tub=(p,angle=0)=>{bucket1.visible=true;bucket1.position.copy(p);bucket1.rotation.z=angle;bucket1.water.visible=true}
 for(let o of [P,P.shadow,block,...road,D,bucket1,water,...eyes,...eyes.map(x=>x.shadow)])o.visible=false
 E.h.rotation.z=0
 let blink=bell(t%3.74,1.71,1.79,1.88)
 for(let k of side){E['eye'+k].scale.y=1-.91*blink;E['eye'+k].rotation.z=k*.06;P['eye'+k].scale.y=1-.9*bell(t%2.24,1,1.1,1.19)}
 if(Z===0){
 let jump=s(1.09,2.54,t),swim=-1.65+.07*sin(t*5),out=s(7.8,8.63,t),back=s(15.17,15.86,t)
 let px=t<1.09?-.66+.4*t:mix(-.32,1.56,jump)-2.37*out+3.14*back,py=t<1.09?0:mix(0,swim,jump)+1.16*arc(jump)+1.64*out-1.65*back
 P.visible=t<5.25||t>5.74&&t<22.42
 if(t<1.09){px=-.72;py=.07*sin(t*15)}
 if(t>=11.5&&t<15.58){px=-.74;py=0}
 pose(P,px,py,.26,t<1.09?.1:t<2.3?1.33:t<11.5?-1.38:t<15.58?.21:-1.12,.12*sin(4*t),-.24,.22,.46*sin(t*14),.052)
 P.shadow.visible=py>-.14&&P.visible
 for(let k of side){P['a'+k].rotation.x=t<2.34?-2.6+.42*sin(t*14+k):-.79+.58*sin(8*t+k);P['a'+k].rotation.z=k*(t<1?.63:.31)}
 let ex=-1.47,ey=0,ez=0,yaw=1.15,lean=.23,nod=.17,step=0,bend=.09
 if(t<1.09){ex=-1.03;ez=-.58;yaw=.65;lean=.27;step=sin(t*14)*.45;shot(-.91,1.91,2.71,-.88,1.83,48)}
 else if(t<4.17){ex=-1.75+1.34*s(1.12,2.08,t)-.41*s(2.95,3.6,t);step=sin(12*t)*.48*(1-s(2,2.3,t));nod=.21+.42*jump;shot(.2,1.26,6.24,.35,1.57,42)}
 else if(t<5.25){ex=-.35;shot(-.78,3.23,-.85,1.21,.18,44,.43);P.rotation.y=-2.39}
 else if(t<5.75){ex=-1.4;yaw=.2;nod=.49-.67*s(5.35,5.61,t);shot(-1.1,2.58,1.74,-1.4,2.47,38)}
 else if(t<7.83){ex=-.54-1.1*s(6.51,7.29,t);lean=.24+.82*bell(t,5.76,6.22,6.67);nod=.36;step=.58*sin(t*13);shot(.35,1.05,4.81,.21,1.06,41)}
 else if(t<11.5){ex=-2.08-.39*s(9.64,10.53,t);lean=.22+.23*sin(4*t);shot(-1.53,1.31,4.54,-1.42,1.36,42)}
 else if(t<15.58){ex=-1.68+.18*sin(t*4);yaw=.49;ez=-.51;shot(-.94,1.51,3.86,-1,1.41,45)}
 else if(t<18.07){ex=-.57+1.22*s(16.32,17.97,t);lean=.44*bell(t,15.51,15.95,16.45);step=.53*sin(12*t);shot(1,1.24,5.21,1,1.17,38)}
 else if(t<19.49){ex=.78;lean=.2+1.01*s(18.2,19.29,t);yaw=.56;shot(.92,1.57,3.05,.88,1.64,45)}
 else if(t<20.58){ex=.7;ey=-2.21;shot(1.7,1.6,9,1.64,1.27,38)}
 else if(t<22.42){ex=.48;ey=-2.19+1.01*s(21.48,22.44,t);lean=.6;shot(.63,.78,3.41,.65,.42,42)}
 else if(t<24.42){ex=-.74;yaw=2.36;nod=.45;bend=1.05;shot(-2.16,1.61,2.84,-.77,.95,38);P.visible=P.shadow.visible=false}
 else if(t<28.34){ex=-.74;yaw=.16;bend=1.05;nod=.55-.66*s(26.22,27.37,t);shot(-.28,1.53,2.14,-.68,1.39,40)}
 else{ex=-.74;yaw=3.12;bend=1.05*(1-s(28.34,29.29,t));lean=0;shot(-.74,1,4.72,-.74,1.55,42)}
 pose(E,ex,ey,ez,yaw,lean,nod,.087*sin(t*5),step,bend)
 if(t<1.09){grip(1,v(px+.23,2.35,.18));grip(-1,v(px-.41,1.51,.27))}
 if(t>2.12&&t<2.96)haze(v(1.38,-.23,.26),t-2.12,.69)
 if(t>2.9&&t<4.16)grip(1,v(.27,1.23+.71*abs(sin(7*t)),.31))
 if(t>5.75&&t<7.83){
 let q=bell(t,5.75,6.26,6.89),p=grip(1,v(ex+1.44,1.82-q*1.97,.33))
 if(t>6.14)haze(p,(t-6.14)%.83,.52)
 }
 if(t>=7.83&&t<15.58){
 let a=bell(t,8.42,9.51,10.26)+bell(t,11.58,12.75,13.65)
 let p=v(px-.46,py+1.07+.88*a,.59);tub(p,.21+.97*a);hand(P,-1,p.clone().add(v(0,-.17,0)))
 let target=grip(1,v(ex+.81,1.28+.89*a,.59))
 grip(-1,v(ex+.61,1.81-.62*a,-.33))
 if(a>.64){water.visible=true;water.position.copy(p).add(v(-.26,-.28,0));water.rotation.z=-.69}
 for(let when of [9.47,12.16,13.46])if(t>when&&t<when+1.05)haze(target,t-when,.85)
 }
 if(t>=15.58&&t<20.58){
 let place=s(15.82,16.19,t)
 block.visible=t<16.22;block.position.set(.51,1.36-1.68*place,0)
 for(let j=0;j<3;j++){road[j].visible=t>16.15+.58*j&&t<18;road[j].position.set(.5+j,-.27,0)}
 grip(1,t<16.24?block.position:v(ex+1.08,1.82+.96*sin(6*t),.52));grip(-1,v(ex+.97,2.2+.81*cos(7*t),-.35))
 if(t>18.12)haze(v(.72,.22,0),(t-18.12)%1.08,1.48)
 }
 if(t>=20.58&&t<22.42){for(let k of side)grip(k,v(ex+k*.8,.51+.42*sin(t*9+k),.32));haze(v(ex,.03,0),(t-20.58)%.78,.85)}
 if(t>=22.42&&t<28.34){
 let q=bell(t,24.43,25.51,26.76)
 for(let k of side){E['l'+k].rotation.x=-2.08;E['n'+k].rotation.x=1.74;grip(k,v(ex+.22*k,.58+.77*q,.43))}
 E.h.rotation.z=-.22+.26*s(25.85,26.96,t)
 if(t>=24.76&&t<25.74)drop(v(ex+.21,1.47-.5*s(24.76,25.74,t),.48),.67)
 if(t>25.46&&t<26.73)haze(v(ex+.21,1.19,.42),t-25.46,.37)
 }
 }else if(Z===1){
 let up=s(30.26,31.67,t),lift=s(41.18,43.79,t),a=bell(t,31.8,32.52,33.29)+bell(t,35.7,36.41,37.19)+bell(t,38.6,39.4,40.09)
 let height=1.76+.035*sin(4*t)+.41*a+.83*lift
 pose(E,-.38,0,0,.44,.05,.18-.44*lift,.27,0,.93-.87*up)
 let palm=grip(1,v(.98,height,.32));grip(-1,v(.63,1.41+.31*a,.55))
 let last=[31.4,34.34,37.85,41.28].findLast(b=>t>=b)
 if(last){let d=t-last;let u=s(0,1.04,d)
 if(d<1.13||last===41.28)drop(v(palm.x,palm.y+.114+2.38*(1-u),palm.z),1.03)
 if(d>1&&d<2.45&&last!==41.28)haze(palm,d-1,.39)
 }
 let win=s(42.44,43.72,t)
 for(let k of side){E['eye'+k].rotation.z=-k*.35*win;E['eye'+k].scale.y*=1+.74*bell(t,39.7,40.31,41.1)}
 if(t<31.21)shot(.45,1.23,6.51,0,1.51,38)
 else if(t<38.86)shot(.1,2.19,3.25-.56*s(31,38,t),.25,2.29,37)
 else shot(.27,2.61,2.93,.34,2.51+.25*lift,39)
 }else if(Z===2){
 let w=bell(t,46.18,46.76,47.99)+bell(t,49.71,50.46,51.54),h=bell(t,53.42,54.17,55.49)
 let strain=.48*w+.24*h,spin=sin(35*t)*w
 pose(E,0,0,0,.07,.09*w,.09-.41*h,.07*spin,0,.11+strain)
 let p=v(.13*spin,3.53-strain-.18*w,.17)
 if(t<55){tub(p,(t<48?1: -1)*(1.88*w+3.14*h));bucket1.water.visible=w+h<.83}
 for(let k of side){
 let q=hand(E,k,t<55?p.clone().add(v(.29*k,-.17,0)):v(k*(.99-.37*s(55.45,56.21,t)),2.24-1.59*s(55.25,56.12,t),.32),v(k,-.3,.05))
 }
 if(w+h>.29){water.visible=true;water.position.set(.13*spin,3.01-strain,.33);water.scale.y=1.62}
 for(let b of [46.42,49.98,53.51])if(t>b&&t<b+1.68)haze(v(0,2.72-strain,0),t-b,b>53?.61:1.32)
 if(t<46.1||t>=48&&t<49.68||t>=51.5&&t<53.17)shot(0,2.81,2.77,0,2.92,41)
 else if(t<48)shot(-1,1.16,8.23,0,1.8,37)
 else if(t<51.5)shot(-2.16,1.62,5.59,0,1.7,40)
 else if(t<55)shot(.66,1.31,7.36,0,1.82,39)
 else if(t<56.67)shot(0,1.5,5.61,0,1.57,39)
 else{
 E.visible=E.shadow.visible=false
 eyes.forEach((o,j)=>{o.visible=true;pose(o,j-1,-2.11+.61*s(56.75+.2*j,57.24+.2*j,t),-4.53,0,0,.07,.19*sin(8*t+j));o.shadow.visible=false})
 shot(.13,1.39,-.53,0,1.11,36,-4)
 }
 }else{
 pose(E,-1+s(58.5,60,t),0,0,1.18,.09,-.42,.12,.47*sin(t*7))
 grip(1,v(E.position.x+.97,1.94,.31));shot(.1,1.37,5.46,0,1.47,39)
 }
 fume.visible=steam>=0
 if(fume.visible){let r=rng(113)
 for(let j=0;j<fume.count;j++){
 let u=clamp((steam-r()*.33)/1.12),g=size*(.057+r()*.31)*sin(PI*u),a=r()*6.28,d=(.22+r()*.91)*size*sqrt(u)
 let q=new T.Matrix4().makeRotationZ(a+u*3).scale(v(g,g,g)).setPosition(loc.x+cos(a)*d,loc.y+u*(.88+2.52*r())*size,loc.z+sin(a)*d)
 fume.setMatrixAt(j,q)
 }fume.instanceMatrix.needsUpdate=true}
 }
}
export const shore=(s,r)=>direct(s,r,0),cave=(s,r)=>direct(s,r,1),pink=(s,r)=>direct(s,r,2),rain=(s,r)=>direct(s,r,3)
