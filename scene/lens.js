import * as T from 'three';
import {clamp} from './lib.js';

const vertexShader=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const common=`
varying vec2 uv0;
uniform sampler2D pic,depth;
uniform vec2 pixel;
uniform float zNear,zFar,focus,aperture,aspect,ao;
float z(vec2 p){float d=texture2D(depth,p).x;return zFar*zNear/(zFar+(zNear-zFar)*d);}
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float luminosity(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
`;
// Lens blur and a short-range depth obscurance pass in linear space
const lens=common+`
uniform float weight;
void main(){
 float center=z(uv0);
 vec3 c=texture2D(pic,uv0).rgb;
 float seed=noise(gl_FragCoord.xy)*6.283;
 vec2 dir=vec2(cos(seed),sin(seed));
 mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
 vec2 stretch=vec2(1./aspect,1.);
 float blur=clamp(abs(1.-focus/center)*aperture*.01,0.,.022);
 float dark=0.;
 if(center<zFar*.82){
  float rad=min(.025,ao/center);
  for(int i=0;i<4;i++){
    float f=(float(i)+1.)*.25;
    vec2 d=(pixel*1.25+stretch*rad*f*f)*dir;
    float a=(center-z(uv0+d))/center,b=(center-z(uv0-d))/center;
    float scale=.0006+rad*.3*f*f;
    float q=clamp(a/scale,-1.,1.)*max(0.,1.-abs(a)/(.002+rad*3.));
    float r=clamp(b/scale,-1.,1.)*max(0.,1.-abs(b)/(.002+rad*3.));
    dark+=max(0.,q+r-.08);
    dir=turn*dir;
  }
 }
 if(blur>pixel.y*.55){
   float total=1.;
   for(int i=0;i<6;i++){
    vec2 coord=uv0+stretch*dir*sqrt((float(i)+.5)/6.)*blur;
    float d=z(coord);
    float w=clamp(1.+(d-center)/(.45*center),.004,1.);
    c+=texture2D(pic,coord).rgb*w;
    total+=w;dir=turn*dir;
   }
   c/=total;
 }
 if(any(isnan(c))||any(isinf(c)))c=vec3(.049,.021,.01);
c*=max(.43,1.-dark*.105*clamp(1.3-blur*130.,.04,1.)*clamp(24./center,.0,1.));

 if(center<19.){
  vec2 dp=vec2(.0012,.0021);
  float a=smoothstep(.028,.108,z(uv0+dp)/center-1.);
  float b=smoothstep(.027,.115,z(uv0-dp*.66)/center-1.);
  float l=luminosity(c);
  c*=mix(vec3(.78,.84,1.09),vec3(1.06,1.026,1.),smoothstep(.12,.19,l));
  c*=1.-.45*b;
  c+=vec3(1.,.62,.24)*a*(.19+.94*smoothstep(.018,.33,l))*(1.-smoothstep(7.,19.,center));
 }
 gl_FragColor=vec4(c*weight,weight);
}`;
const glow=common+`
uniform float threshold;
void main(){
 vec3 c=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  vec3 p=texture2D(pic,uv0+vec2(float(x),float(y))*pixel*.94).rgb;
  c+=p*(x==0?2.:1.)*(y==0?2.:1.);
 }
 c/=16.;
 c*=mix(1.,smoothstep(.42,1.8,max(max(c.r,c.g),c.b)),threshold);
 gl_FragColor=vec4(c,1.);
}`;
const finish=common+`
uniform sampler2D glow0,glow1,glow2,glow3,glow4,glow5;
uniform float exposure,bloom,flash,grain,ray;
uniform vec2 sun;
uniform vec3 flare;
vec3 film(vec3 x){
 // Warm highlights keep their hue until the shoulder
 x=max(vec3(.0),x-.004);
 return clamp((x*(2.25*x+.13))/(x*(2.22*x+.84)+.19),0.,1.);
}
void main(){
 vec2 uv=uv0;
 vec3 c=texture2D(pic,uv).rgb;
 vec3 haze=texture2D(glow0,uv).rgb*.08+texture2D(glow1,uv).rgb*.115+texture2D(glow2,uv).rgb*.16
   +texture2D(glow3,uv).rgb*.22+texture2D(glow4,uv).rgb*.26+texture2D(glow5,uv).rgb*.36;
 c+=haze*bloom;
 if(ray>0.){
   vec3 streak=vec3(0.);
   vec2 stepv=(sun-uv)*.023;
   vec2 p=uv+noise(gl_FragCoord.xy)*stepv;
   for(int i=0;i<36;i++){
      streak+=min(vec3(2.),texture2D(glow1,p).rgb)*(1.-float(i)*.02);p+=stepv;
   }
   c+=streak*ray*.033;
 }
 vec2 p=uv-.5;
 c*=exposure*(1.-dot(p,p)*.32);
 c+=flash*flare;
 c=film(c);
 float l=luminosity(c);
 c=mix(vec3(l),c,1.15);
 c+=vec3(.009,.012,.036)*(1.-l)*(1.-l)*smoothstep(0.,.04,l)+vec3(.018,.006,-.009)*l;
 c=pow(max(c,vec3(.0)),vec3(.455));
 c+=(noise(gl_FragCoord.xy+grain)-.5)*.003;
 gl_FragColor=vec4(c,1.);
}`;
export function pipeline(renderer,W,H){
 const rt=(w,h,options={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...options});
 const raw=rt(W,H,{samples:0,depthBuffer:true,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)});
 const accum=rt(W,H),mips=Array.from({length:6},(_,i)=>rt(Math.floor(W/(2**(i+1))),Math.floor(H/(2**(i+1)))));
 const camera=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;
 let u={};
 for(let k of 'zNear zFar focus aperture aspect ao weight threshold exposure bloom flash grain ray'.split(' '))u[k]={value:1};
 for(let k of 'pixel sun'.split(' '))u[k]={value:new T.Vector2()};
 u.flare={value:new T.Color()};u.pic={value:null};u.depth={value:raw.depthTexture};
 mips.forEach((m,i)=>u['glow'+i]={value:m.texture});
 function shader(fragmentShader,add=false){return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false,transparent:add,premultipliedAlpha:add,blending:add?T.AdditiveBlending:T.NoBlending})}
 let bl=shader(lens,true),dn=shader(glow),out=shader(finish);
 function pass(material,dest,src){
  u.pic.value=src.texture;u.pixel.value.set(1/src.width,1/src.height);
  renderer.setRenderTarget(dest);quad.material=material;renderer.render(quad,camera)
 }
 renderer.autoClear=false;
 return {
  sample(scene,cam,opts,i,count){
   renderer.setRenderTarget(raw);renderer.clear();renderer.render(scene,cam);
   if(!i){renderer.setRenderTarget(accum);renderer.setClearColor(0,0);renderer.clear()}
   u.zNear.value=cam.near;u.zFar.value=cam.far;u.focus.value=cam.userData.focusDistance;
   u.aperture.value=cam.userData.aperture;u.aspect.value=cam.aspect;u.weight.value=1/count;u.ao.value=opts.ao??.12;
   pass(bl,accum,raw);
  },
  finish(opts,n){
   for(let i=0;i<mips.length;i++){u.threshold.value=i===0?1:0;pass(dn,mips[i],i?mips[i-1]:accum)}
   for(let k of ['exposure','bloom','flash','ray'])u[k].value=opts[k]??0;
   u.sun.value.set(...(opts.sun||[.1,1.]));u.flare.value.set(opts.flare??0xffebce);u.grain.value=n*.013;
   pass(out,null,accum);
  }
 }
}

