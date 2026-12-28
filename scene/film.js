import * as T from 'three';
import {pipeline} from './lens.js';
import {lights} from './stage.js';
const params=new URLSearchParams(location.search),W=+params.get('w'),H=W*9/16,limit=+params.get('samples');
const renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setSize(W,H);document.body.appendChild(renderer.domElement);
const gl=renderer.getContext();console.log(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const lens=pipeline(renderer,W,H),cam=new T.PerspectiveCamera(42,16/9,.036,510);
const story=await fetch('./story.json').then(r=>r.json());
const bridge=story.scene==='bridge'||story.scene==='friends';
const captions=story.captions||[];
const overlay=document.createElement('canvas');overlay.width=W;overlay.height=H;
const ctx=overlay.getContext('2d');
const setups=story.scene==="friends"?[[0,"friends","friends","day"]]:story.scene==='portrait'?[[0,'portrait','portrait','day']]:bridge?[[0,'bridge','bridge','cave']]:[
 [0,'surface','opening','day'],[3.375,'dig','dig','mine'],[7,'deep','fall','cave'],[9.375,'deep','hill','cave'],[15.75,'deep','rise','cave'],
 [17.125,'chase','chase','cave'],[22.25,'surface','blast','day'],[22.75,'surface','flight','sun'],[25.25,'surface','ending','day'],[28.8,'title','title','title']
];
const breaks=bridge?story.beats.map(b=>Math.round(b.t[0]*24)):[0,14,38,64,71,81,126,142,153,160,168,182,219,225,274,291,312,329,378,394,411,426,456,464,482,504,516,528,534,546,606,625,643,675,691];
const accents=bridge?story.sounds.flatMap(e=>[e.t].flat().map(t=>Math.round(t*24))):[72,82,92,100,108,115,121,126,131,135,138,145,228,240,349,365,414,421,446,473,499,506,514,610,621,648,653,659,667];
let active;
export async function frame(n){
 let [_,file,id,kind]=setups.findLast(a=>Math.round(a[0]*24)<=n);
 if(active?.id!==id){
  if(active){active.rig.key.shadow.dispose();active.scene.clear();renderer.renderLists.dispose()}
  let scene=new T.Scene(),rig=lights(scene,kind),module=await import('./'+file+'.js'),update=module[id](scene,rig);
  active={id,scene,rig,update};
 }
 let {scene,update,rig}=active;
 const hard=breaks.includes(n),hit=accents.includes(n);
 const fast=(n>=65&&n<153)||(n>=168&&n<195)||(n>=215&&n<247)||(n>=308&&n<318)||(n>=375&&n<553)||(n>=604&&n<632);
 let count=Math.min(limit,n>=691?4:(fast?14:6));
 for(let i=0;i<count;i++){
  // Centred short shutter, staying on the correct side of each cut.
  let phase=(i+.5)/count;
  let shutter=(n>=538&&n<=545)?.115:fast?.224:.37;
  let t=(n+(count===1?0:hard||hit?phase*shutter*.56:(phase-.5)*shutter))/24;
  rig.start();cam.userData.aperture=.15;cam.near=.036;cam.far=510;update(t,cam,rig);
  if(rig.dome)rig.dome.position.copy(cam.position);
  if(count>1){
   // Deterministic subpixel strata within the film gate.
   cam.projectionMatrix.elements[8]+=(phase-.5)*1.48/W;
   cam.projectionMatrix.elements[9]+=(((i*5%count)+.5)/count-.5)*1.48/H;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  lens.sample(scene,cam,rig.opts,i,count)
 }
 
 lens.finish(rig.opts,n);
 if(gl.isContextLost())throw Error('GPU context lost');
 const line=captions.find(([a,b])=>a<=n/24 && n/24<b);
 {
  const t=n/24;
  ctx.drawImage(renderer.domElement,0,0);
  const fade=ctx.createLinearGradient(0,H*.72,0,H);fade.addColorStop(0,'#08142500');fade.addColorStop(1,'#09132b88');ctx.fillStyle=fade;ctx.fillRect(0,H*.72,W,H*.28);
  let note=t>=3.7&&t<4.95?'100  ×  1':t>=12.38&&t<13.58?'× 3':t>=13.69&&t<15.04?'100 м':t>=15.04&&t<18.75?Math.min(9.58,(t-15.04)*8.75).toFixed(2).replace('.',',')+' с':t>=18.88&&t<21.76?'01:00':t>=30.3&&t<31.68?'5 МИН':t>=35.2&&t<36.65?'Z z z':t>=46.73&&t<48.87?'10 × 1':'';
  if(t>=13.65&&t<18.87){
   note='';
   const u=t-13.65,v=Math.min(1,Math.max(0,(t-14.17)/1.93));
   ctx.save();ctx.scale(W/1920,H/1080);ctx.translate(960,476);
   let scale=.81+.19*Math.min(1,u*4)+.044*Math.sin(Math.PI*Math.min(1,Math.max(0,t-16.1)*3));
   ctx.scale(scale,scale);
   ctx.fillStyle='#08172bef';ctx.beginPath();ctx.roundRect(-636,-322,1272,644,28);ctx.fill();
   ctx.textAlign='center';ctx.font='bold 62px "DejaVu Sans"';ctx.fillStyle='#ffdb57';ctx.fillText('УСЭЙН БОЛТ  /  100 М',0,-195);
   ctx.lineWidth=24;ctx.strokeStyle='#335274';ctx.beginPath();ctx.arc(-377,40,143,0,2*Math.PI);ctx.stroke();
   ctx.strokeStyle='#6fffd4';ctx.beginPath();ctx.arc(-377,40,143,-Math.PI/2,2*Math.PI*v-Math.PI/2);ctx.stroke();
   ctx.translate(-377,40);ctx.rotate(v*6.02);ctx.fillStyle='#fff';ctx.fillRect(-8,-117,16,139);ctx.rotate(-v*6.02);ctx.translate(377,-40);
   ctx.font='bold 185px "DejaVu Sans"';ctx.fillStyle=v===1?'#ffdf51':'#ffffff';ctx.fillText((v*9.58).toFixed(2).replace('.',',')+' с',176,103);
   ctx.fillStyle='#ffdf51';ctx.fillRect(-555,245,1110*v,12);ctx.restore()
  }
  if(note){
   ctx.font='bold '+H*.051+'px "DejaVu Sans"';ctx.textAlign='center';ctx.fillStyle='#112035ef';ctx.beginPath();ctx.roundRect(.043*W,H*.063,W*.194,H*.099,H*.017);ctx.fill();
   ctx.fillStyle='#ffdc55';ctx.fillText(note,.14*W,.131*H,W*.173)
  }
  if(line){
  ctx.font='bold '+Math.round(H*.067)+'px "DejaVu Sans",sans-serif';ctx.textAlign='center';
  ctx.lineWidth=H*.012;ctx.strokeStyle='#141122';ctx.lineJoin='round';
  ctx.fillStyle=line[2].toUpperCase()===line[2]?'#ffdb57':'#fff';
  ctx.strokeText(line[2],W/2,H*.91,W*.86);ctx.fillText(line[2],W/2,H*.91,W*.86);
  }
  return overlay.toDataURL('image/jpeg',.965).split(',')[1]
 }
 return renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
}
