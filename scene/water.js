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
 let b=m.b=group(m,0,L*2),h=m.h=group(b,0,B),black=0x141226
 if(dark){
 box(b,0x161526,0,.414,0,.52,.85,.28);box(h,black,0,.29,0,.58,.58,.58)
 let R=rng(444);for(let j=0;j<20;j++)box(h,j%2?0x1a152d:0x100e20,(R()-.5)*.49,.04+.5*R(),.291,.071,.069,.005)
 for(let k of side){
 let e=m['eye'+k]=group(h,.143*k,.25,.303)
 box(e,glow(0xfc48ff,3),0,0,0,.214,.061,.018);box(e,glow(0xbc00fb,2.5),0,0,.012,.069,.067,.014)
 }
 point(h,0xec24ff,.39,.95,0,.23,.41)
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
 scene.background=new T.Color([0x233f72,0x07343e,0x995ad9,0x608995][zone]);let fog=[0x527bb1,0x185157,0xed94ff,0x98cabb][zone]
 scene.fog=new T.FogExp2(fog,cave?.105:pink?.036:.049)
 rig.hemi.color.set(pink?0xffdeec:0xa7cbff);rig.hemi.groundColor.set(cave?0x2aceba:0x8f80ae);rig.hemi.intensity=1.24
 rig.key.color.set(pink?0xffcfff:cave?0x99ede7:0xb1cdff);rig.key.intensity=pink?2.19:1.54;rig.rim.color.set(pink?0xff96dd:0x69baff);rig.rim.intensity=3.11
 rig.bounce.color.set(0x9eafff);rig.bounce.intensity=.47
 rig.set(0,1,0,12,[-.48,1,.69],[.6,.5,-1])
 let batches=new Map
 function tile(c,...p){if(!batches.has(c))batches.set(c,[]);batches.get(c).push(p)}
 let leaf=mat(white(),{map:tex('oak_leaves')}),grass=mat(white(),{map:tex('grass_top')})
 function white(){return 0xffffff}
 const sand=mat(0xc1b59e,{map:tex('sand')})
 let moon
 if(!cave){
 let glowSky=new T.Mesh(new T.SphereGeometry(68,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 sky;void main(){sky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:
 'varying vec3 sky;void main(){vec3 d=normalize(sky);float d0=distance(d,normalize(vec3(.18,.21,-1.)));vec3 rgb=mix('+(pink?'vec3(.94,.43,.84),vec3(.27,.065,.42)':rain?'vec3(.39,.67,.78),vec3(.12,.26,.42)':'vec3(.21,.39,.74),vec3(.007,.02,.071)')+',smoothstep(-.07,.53,d.y));gl_FragColor=vec4(rgb+vec3(.19,.28,.49)*exp(-8.*d0),1.);}' }))
 scene.add(glowSky)
 }
 if(lake){
 moon=group(scene,4.2,5.7,-20);scene.userData.moon=moon
 box(moon,glow(0xceeaff,3),0,0,0,2.92,2.92,.14)
 for(let j=0;j<16;j++)box(moon,glow(0x849fd2,1.4),(R()-.5)*2.53,(R()-.5)*2.53,.09,.39,.39,.04)
 for(let j=0;j<76;j++)tile(0xd4f5ff,(R()-.5)*67,R()*16+2,-24,.049,.049,.049)
 let sea=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`varying vec3 p;uniform float t;
 void main(){float f=sin(4.*p.x+5.*p.z+t)+sin(2.4*p.x-7.8*p.z+t*1.7);float w=sin(32.*p.z+sin(5.*p.x+t)+t*3.+3.*f)*.17+sin(p.z*72.+p.x*2.-4.*t+2.*f)*.15+sin(13.*p.z+sin(p.x*2.)+t+f)*.12;float path=exp(-abs(p.x-1.5+.13*p.z+w*1.3)*.93);gl_FragColor=vec4(mix(vec3(.018,.083,.22),vec3(.12,.28,.54),.44+w)+vec3(.51,.8,1.)*path*pow(max(.0,w+.79),4.),1.);}`}))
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
 if(cave&&j< -7){let H=R()*8+4;tile('stone',x,H/2,z,1,H,1)}
 if(!flat||!lake&&abs(z)>1.2)for(let r=0;r<3;r++){
 let X=x+R()-.5,Z=z+R()-.5
 tile(cave?0x25936f:0x669739,X,h+.1,Z,.034,.25+R()*.26,.04)
 if(R()<.35)tile(cave?0x78ffe7:pink?0xffbcec:0xffcd52,X,h+.31,Z,.13,.14,.13)
 }
 }
 for(let j=0;j<57;j++){
 let x=(R()-.5)*44,z=-5-R()*19,H=2+R()*6
 if(lake){if(x>0)continue;if(abs(x)<6)x+=x<0?-9:9;H*=.4;tile('grass_side',x,-.21,z,4.6,.6,3.3)}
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
 if(pink)for(let j=0;j<1750;j++)tile(j%2?0xf598d6:0xffd0f5,R()*10-5,.016,R()*5-2,.09+R()*.19,.021,.15)
 if(lake){
 for(let j=0;j<110;j++){
 let x=R()*31-14,z=-14-R()*9,H=(1+sin(x*.84))*.59+R()*1.05
 if(abs(x-3)<3.9)continue
 tile(0x182237,x,.08,z,1.8,.94,2)
 tile(0x102039,x,H*.57,z,.84,H,.91)
 tile(0x0f2032,x,H,z,.47,.72,.43)
 }
 for(let j=0;j<78;j++){
 let x=-3.4-R()*3,z=R()*5-4
 tile(0x264722,x,.12,z,.06,.57,.06)
 }
}
if(cave){
 for(let j=0;j<24;j++){
 let x=R()*10-5,z=-1.6-R()*4.5
 tile('stone',x,.04,z,.65,.2,.74)
 for(let k=0;k<5;k++)tile(0x297546,x+R()*.6,.16,z+R()*.4,.06,.12+R()*.33,.073)
 tile(glowGold,x+.3,.33,z,.09,.087,.09)
 }
 let blossoms=glow(0xb2fffa,3)
 for(let k of [-2.3,-1.53,1.75,2.67]){
 tile(0x1f7638,k,.21,-.58,.047,.54,.05)
 for(let j=0;j<6;j++)tile(blossoms,k+.095*cos(j),.44+.08*sin(j),-.59,.083,.072,.082)
 point(scene,0x68ffff,.56,2,k,.59,-.55)
 }
 for(let j=0;j<10;j++)tile('stone',-4+j,-.39,-.7,1.05,.77,1.4)
}
if(pink){
 tile('oak_log',1.75,4.68,-.75,4,.48,.58)
 for(let j=0;j<26;j++)tile(leaf,(j%7)*.64-.59,5.37+.66*Math.floor(j/7),-.74+.55*Math.sin(j),1.23,1.12,1.56,0,0,0,[0xff96ce,0xffc5ea,0xe16aa8][j%3])
 for(let j=0;j<420;j++){
 let x=R()*9-4.5,z=R()*5-2.5
 tile(j%2?0xff90d4:0xffd9f0,x,.027,z,.2+R()*.16,.017,.23)
 }
 for(let j=0;j<91;j++)tile(j%2?0xf572ba:0xfbddf4,R()*4.3-2.12,.58+R()*.36,-3.45,.067,.063,.07)
 for(let i=-4;i<=4;i++)tile(leaf,i,.48,-3.97,1,.96,.87,0,0,0,0x69b638)
 box(scene,glow(0xffedfd,3.7),-.34,5.6,-18,2,2,.23)
}
if(rain){
 for(let k of [-1,1]){
 tile('birch_log',k*2.7,2.1,-.6,.72,4.3,.75)
 for(let j=0;j<4;j++)tile(0xc4362f,k*(2+.53*j),3.27,-1,1,1,2)
 for(let j=0;j<24;j++)tile(0xfdfadf,k*(1.67+R()*2.3),2.89+.79*R(),.02,.12,.14,.1)
 }
 for(let i=0;i<290;i++)tile(0x386732,R()*8-4,.27,-1-R()*3,.07,.21+R()*.69,.07)
}

 for(let [c,a] of batches){let q=batch(scene,c,a);q.castShadow=false}
 let airy=new T.InstancedMesh(new T.BoxGeometry(),glow(pink?0xffa3d9:rain?0x8abdcb:cave?0x80fff5:0xbb48ff,1.6),rain?1600:180);airy.frustumCulled=false;scene.add(airy)
 return t=>{
 if(lake)scene.userData.sea.material.uniforms.t.value=t
 for(let i=0;i<airy.count;i++){let y=7-((i*17.93+t*(rain?10:.53))%7)
 let d=rain?.013:pink?.052:.013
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
 let FX=new T.InstancedMesh(new T.BoxGeometry(),glow(Z===2?0xffade7:0x92dbff,1.65),180)
scene.add(FX);FX.frustumCulled=false
let friend=actor(scene,true),pails=[bucket(scene),bucket(scene),bucket(scene)]
let jet=new T.InstancedMesh(new T.BoxGeometry(),glow(0x68bdff,1.58),97);scene.add(jet);jet.frustumCulled=false
const splatter=(o,dt,amp=1)=>{
 FX.visible=dt>=0&&dt<1.3
 if(!FX.visible)return
 const R=rng(781)
 for(let j=0;j<180;j++){
 let u=clamp((dt-.22*R())/(.46+R()*.61)),d=amp*R()*u*1.92,th=R()*PI*2,size=amp*(.011+.062*R())*sin(PI*u)**.37
 let p=o.clone().add(v(d*cos(th),arc(u)*amp*(.17+R()*1.21),d*sin(th)))
 FX.setMatrixAt(j,new T.Matrix4().makeRotationZ(th+u).scale(v(size,size,size)).setPosition(p))
 }FX.instanceMatrix.needsUpdate=true
}
function pour(start,end,amt,t){
 if(amt<=0)return
 jet.visible=true
 for(let j=0;j<97;j++){
 let r=(t*2.37+j*.618)%1
 let p=start.clone().lerp(end,r*r);p.y+=.11*sin(PI*r)
 p.x+=.058*sin(j*42)*r;p.z+=.072*cos(j*93)
 let size=(.017+.043*(j%5)/4)*amt
 jet.setMatrixAt(j,new T.Matrix4().makeRotationX(j).scale(v(size,size*1.35,size)).setPosition(p))
 }jet.instanceMatrix.needsUpdate=true
}
function expression(o,wide,slant,blink=0){
 for(let k of side){
 let e=o['eye'+k]
 e.rotation.z=k*slant;e.scale.y=max(.04,wide*(1-blink))
 }
}
function joint(o,k,elbow,wrist){
 let a=o['a'+k],e=o['e'+k]
 for(let [g,p] of [[a,elbow],[e,wrist]]){
 let dir=p.clone().sub(g.getWorldPosition(v())).normalize()
 g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromUnitVectors(v(0,-1,0),dir))
 }
 return o['hand'+k].getWorldPosition(v())
}
function foot(o,k,dest,pole){
 let l=o['l'+k],n=o['n'+k],base=l.getWorldPosition(v()),d=dest.clone().sub(base)
 let len=min(2*o.L-.0001,d.length());d.normalize()
 let hinge=pole.addScaledVector(d,-pole.dot(d)).normalize().multiplyScalar(sqrt(o.L**2-len**2/4))
 for(let [g,sign] of [[l,1],[n,-1]]){
 let dir=d.clone().multiplyScalar(len/2).addScaledVector(hinge,sign).normalize()
 g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromUnitVectors(v(0,-1,0),dir))
 }
}
const ring=[]
if(Z===0)for(let j=0;j<6;j++){
 let a=new T.Mesh(new T.RingGeometry(.965,1,64),new T.MeshBasicMaterial({color:0xc8f3ff,transparent:true,side:T.DoubleSide,depthWrite:false}))
 scene.add(a);a.rotation.x=-PI/2;ring.push(a)
}

 let eyes=[]
 if(Z===2)for(let j=0;j<3;j++){let o=actor(scene,true);eyes.push(o);box(scene,mat(0x479e46,{map:tex('oak_leaves')}),j-1,.36,-4,1.05,1,1)}
 return (t,cam)=>{
 E.rotation.z=0
 for(let k of side)E['l'+k].rotation.z=0
 tick(t);rig.opts.exposure=Z===2?1.08:1.03;rig.opts.bloom=.5
 const shot=(x,y,z,X,Y,F=38,T=0)=>{aim(cam,[x+.038*sin(t*2.1),y+.027*sin(t*1.6),z+.052*cos(t*1.93)],[X,Y,T],F);cam.userData.aperture=.135}
 let steam=-1,loc=v(),size=1,haze=(p,a,k=1)=>{loc=p;steam=a;size=k}
 let grip=(k,p)=>hand(E,k,p,v(.65*k,-1,0)),drop=(p,z=1)=>{D.visible=true;D.position.copy(p);D.scale.setScalar(z)}
 let tub=(p,angle=0)=>{bucket1.visible=true;bucket1.position.copy(p);bucket1.rotation.set(0,0,angle);bucket1.water.visible=true}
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
  friend.visible=friend.shadow.visible=jet.visible=FX.visible=false
 for(let o of pails)o.visible=false
 let B=(a,b,c)=>bell(t,a,b,c),S=(a,b)=>s(a,b,t)
 let h1=(k,x,y,z=.35)=>hand(E,k,v(x,y,z),v(.69*k,-1,.2))
 const land=(start,dur)=>1-(1-clamp((t-start)/dur))**4
 let C=(x,y,z,X,Y,F=38,T=0)=>{
 let cut=[0,1.1,4.17,5.25,5.76,7.83,11.5,15.58,18.07,19.47,20.58,22.42,24.42,28.34,30.1,31.14,34.18,37.76,41.3,44.5,46.1,48,49.68,51.5,53.17,55,56.67,58.5].filter(i=>i<=t).pop()
 let tail=1-land(cut,.62)
 aim(cam,[x+.14*tail,y+.08*tail,z+(z-T)*.092*tail],[X,Y,T],F)
 }
 // World space contacts. Swing foot moves only between lift-off and heel strike.
 function walk(o,from,to,start,end,count,yaw,height=0){
 const u=clamp((t-start)/(end-start))*count, stride=(to-from)/count
 for(let k of side){
 let x=from,lift=0
 for(let j=(k===1?0:1);j<count;j+=2){
 let f=clamp(u-j)
 x=mix(x,from+stride*min(count,j+1.5),s(0,1,f))
 lift+=.16*arc(f)
 }
 foot(o,k,v(x+k*.126*cos(yaw),height+lift,o.position.z-k*.126*sin(yaw)),v(sin(yaw),0,cos(yaw)))
 }
 }
 function hold(o,k,g,local,pole){
 let point=g.localToWorld(local)
 return hand(o,k,point,pole)
 }
 if(Z===0){
 E.visible=true;water.visible=false
 if(t>=7.83&&t<15.58)steam=-1
 scene.userData.moon.position.set(t>=22.4?-.1:t>15.5?3.8:4.6,t>=22.4?4.03:5.5,-20)
 for(let j=0;j<6;j++){let u=(t*1.23+j/6)%1,r=ring[j];r.position.set(P.position.x,-.282,.28);r.visible=P.visible&&P.position.y<-.64;r.scale.setScalar(.24+1.27*u);r.material.opacity=.57*(1-u)**2}
 if(t<1.1){
 let turn=S(.44,.84),bounce=sin(19*t)
 pose(P,-.49,.018*bounce,.31,.21-.16*turn,.038*bounce,-.16,-1.27*turn,.43*sin(t*16),.025)
 pose(E,-1.36,0,-.28,.45,.22,.22,.1,.54*sin(13*t+.65),.1)
 for(let k of side){P['a'+k].rotation.set(-2.48+.42*k*bounce,0,k*.53);P['e'+k].rotation.x=-.44+.2*cos(t*17)}
 joint(E,1,v(-1.05,2.92,.05),v(-.27,2.6,.03));h1(-1,-2.33+.18*bounce,1.22,.3)
 C(-.89,1.67,2.9,-.87,1.81,47)
 }else if(t<4.17){
 let u=clamp((t-1.22)/.68),w=S(1.74,2.02),b=S(2.21,2.85),px=-.27+1.99*u+.22*b
 pose(P,px,1.13*arc(u)-1.92*w+.57*b+.043*sin(12*t),.23,1.49-2.84*b,-.13-.59*u+.66*b,.19-.31*b,0,.73*sin(17*t)*(1-u),.16*B(1.1,1.22,1.34))
 for(let k of side){P['a'+k].rotation.x=-1.87+.93*sin(11*t+k*2.1);P['e'+k].rotation.x=-.98+.51*k*sin(t*8)}
 let run=S(1.12,2.03),pain=S(2.38,2.75),shake=B(2.39,2.68,3.2)
 let ex=-1.44+1.16*run-.36*pain
 pose(E,ex,0,0,1.41,.16+.36*B(1.5,1.98,2.38)-.42*shake+.43*S(3.14,3.41),.3+.38*run-.34*shake,.01,.72*sin(13*t)*(1-run),.14+.16*B(1.39,1.58,1.86)+.22*S(3.12,3.43))
 walk(E,-1.44,-.28,1.12,2.03,4,1.41);if(t>2.03)walk(E,-.28,-.64,2.38,2.75,2,1.41);let q=B(1.58,2.04,2.45)
 for(let k of side){
 let p=h1(k,ex+1.31-2.24*q-.61*pain+.14*sin(34*t)*shake,1.77+.92*q+pain*(k>0?.31:-.38)+shake*.45,k*.3)
 if(k>0&&t>2.36&&t<3.48)haze(p,t-2.36,.62)
 }
 splatter(v(1.48,-.26,.23),t-1.77,1.05)
 C(.31,1.28,5.83,.33,1.42,41)
 }else if(t<5.25){
 pose(P,1.42,-1.37+.05*sin(6*t),.22,-2.28,.16,-.6,.08*sin(t*7),0)
 for(let k of side){P['a'+k].rotation.set(-.58-.41*sin(7*t+k),0,k*.75);P['e'+k].rotation.x=-1.03}
 pose(E,-.32,0,0,1.39,.21,.68,0)
 C(-.81,3.6,-.97,1.12,.4,43,.32)
 }else if(t<5.76){
 let anger=S(5.4,5.62);expression(E,1.14+.26*anger,.44*anger,B(5.45,5.5,5.57))
 E.h.rotation.x=.31-.48*anger;E.h.rotation.z=-.18+.13*anger
 C(-1.13,2.39,1.47,-1.38,2.53,33)
 }else if(t<7.83){
 let q=B(5.76,6.13,6.91),f=S(6.17,6.69),j=B(6.17,6.58,7.03),ex=-.59-.41*f
 pose(E,ex,.22*j,0,1.42,.16+1.01*q-.5*j+.53*f,.51-.24*q,.08,.38*j,.2+.29*q)
 foot(E,1,v(-.88,0,.2),v(1,0,0));foot(E,-1,v(-.42-.24*f,.43*j,-.21),v(1,0,0))
 let hit=h1(1,ex+1.06+.49*q-.69*f,1.18-.47*q+.76*f+.23*sin(23*t)*j,.34)
 h1(-1,ex-1.28+1.89*f,1.36+.45*q-.18*j,-.38)
 if(t>6.12)haze(hit,t-6.12,.76)
 pose(P,1.88,-1.34+.03*sin(t*9),.2,-1.07,.05,-.28,.29*S(7.43,7.8))
 for(let k of side)hand(P,k,v(1.54+.18*k,.21+.08*sin(9*t+k),.45))
 C(.35,.94,4.42-.26*B(5.8,6.21,6.8),.47,1.01,41)
 }else if(t<11.5){
 let advance=S(8.15,9.13),ex=-2.84+.69*advance-1.8*S(9.77,10.98),px=-.61-.16*advance
 let dump=B(8.8,9.33,9.9),burn=S(9.4,9.8),hop=arc((t-9.48)/.74),duck=S(10.18,10.8)
 pose(P,px,0,.33,-1.37,.19+.43*dump-.21*burn,.03+.32*dump,-.17,.11,.086)
 pose(E,ex,.27*hop,0,1.29,.25+.17*advance-.64*hop+.51*duck,.22+.56*burn,.14,.55*sin(12*t)*advance*(1-duck),.09+.75*duck)
 walk(P,-.61,-.77,8.15,9.13,2,-1.37)
 if(t<=9.77)walk(E,-2.84,-2.15,8.15,9.13,3,1.29,.27*hop)
 if(t>9.77)walk(E,-2.15,-3.95,9.77,10.98,5,1.29,.27*hop)
 let p=v(px-.49-.12*dump,1.19+.29*burn,.33)
 tub(p,.13+1.5*dump);bucket1.water.visible=t<9.43
 for(let k of side){hold(P,k,bucket1,v(.02,-.12,k*.29),v(0,-1,k*.6))
 h1(k,ex+.49-.71*burn-.32*dump,1.65+(k>0?1.39*B(8.3,9.22,9.96):.53*dump)+1.05*hop-1.1*duck,-k*.45)}
 if(t>9.19&&t<9.8)pour(p,v(ex+.21,0,.21),B(9.19,9.46,9.8),t)
 if(t>9.35)haze(v(ex+.14,.26,.18),t-9.35,.95)
 splatter(v(-1.73,.05,.32),t-9.39,.59)
 C(-1.58,1.31,5.68,-1.67,1.39,37)
 }else if(t<15.58){
 let pop=S(12.51,12.89),dodge=B(12.95,13.37,14.27),swat=S(14,14.45)
 let ex=-1.35,px=-.79
 E.visible=t>12.59&&t<15.11
 pose(P,px,0,.48,.05,.23*swat,-.07+.56*swat,-.36*S(15,15.55),0,.08)
 pose(E,ex,-1+pop,-.32,.16,.16+.89*swat,.33+.64*swat,.04,0,.21+.8*swat)
 for(let k of side){h1(k,ex+k*1.27,2.72+.25*pop-2.4*swat,.23)}
 let p=v(px-.69+.1*swat,1.11+.61*dodge-.23*swat,.82)
 tub(p,-2.34*dodge-.8*swat);bucket1.water.visible=t<13.3
 hold(P,-1,bucket1,v(.07,-.11,-.29),v(-1,-1,0));hand(P,1,v(px+.51-.9*swat,.72+.23*swat,1.02))
 if(t>13.06&&t<13.67)pour(p,v(ex,1.6,-.11),1,t)
 if(t>13.14)haze(v(ex,1.41,-.12),t-13.14,1.15)
 if(t>14.09&&t<14.9)haze(v(ex,.35,-.11),t-14.09,.55)
 C(-1.1,1.43,4.19,-1.12,1.56,44)
 }else if(t<19.47){
 let ex=-.47+1.63*clamp((t-16.1)/1.76),trip=S(18.07,18.28),fall=S(18.91,19.42)
 let sx=3.41
 pose(P,sx,-1.32-.66*B(17.24,17.65,17.96)+.05*sin(t*9),.19,-1.21,.34*B(17.12,17.5,17.86),-.29,0)
 for(let k of side)hand(P,k,v(sx-.48,.08+.13*sin(8*t+k),.43*k))
 pose(E,ex,-.85*trip-1.31*fall,0,1.38-1.29*trip,.79*B(15.62,16.07,16.51)+.17,.36+.42*trip,0,.43*sin(10*t)*(1-trip),.13)
 E.b.rotation.z=.29*fall
 let put=S(15.76,16.08)
 block.visible=t<16.08;block.position.set(.39+.08*put,1.06-1.33*put,0)
 block.scale.y=1-.404*put
 for(let j=0;j<3;j++){road[j].visible=t>=16.08+j*.38&&t<17.61+(2-j)*.23;road[j].position.set(.47+j,-.27,0)}
 if(t<18.07)walk(E,-.47,1.16,16.1,17.86,4,1.38,.01)
 for(let k of side){
 let raise=B(16.46,16.94,17.71),free=S(16.08,16.55)
 let dest=v(ex+1.4*(1-trip)+k*.62*trip,1.49+.97*raise*k+.36*S(17.31,17.89)+trip*k-.97*fall,-.25*k)
 let base=v(.32,.98-.96*put,-.54*k)
 hand(E,k,base.lerp(dest,free),v(-.25,-1,-k*.51))
 }
 if(t>17.45)splatter(v(2.52,-.25,.2),t-17.45,.56)
 if(t<18.07)C(1.33,1.28,5.73,1.33,1.32,39)
 else C(1.33,1.38,3.44,1.29,1.22-.67*fall,43)
 if(t>19.25)haze(v(1.18,-.05,.17),t-19.25,1.65)
 }else if(t<22.42){
 let u=S(20.45,21.87),rise=B(20.8,21.6,22.12),crawl=S(21.49,22.25),xx=.59-1.22*u
 pose(P,2.26,-1.22+.12*sin(t*8),-.38,-.42,0,0,.22)
 P.a1.rotation.x=-2.8+.27*sin(15*t)
 pose(E,xx,-1.87+1.27*rise+.55*crawl,0,-1.38+.77*crawl,.78+.68*crawl,.31,0,.51*sin(18*t),.35)
 for(let k of side){h1(k,-.47+sin(12*t+k)*.41,.04+.51*max(0,sin(11*t+k)),k*.42)}
 haze(v(xx,.1+rise*.35,0),(t-19.46)%.87,t<20.58?1.77:.78)
 splatter(v(xx,-.24,0),(t-19.43)%1.1,.93)
 if(t<20.58)C(3.12,1.74,11.41,1.6,1.16,38)
 else{
 let pull=S(20.61,21.48),drop=S(21.76,21.99),bounce=B(21.99,22.045,22.165)
 let a=1.04+.54*drop-.12*bounce,hip=.94*pull-.91-.69*drop+.08*bounce
 let pelvis=v(1.41-.59*pull-.38*drop,hip+.92*pull,.08)
 pose(E,0,0,0,0,.07,.37-.49*pull+.23*drop,0)
 E.rotation.set(0,-PI/2,0);E.rotateX(a)
 E.position.copy(pelvis).sub(v(0,1.42,0).applyQuaternion(E.quaternion))
 E.shadow.visible=drop>.5;E.shadow.position.set(-.58,.012,.05)
 for(let k of side){
 let fan=S(21.77+.026*k,22.07+.034*k)
 hand(E,k,v(-.93-.11*k-.19*fan,.072+.23*arc(fan),.08+k*(.59+.76*fan)),v(-.25,1-fan,k*(.62+fan)))
 }
 pose(P,1.94,-1.19+.045*sin(t*7),2.17,-1.51,0,-.11,.18)
 P.a1.rotation.x=-2.83+.26*sin(15*t);P['a-1'].rotation.x=-.74
 haze(v(.14,.41+.92*pull,0),t-20.54,1.13)
 C(-4.79+.54*land(21.78,.52),1.09-.36*drop+.06*bounce,.51,-.14,.73-.25*drop,40,.42)
 }
 }else if(t<28.34){
 let sad=B(24.42,25.11,25.68),ouch=B(25.37,25.79,26.3),firm=S(27.48,28.23)
 pose(E,-.83,0,0,t<24.42?2.01:.11,.14+.37*sad-.23*ouch,.27+.28*sad-.44*ouch-.36*firm,-.09,0,1.32)
 for(let k of side){
 let target=E.localToWorld(v(k*.24,1.39,.97))
 foot(E,k,target,v(0,1,0))
 hand(E,k,E.localToWorld(v(k*.24,1.97+.17*sad,.62)),v(k,-.14,.13))
 }
 E.h.rotation.z=-.18+.11*firm
 expression(E,.69+ouch*1.92,-.29*(1-firm)+.67*firm,B(24.42,24.61,24.85)+B(26.31,26.42,26.55))
 let eye=E.eye1.getWorldPosition(v())
 if(t>24.74&&t<25.65)drop(eye.clone().add(v(0,-.06-.29*S(24.94,25.61),.082)),.92)
 if(t>25.36)haze(eye.clone().add(v(.09,-.2,.08)),t-25.36,.41)
 if(t<24.42)C(-2.17,1.38,4.43,-.59,.99,39)
 else C(-.63,1.12,1.87,-.76,1.17,39)
 }else{
 let u=S(28.39,28.93),turn=S(29.1,29.7)
 pose(E,-.81,0,0,PI*(1-turn),.08+.62*(1-u),-.13,.14*(1-turn),.18*sin(9*t),1.1*(1-u))
 C(-.81,1.57,4.91-1.42*S(28.39,30.07),-.81,1.61,39)
 }
 }
 if(Z===1){
 D.visible=false;steam=-1
 let burn=B(31.47,32.04,32.52)+B(35.29,35.71,36.17),flinch=B(32,32.45,33.17)
 let curious=B(38.64,39.25,39.87),fear=B(40.17,40.57,41.39),joy=S(42.26,43.69),lift=S(42.09,43.12)
 let A=B(31.33,31.64,32.11)+B(35.15,35.5,35.98)
 pose(E,-.43,0,.09,.78,.13+.36*flinch-.54*burn,.11+.31*flinch-.44*lift,.07-.62*curious,0,1.14)
 for(let k of side){E['l'+k].rotation.x=-1.88;E['n'+k].rotation.x=1.63;E['l'+k].rotation.z=k*.52}
 let shoulder=E.a1.getWorldPosition(v()),tip=v(.96,.97,0)
 let p1=joint(E,1,v(.18,.76+.2*A,.39),v(1.16,1.28+.77*A+.72*lift,.35))
 if(lift>0)p1=hand(E,1,v(.96-.39*lift,1.18+.8*lift,.44),v(.24,-1,0))
 let p2=grip(-1,v(.66-.46*flinch,.56+.5*A+.87*flinch,.18+.35*flinch))
 expression(E,.73+1.54*burn+1.22*curious+.93*fear,.29*(1-joy),B(33.56,33.68,33.79)+B(40.63,40.76,40.92))
 E.h.rotation.z=.24*burn-.1*joy
 for(let k of side){
 let q=E['eye'+k]
 if(!q.smile){q.smile=group(q);for(let j of side)box(q.smile,glow(0xf353ff,3),j*.051,0,.02,.138,.039,.03).rotation.z=-j*.66}
 q.smile.visible=joy>.64;q.children[0].visible=q.children[1].visible=!q.smile.visible
 }
 for(let d of [31.47,35.32,38.26,40.84,41.96]){
 let f=t-d
 if(f>-.7&&f<.09)drop(p1.clone().add(v(0,.1+1.85*(1-S(d-.7,d)),0)),1.03)
 if(f>0&&f<1.1&&d<36)haze(p1.clone().add(v(0,.19,0)),f,.56)
 if(f>0&&f<.81&&d>36)splatter(p1,f,.22)
 }
 if(t>41.96)drop(p1.clone().add(v(0,.104,.015)),1.28)
 friend.visible=t>=38.18&&t<40.27
 if(friend.visible){
 let q=B(38.17,38.6,40.3)
 pose(friend,.28,-.13-.69*(1-q),-1.56,-.23,.83,.89,-.08,0,.49)
 friend.shadow.visible=false;friend.h.rotation.z=.28
 grip(-1,v(.52,.84,.26));hand(friend,1,v(.87,1.58,-.55))
 }
 if(t<31.14)C(.22,1.56,7.62,.12,1.41,36)
 else if(t<34.18)C(.37,1.14,3.22,.22,1.18,35)
 else if(t<37.76)C(.28,1.28,2.64,.27,1.41,36)
 else if(t<41.3)C(.18,1.54,3.06,.24,1.99,37)
 else C(.17,1.68,2.94,.21,1.92+.16*lift,37)
 }
 if(Z===2){
 steam=-1;water.visible=bucket1.visible=false
 if(t<56.67){
 let first=t<48,second=t>=48&&t<51.5,start=first?44.47:second?48:51.5
 let tip=first?46.21:second?49.88:53.36
 let tilt=S(tip,tip+.23),brace=B(tip-.13,tip+.12,tip+.37)
 let leap=first?S(46.44,46.77):0,release=first?S(46.52,46.7):second?S(50.38,50.5):S(53.72,53.98)
 let fall=second?clamp((t-50.13)/.56):0,smack=second?B(50.67,50.74,50.98):0
 let rot=fall*fall*1.57-.11*smack,look=B(55.2,55.64,56.23),ready=S(start,start+.32)
 let spread=S(53.8,54.19),rest=S(54.87,55.31),happy=B(55.24,55.77,56.55)
 let bend=.081+.17*brace+.14*happy,hip=1.42-bend
 let X=.13*sin(5*(t-start))*(1-tilt)-.44*fall,base=hip*cos(rot)+.29*fall+leap*3.22
 E.visible=true
 pose(E,X,0,0,.12*look,.045*sin(t*5)-.14*brace,.16*brace-.23*tilt+.38*look,.41*sin(t*7)*look,0,bend)
 E.rotation.z=rot
 E.position.set(X+1.42*sin(rot),base-1.42*cos(rot),0)
 E.shadow.position.x=X;E.shadow.visible=leap<.7
 E.h.rotation.z=.15*sin((t-start)*6)*(1-tilt)-.15*smack
 if(!fall&&!leap)for(let k of side)foot(E,k,v(.21*k,.02,0),v(0,0,1))
 let p=E.localToWorld(v(.07*sin(6*t)*(1-tilt),3.57-.35*(1-ready)-.46*tilt,.16+.38*(1-ready)))
 let angle=PI*tilt+.24*sin((t-start)*6)*(1-tilt)
 if(first&&t>46.55){
 let f=clamp((t-46.55)/.68)
 p.set(-1.32*f,3.68+1.28*f-4.53*f*f,.21);angle=PI+PI*f
 }else if(second&&t>50.61){
 let f=S(50.61,50.86)
 p.lerp(v(-2.61,.43,.46),f);angle+=PI*f
 }else if(!first&&!second&&t>53.76){
 let f=clamp((t-53.76)/.65)
 p.set(1.86*f,3+.51*f-3.09*f*f,.19);angle+=PI*f
 }
 p.z+=first?1.28*S(46.55,46.69):second?1.18*S(50.38,50.63):1.14*S(53.77,54.04);tub(p,angle);bucket1.rotation.z=rot*(1-S(50.61,50.86));bucket1.rotation.x=angle;bucket1.water.visible=tilt<.49
 for(let k of side){
 let goal=bucket1.localToWorld(v(k*.333,-.12,0))
 let free=E.localToWorld(v(k*(.49+.73*spread-.57*rest+.43*happy),.79+1.27*spread-1.36*rest+.58*happy+.26*k*look,.25))
 if(second)free.set(-1.16+.46*k,.15,.51*k)
 hand(E,k,goal.lerp(free,release),v(k*cos(rot),k*sin(rot)-.11,.06))
 }
 expression(E,.79+1.43*brace+.53*happy,.26*(1-spread)-.24*happy,B(start+.74,start+.85,start+.96))
 if(t>tip+.09&&t<tip+1.42){
 let head=E.h.localToWorld(v(0,.52,.1))
 if(tilt>.2&&release<.63)pour(p,head,.83,t)
 haze(head,t-tip-.09,first?1.2:second?1.09:.45)
 }
 if(first&&t>46.81){E.visible=false;haze(v(0,3.64,.1),t-46.81,.77)}
 if(second&&t>50.63)splatter(v(-1.41,.12,.12),t-50.63,.68)
 if(t>53.54&&t<54.8)splatter(v(0,2.54-1.8*S(53.54,54.7),.22),t-53.54,.82)
 if(t<46.1||t>=48&&t<49.68||t>=51.5&&t<53.17)C(.04,2.72,3.2,0,2.65,43)
 else if(first)C(.08,1.13,8.17-.61*leap,0,2.53+1.36*land(46.49,.71),37)
 else if(second){let catchup=land(50.54,.53);C(.11,1.19-.7*catchup,6.13-.84*catchup,-.23-.56*catchup,1.64-.7*catchup+.067*smack,39)}
 else if(t<55)C(.11,1.26,5.69,0,1.86,40)
 else C(.09,1.54,4.98,0,1.54,39)
 }else{
 E.visible=E.shadow.visible=false
 eyes.forEach((o,j)=>{
 let delay=[.33,.15,0][j],u=S(56.73+delay,56.95+delay),a=S(57.29+delay,57.61+delay)
 let xx=(j-1)*1.35,yy=1.09+.17*u-.15*a
 o.visible=true;pose(o,xx,yy-2.52,-4.54,0,.04,-.03,.27*sin(t*6+j),0)
 o.shadow.visible=false;o.scale.setScalar(1);o.position.y+=.04
 
 let q=pails[j];q.visible=true;q.position.set(xx,yy-.54+1.41*u-.91*a,-4.21);q.rotation.x=2.43*a;for(let k of side)hold(o,k,q,v(k*.33,-.13,0),v(k,-.12,0))
 if(j===1&&t>57.21)haze(v(xx,1.39,-4.32),t-57.21,.44)
 })
 C(.13,1.29,.18,0,1.37,38,-4.49)
 }
 }
 if(Z===3){
 let u=S(58.95,60),x=-.89+u*.8
 pose(E,x,0,0,1.41-.87*u,.13-.12*u,.17-.34*u,.12*sin(6*t),.55*sin(10*t)*u,.1)
 walk(E,-.89,-.09,58.95,60,3,1.41-.87*u);C(.1,1.37,5.46,0,1.47,39);for(let k of side)grip(k,v(x+.27+.55*u,1.03+1.38*u,k*.45))
 }

 fume.visible=steam>=0
 if(fume.visible){let r=rng(113)
 for(let j=0;j<fume.count;j++){
 let u=clamp((steam-r()*.33)/1.12),g=size*(.069+r()*.34)*sin(PI*u),a=r()*6.28,d=(.22+r()*.91)*size*sqrt(u)
 let q=new T.Matrix4().makeRotationZ(a+u*3).scale(v(g,g,g)).setPosition(loc.x+cos(a)*d,loc.y+u*(.88+2.52*r())*size,loc.z+sin(a)*d)
 fume.setMatrixAt(j,q)
 }fume.instanceMatrix.needsUpdate=true}
 }
}
export const shore=(s,r)=>direct(s,r,0),cave=(s,r)=>direct(s,r,1),pink=(s,r)=>direct(s,r,2),rain=(s,r)=>direct(s,r,3)
