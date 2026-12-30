import * as T from 'three';
import {pipeline} from './lens.js';
import {lights} from './stage.js';
const params=new URLSearchParams(location.search),W=+params.get('w'),H=W*9/16,limit=+params.get('samples');
const renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setSize(W,H);document.body.appendChild(renderer.domElement);
const gl=renderer.getContext();console.log(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const lens=pipeline(renderer,W,H),cam=new T.PerspectiveCamera(42,16/9,.036,510);
const setups=[[0,'water','shore','cave'],[30.08,'water','cave','cave'],[44.5,'water','pink','cave'],[58.5,'water','rain','cave']],breaks=[],accents=[];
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
 return renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
}
