import * as T from 'three';
import {rng,clamp,s,mix,batch,box,mat,group,v} from './lib.js';

export function sky(scene,solar=false){
 let mesh=new T.Mesh(new T.SphereGeometry(390,40,20),new T.ShaderMaterial({
  uniforms:{solar:{value:solar?1:0}},depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float solar;
  void main(){
   vec3 d=normalize(dir);float y=max(.0,d.y);
   vec3 c=mix(vec3(1.48,1.56,1.32),vec3(.086,.48,.96),smoothstep(.0,.49,y));
   c=mix(c,vec3(.017,.19,.55),smoothstep(.44,.9,y));
   float r=distance(d,normalize(vec3(-.72,.51,-1.)));
   c+=vec3(1.,.73,.35)*(.06/(r*r+.031)+4.*(1.-smoothstep(.057,.062,r)));
   if(solar>.5){
     float a=distance(d,normalize(vec3(0.,.119,-1.)));
     c=mix(vec3(1.45,.472,.062),vec3(.31,.031,.067),smoothstep(-.07,.38,d.y));
     c+=vec3(1.,.32,.03)*.044/(a*a+.032);
     c+=vec3(4.,3.1,1.1)*(1.-smoothstep(.158,.16,a));
     c+=vec3(.85,.28,.05)*exp(-abs(a-.16)*46.);
   }
   gl_FragColor=vec4(c,1.);
  }`
 }));mesh.renderOrder=-10;scene.add(mesh);return mesh
}
export function lights(scene,kind='day'){
 let day=kind==='day',night=kind==='cave',sun=kind==='sun',title=kind==='title';
 const add=(a)=>{scene.add(a);return a};
 let hemi=add(new T.HemisphereLight(day?0xd4eaff:0x809ed7,day?0xffd697:0xff4c19,day?1.38:night?.88:sun?.045:.38));
 let key=add(new T.DirectionalLight(day?0xffe6bd:night?0xffb481:sun?0xff9a42:0xffecbf,day?3.2:night?2.45:sun?.08:2.4));
 let rim=add(new T.DirectionalLight(day?0xffe89b:night?0x4bddff:sun?0xffd46b:0x80eaff,day?2.6:night?3.4:sun?5:3.2));
 let bounce=add(new T.DirectionalLight(night?0xff4e0a:0xb1ddff,night?1.42:sun?.025:day?.52:.32));
 bounce.position.set(1,night?-1:.4,.7);
 add(key.target);add(rim.target);
 key.castShadow=!sun;
 key.shadow.mapSize.set(2048,2048);key.shadow.radius=3.1;
 scene.background=new T.Color(day?0xa9d7ea:night?0x3e2942:0x000000);
 if(!title)scene.fog=new T.FogExp2(day?0xb6dbeb:night?0x442941:sun?0xff973e:0x102239,day?.009:night?.022:sun?.008:.08);
 let dome=day||sun?sky(scene,sun):null;
 let opts={};
 function start(){
  Object.assign(opts,{bloom:day?.19:sun?.26:night?.32:.27,ray:day?.23:sun?.15:.04,flash:0,flare:0xffe7b6,exposure:day?.86:sun?.78:night?.96:.92,sun:day?[-.03,1.23]:[.5,.9],ao:.12})
 }
 function set(x,y,z,span=9,dir=[-.65,1,.62],back=[1,.72,-1]){
  key.position.set(...dir).normalize().multiplyScalar(110).add(v(x,y,z));
  key.target.position.set(x,y,z);rim.target.position.set(x,y,z);
  rim.position.set(...back).normalize().multiplyScalar(20).add(v(x,y,z));
  let c=key.shadow.camera;c.left=c.bottom=-span*.5;c.top=c.right=span*.5;c.near=1;c.far=225;c.updateProjectionMatrix();
  key.shadow.normalBias=span*.00085;key.shadow.bias=-span*.0000025;
 }
 start();set(0,0,0);
 return {key,rim,bounce,hemi,opts,start,set,dome}
}
export function point(p,color,power,dist,x,y,z){
 let o=new T.PointLight(color,power,dist,2);o.position.set(x,y,z);p.add(o);return o
}
export function glow(c,power=2,props={}){return new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(power),...props})}
export function beam(p,a,b,rt,rb,color,strength=.3){
 let dir=v(...b).sub(v(...a)),g=new T.CylinderGeometry(rt,rb,dir.length(),32,1,true);
 let m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{color:{value:new T.Color(color).multiplyScalar(strength)}},
 vertexShader:`varying vec3 n; varying vec3 pos; varying vec2 uv0; void main(){uv0=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);pos=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n; varying vec3 pos;varying vec2 uv0;uniform vec3 color;void main(){float a=abs(dot(normalize(n),normalize(pos)));gl_FragColor=vec4(color,a*a*(.24+.76*uv0.y)*smoothstep(0.,.1,uv0.y));}`});
 let mesh=new T.Mesh(g,m);p.add(mesh);mesh.position.copy(v(...a).lerp(v(...b),.5));mesh.quaternion.setFromUnitVectors(v(0,-1,0),dir.normalize());return mesh
}
const dummy=new T.Object3D();
export function bits(parent,count,material,seed,init,move){
 let m=new T.InstancedMesh(new T.BoxGeometry(),mat(material),count),r=rng(seed);
 m.frustumCulled=false;parent.add(m);
 let data=Array.from({length:count},(_,i)=>{let item=init(r,i);m.setColorAt(i,new T.Color(item.color??0xffffff));return item});
 function update(t){for(let i=0;i<count;i++){
  let b=data[i];dummy.rotation.set(0,0,0);dummy.scale.setScalar(b.size||.1);dummy.position.set(0,0,0);
  move(b,t,dummy,i);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
 }m.instanceMatrix.needsUpdate=true}
 return Object.assign(update,{mesh:m})
}
export function air(parent,count,w,h,d,size,hot=false){
 return bits(parent,count,glow(hot?0xff8a30:0xffefb4,hot?3.8:1.9),57,r=>({x:(r()-.5)*w,y:r()*h,z:(r()-.5)*d,size:(.25+r()**3)*size,a:r()*21,spd:(.25+r())*(hot?1.5:.28)}),(b,t,o)=>{
  o.position.set(b.x+Math.sin(b.a+t*.7)*.4,((b.y+t*b.spd)%h)-h*.18,b.z+.26*Math.cos(t+b.a));o.rotation.set(t,b.a,t*b.spd);o.scale.multiplyScalar(.62+.38*Math.cos(b.a+3*t));if(hot)o.scale.y*=1.8
 })
}
// Ballistic debris with reproducible directions and an optional resting plane
export function burst(p,m,n,seed,{size=.1,speed=2,g=10,up=1,axis=[0,0,0],width=0,life=.9,colors=[0xffffff],stretch=[1,1,1],floor=-100}={}){
 let update=bits(p,n,m,seed,r=>{let a=r()*6.283,l=.3+r()*.7;return {x:Math.cos(a)*l,z:Math.sin(a)*l,dx:(r()-.5)*width,dz:(r()-.5)*width,size:size*(.28+r()*.82),y:up*(.36+r()*.85),rot:r()*18-9,color:colors[Math.floor(colors.length*r())]}},(b,t,o)=>{
 let dt=t;let y=dt*(b.y*speed+axis[1]-dt*g*.5);
 o.position.set(b.dx+dt*(axis[0]+b.x*speed),Math.max(floor,y),b.dz+dt*(axis[2]+b.z*speed));
 let r=b.rot*(.4+dt);o.rotation.set(r,r*2,r*3);
 o.scale.multiplyScalar(1-s(life*.56,life,t));o.scale.x*=stretch[0];o.scale.y*=stretch[1];o.scale.z*=stretch[2]
 });
 return (time,x=0,y=0,z=0)=>{update.mesh.visible=time>=0&&time<life;if(update.mesh.visible){update.mesh.position.set(x,y,z);update(time)}}
}
export function shake(cam,t,a){
 a*=.74;cam.rotateZ(a*Math.cos(t*83));cam.rotateX(a*Math.sin(t*112.7)*.7);cam.rotateY(a*Math.sin(t*65.3)*.65)
}


// Broad contact falloff under boots, the cart, and other supported actors.
export function contact(scene,x,y,z,w,d,opacity=.51){
 const geo=new T.PlaneGeometry(w,d);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{opacity:{value:opacity}},
 vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;uniform float opacity;void main(){float a=pow(max(0.,1.-dot(p,p)),2.3);gl_FragColor=vec4(.023,.011,.029,a*opacity);}`});
 const mesh=new T.Mesh(geo,m);mesh.rotation.x=-Math.PI*.5;mesh.position.set(x,y+.005,z);scene.add(mesh);return mesh
}

