import os,sys,math,subprocess,random
import numpy as np, moderngl as gl
from PIL import Image,ImageDraw,ImageFilter
from math import sin,cos,pi
from functools import lru_cache
from imageio_ffmpeg import get_ffmpeg_exe
os.environ['LIBGL_ALWAYS_SOFTWARE']='1'
test=len(sys.argv)>1
W,H=(270,480) if test else (1080,1920)
ctx=gl.create_standalone_context(backend='egl',libegl='libEGL.so.1',libgl='libGL.so.1')
fb=ctx.simple_framebuffer((W,H));fb.use()
def v(*x):return np.array(x,float)
def unit(a):return a/np.linalg.norm(a)
def rot(a=0,b=0,c=0):
 return np.array([[cos(a),-sin(a),0],[sin(a),cos(a),0],[0,0,1]])@np.array([[cos(b),0,sin(b)],[0,1,0],[-sin(b),0,cos(b)]])@np.array([[1,0,0],[0,cos(c),-sin(c)],[0,sin(c),cos(c)]])
I=rot()
@lru_cache(None)
def color(c):return tuple(int(c[j:j+2],16)/255 for j in (0,2,4))
def camera(eye,aim,fov,roll=0):
 z=unit(v(*eye)-v(*aim));x=unit(np.cross([0,1,0],z));y=np.cross(z,x)
 basis=rot(roll)@np.array([x,y,z]);view=np.eye(4);view[:3,:3]=basis;view[:3,3]=-basis@eye
 f=1/math.tan(fov*pi/360)
 vp=np.array([[f*H/W,0,0,0],[0,f,0,0],[0,0,-1.00002,-.12],[0,0,-1,0]])@view
 prog['vp'].write(vp.T.astype('f4').tobytes())
prog=ctx.program(vertex_shader="""#version 330
in vec3 p,n,o,u,b,c,col; uniform mat4 vp;
out vec3 C,N,P,local;out float dist;
void main(){mat3 m=mat3(u,b,c);local=p;P=o+m*p;N=normalize(m*n);C=col;gl_Position=vp*vec4(P,1);dist=gl_Position.w;}
""",fragment_shader="""#version 330
in vec3 C,N,P,local;in float dist;out vec4 frag;uniform float night,haze,flash;
void main(){
float light=.67+.37*max(0.,dot(N,normalize(vec3(-.6,.83,.5))))+.12*N.y;
vec3 s=C*light+vec3(.025,.037,.06)*(1.-max(N.y,0.));
vec3 h=abs(local)*(vec3(1.)-abs(N));float edge=max(h.x,max(h.y,h.z));
s+=.073*smoothstep(.462,.50,edge)*max(N.z,0.);
s*=1.+.14*local.y;
s=mix(s,vec3(.78,.86,.97),min(.36,dist*haze));
s*=mix(vec3(1.06,1.045,1.01),vec3(.46,.58,.89),night);
s+=flash*.35;
s*=.98+.036*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.7)))*4213.7);
frag=vec4(s,1);}
""")
verts=[]
for k in range(3):
 for sign in (-1,1):
  normal=np.eye(3)[k]*sign
  for i,j in [(-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)]:
   verts.append([*((normal+i*np.eye(3)[(k+1)%3]+j*np.eye(3)[(k+2)%3])*.5),*normal])
buf=ctx.buffer(reserve=600000*60)
vao=ctx.vertex_array(prog,[(ctx.buffer(np.float32(verts)),'3f 3f','p','n'),(buf,'3f 3f 3f 3f 3f /i','o','u','b','c','col')])
bg=ctx.program(vertex_shader="""#version 330
out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}
""",fragment_shader="""#version 330
uniform sampler2D tex; uniform float t,night,storm,flash;in vec2 uv;out vec4 frag;
void main(){vec2 q=uv;q.x+=t*.004;float a=texture(tex,q*vec2(.45,.68)).r;
float b=texture(tex,uv*vec2(.81,1.36)-vec2(t*.006,0.)).r;
float h=uv.y+.1*(a-.5);
vec3 sky=mix(vec3(.93,.95,1),vec3(.085,.46,.91),smoothstep(.23,1.07,h));
sky=mix(sky,vec3(.94,.97,1.),smoothstep(.52,.75,a*.84+b*.16));
float r=length((uv-vec2(.29,.884))*vec2(.5625,1.));
sky=mix(sky,vec3(.016,.065,.24)+smoothstep(.55,.77,a)*.19+vec3(.83,.88,1.)*(1.-smoothstep(.034,.036,r)),night);
vec3 fog=mix(vec3(.07,.097,.17),vec3(.58,.615,.70),smoothstep(.18,.83,b*.6+a*.4));
sky=mix(sky,fog*(1.-night*.62),1.-smoothstep(storm-.045,storm+.035,h+.075*(b-.5)));
frag=vec4(sky+flash*.6,1.);}
""")
back=ctx.vertex_array(bg,[])
rng=np.random.default_rng(34)
noise=np.zeros((1024,1024))
for k in range(4,10):
 n=2**k
 noise+=np.asarray(Image.fromarray(rng.standard_normal((n,n)).astype('f4')).resize((1024,1024),Image.Resampling.BICUBIC))*(.62**(k-4))
tex=ctx.texture((1024,1024),1,np.clip(128+noise*34,0,255).astype('u1').tobytes());tex.use()
def box(p,d,col,R=I):
 items.append([*p,*(R*d).T.flatten(),*color(col)])
def rod(a,b,w,col):
 a,b=v(*a),v(*b);z=unit(b-a);x=unit(np.cross(z,[0,0,1] if abs(z[2])<.95 else [0,1,0]))
 box((a+b)/2,(w,w,np.linalg.norm(b-a)),col,np.stack([x,np.cross(z,x),z],axis=1))
def ring(x,y,z,r,w,col,num=32):
 for j in range(num):
  a=j*2*pi/num;box((x+r*cos(a),y+r*sin(a),z),(w,6.36*r/num,w),col,rot(a))
skin='ffdfb7';blue='237de5';red='e7262a';ink='281f26';gold='da993c';rope='efc78a'
def doll(pos,kind='blue',angle=0,yaw=0,arms=(-.39,.39),swing=0,face='smile',lite=False):
 R=rot(angle,yaw);origin=v(*pos)
 def B(p,d,c,r=I):box(origin+R@p,d,c,R@r)
 leo=kind=='leo';gr=kind=='gran';pa=kind=='pa'
 coat=red if kind=='red' else '1ba045' if leo else '164caa' if pa else blue
 pants='393641' if kind=='red' or leo else 'aa794e' if gr else 'ede7de'
 hair='bf4118' if leo else 'e5e0d8' if gr or pa else '302129'
 B([0,0,0],[2,2,1.05],coat)
 B([0,1.64,0],[1.39,1.33,1.32],skin)
 B([0,2.28,0],[1.54,.39,1.46],hair)
 for i,j in enumerate((-1,1)):
  A=rot(arms[i]);L=rot(.08*j*swing,0,swing*j*.43)
  shoulder=v(j*1.35,.77,0);hip=v(j*.51,-1,0)
  B(shoulder+A@[0,.52,0],[.88,1.6,1],coat,A)
  B(shoulder+A@[0,1.81,0],[.85,.94,.95],skin,A)
  B(hip+L@[0,-.99,0],[.97,1.97,1],pants,L)
  if lite:continue
  B(hip+L@[0,-1.82,.06],[1.01,.39,1.18],'f7f5ed',L)
  B(hip+L@[0,-1.55,0],[1,.17,1.04],red if leo or kind=='red' else blue,L)
  if leo:B([j*.64,0,.542],[.14,1.98,.07],'ffdd9a')
  if gr or pa:B([j*.64,0,.56],[.17,2,.08],'f5f2e9' if gr else 'ac682d')
  if gr:
   B([j*.34,1.7,.713],[.61,.45,.09],'a879cb');B([j*.34,1.71,.77],[.49,.34,.04],'d4b9ed')
  else:
   B([j*.27,1.66,.677],[.087,.207,.047],ink)
   B([j*.26,1.71,.704],[.034,.051,.018],'ffffff')
   if face=='sad':B([j*.29,1.89,.69],[.23,.04,.04],ink,rot(-j*.31))
  B([j*.68,1.99,.08],[.13,.52,1.32],hair)
  if leo:
   for k in range(3):B([j*(.17+k*.25),2.33,.56],[.42,.49,.58],['db4515','ab2b11','df541d'][k],rot(-.32,-.1,.03))
 if lite:return
 if not leo and not gr and not pa:
  for j in (-.44,0,.44):B([0,j,.55],[.1,.1,.04],'ffffef')
 if gr or pa or leo:
  B([0,1.46,.696],[.12,.09,.09],'efbb92')
 B([0,-.93,.03],[2.03,.19,1.1],'714325')
 B([0,-.92,.61],[.34,.23,.09],gold)
 for j in range(-4,5):
  f=j/4;B([.27*f,1.29+(.14 if face=='smile' else -.13)*(f*f-.5),.68],[.085,.062,.04],ink)
 if gr:
  B([0,2.63,-.21],[.8,.55,.73],hair)
  B([0,-.12,.61],[1.39,1.41,.08],'fffdf5')
  B([0,.78,.65],[.86,.28,.14],'202960')
 if pa:
  B([0,1.06,.43],[1.38,.56,.69],hair);B([0,1.35,.77],[1.04,.21,.24],'dbd9d2')
  B([0,1.27,.91],[.19,.075,.05],ink)
  B([0,2.36,0],[1.83,.52,1.64],'285aa6')
  B([0,2.15,.49],[1.94,.14,1.24],blue)
def smooth(a,b,t):
 s=max(0,min(1,(t-a)/(b-a)));return s*s*(3-2*s)
def track(t,K):
 for (a,p),(b,q) in zip(K,K[1:]):
  if t<b:return np.array(p)+(np.array(q)-p)*smooth(a,b,t)
 return K[-1][1]
def batch(data):
 if not len(data):return
 data=np.asarray(data,dtype='f4').reshape(-1,15)
 buf.write(data.tobytes());vao.render(instances=len(data))
def crowd(k,x,y,cols,rows,sy=1,omit=(),far=False):
 global items
 offsets=np.array([[x+i*5.2,y+j*5.95*sy,-.22*math.sin(i*1.1+j*7)] for i in range(-cols,cols+1) for j in range(rows) if (i,j) not in omit],dtype='f4')
 if not len(offsets):return
 old=items;items=[]
 if far and len(offsets)>3000:
  box([0,0,0],[3.55,2.6,1],red if k=='red' else blue)
  box([0,1.84,0],[1.55,1.22,1.32],skin)
  box([0,-2,0],[1.99,1.88,1],'3b3945' if k=='red' else 'f4eadd')
 else:doll([0,0,0],k,lite=True)
 a=np.tile(np.float32(items),(len(offsets),1,1));a[:,:,:3]+=offsets[:,None,:]
 a[:,:,12:]*=(.9+.16*np.sin(offsets[:,0]*1.1+offsets[:,1]*2.3)**2)[:,None,None]
 batch(a);items=old
def pulley(y,t):
 ring(0,y,0,45,5,'73412a',64);ring(0,y,2,41,1.4,'382937',64)
 for i in range(14):
  a=i*pi/7+t*.23;rod([0,y,0],[42*sin(a),y+42*cos(a),0],2.6,'812324' if i%2 else '213351')
 ring(0,y,3,4,3,'b38453');rod([0,y,5],[0,y+100,5],5,'704229')
def line(x,y,end):
 for j in [-1,1]:rod([x,y,0],[x+j*38,end,0],1.6,rope)
def wide(t):
 first=t<5
 if first:
  X,Y,D,A=track(t,[(0,[0,282,117,0]),(.65,[0,120,357,-.17]),(1.5,[-64,48,415,-.24]),(2.38,[0,95,375,0]),(3.6,[0,12,185,0]),(4.55,[27,3,70,.09]),(5.05,[49,0,40,0])])
 else:
  X,Y,D,A=track(t,[(25.45,[65,208,33,0]),(25.95,[43,183,200,-.21]),(26.9,[0,148,354,0]),(27.75,[0,135,375,0]),(28.5,[0,119,196,0]),(29.5,[0,68,113,.08]),(30,[0,71,74,0])])
 camera([X+D*(.2+.26*cos(2*t)),Y+D*(.29+.25*cos(3*t)),D],[X,Y,0],54,A)
 pulley(279,t)
 for s,k in [(-1,'red'),(1,'blue')]:
  y=(-40+s*32)*(1-smooth(0,2.42,t))-s*16*sin((t-2.4)*2.05) if first else -s*11*sin(t*2)
  x=s*50;top=y+35*5.95
  crowd(k,x,y,9,36,far=D>155)
  line(x,top+28,top);rod([x,top+28,0],[s*45,279,0],1.8,rope)
  if t>27.7:
   for m in range(24):
    u=((t-27.7)*.77-m*.067)
    if not 0<u<1:continue
    q=v(s*(44-49*u),178-169*u*u,8+m%5);r=rot(5*u,m,3*u)
    box(q,[6,2,3],['a55526','fec341','ed5e39'][m%3],r)
    for a in [-2,2]:box(q+r@[a,2,0],[1,3,2],'955127',r)
def low(t):
 night=12.61<=t<15.57
 if night:
  camera([2*sin(t*4),-2,18],[-2,-3,0],55,.07*sin(t*5))
  crowd('blue',0,0,2,3,omit=[(0,0),(0,1),(-1,0)])
  doll([0,5.95,0],'blue')
  if t<13.26:rod([-5.7,2.9,0],[-4.7,2.9,0],.15,rope)
  doll([0,0,0],'leo',arms=(-.36,.36),face='sad')
  u=smooth(13.15,14.02,t);a=smooth(14.22,14.92,t)
  doll([-5.2+5.2*u,-7*u+1.05*a,.15],'gran',angle=1.7*sin(u*pi)+.51*(1-a),arms=(-.35,.35),swing=sin(t*9))
  if 13.75<t<14.02 or 14.43<t<14.6:
   for i in range(14):rod([5-i*.64,5-i*.47+sin(i*3)*.51,1],[5-(i+1)*.64,5-(i+1)*.47+sin((i+1)*3)*.51,1],.055,'ffffff')
  return
 if t<12.61:
  X,Y,D,A=track(t,[(5,[0,2,42,0]),(5.78,[0,1.8,23,.14]),(6.8,[0,.5,12,0]),(7.55,[0,.85,6.4,-.03]),(8.33,[0,0,10.1,0]),(9.13,[0,.75,7,0]),(9.7,[0,-2.3,12,-.03]),(10.46,[0,-3.6,14,0]),(10.96,[-8,0,17,.15]),(11.48,[-15.6,-4,12,0]),(12.61,[-15.6,-5.43,6.8,0])])
 else:
  X,Y,D,A=track(t,[(15.56,[-15.6,-3,18,0]),(16,[0,-.5,34,0]),(16.72,[0,3,33,.05]),(17.58,[-14,-4,27,-.1]),(18.28,[-16,3,38,0]),(18.62,[-15,41,43,-.1])])
 camera([X+sin(t*3)*D*.26,Y+.07*D,D],[X,Y,0],49,A)
 crowd('blue',0,0,1,9,omit=[(0,0),(0,1),(-1,0),(1,0)])
 crowd('red',-15.6,0,1,10,omit=[(0,0)])
 for i in [-1,1]:doll([i*5.2,0,0],'blue',swing=sin(t*2+i))
 doll([0,5.95,0],'blue')
 a=smooth(6.87,7.18,t)-smooth(7.9,8.36,t)
 doll([0,0,0],'leo',yaw=.19*sin(3*t),arms=(-.36+a*3.23,.36),swing=.09*sin(t*6),face='sad' if t<7 or t>8.75 else 'smile')
 doll([-15.6,0,0],'red')
 a=smooth(11.59,11.95,t)-smooth(12.26,12.56,t)
 doll([-15.6,-5.95,0],'gran',arms=(-.36,.36-a*1.9),swing=sin(t*3)*.4)
 if t<6.8:
  for i in range(-2,3):
   w=t-5.05-abs(i)*.27
   if w<1.3:doll([i*5.1,-5.95-max(w,0)**2*11,1+w*6],'blue',angle=(i+.7)*w*2,swing=sin(t*6))
def high(t):
 if t<19.71:
  d=track(t,[(18.62,[24]),(19.2,[15]),(19.71,[61])])[0]
  camera([d*.3,4,d],[0,1,0],56,.06)
  crowd('red',0,0,7,22,-1)
  rod([0,2,0],[0,25,0],1.06,rope)
  ring(0,4,0,1,1.1,rope);ring(.53,4.7,.1,.9,1.1,'d9b57a')
  for j in (-1,1):rod([0,4,0],[j*19,0,0],.65,rope)
  return
 D,Y=track(t,[(19.71,[28,3]),(20.52,[10,0]),(21,[16,-4]),(21.64,[90,-31]),(22.08,[88,-30]),(22.75,[11,-.5]),(23.67,[6.25,.5]),(24.24,[8.5,0]),(24.87,[12,-1]),(25.45,[32,3])])
 camera([D*.58*sin(t*3),Y+D*(.2+.4*sin(2.5*t)),D],[0,Y,0],55,.065*sin(t*4))
 crowd('blue',0,-6,9,29,-1,omit=[(0,0),(-1,0),(1,0)],far=D>72)
 for i in range(-1,2):doll([i*5.2,-6,0],'blue')
 for j in (-1,1):
  rod([j*1.2,-1,0],[j*47,-4,0],.43,rope)
  for k in range(1,6):rod([j*1.2,-1,0],[j*k*5.2,-4,0],.31,rope)
  for m in range(6):ring(j*(2.32+m*.37),3.4+m*.87,0,.39,.19,'757a83',10)
 rod([-2.72,2.89,0],[2.72,2.89,0],.41,'805231')
 ring(0,13,0,5,4,'46404a');rod([0,13,0],[0,66,0],2.1,rope)
 a=smooth(24.87,25.34,t)
 doll([0,0,0],'pa',yaw=.25*sin(t*3),arms=(.34+1.84*a,-.34),swing=sin(t*3)*.4)
items=[]
def render(t):
 items.clear();fb.clear();ctx.disable(gl.DEPTH_TEST)
 night=float(12.61<=t<15.57);flash=max(0,1-abs(t-13.89)*14,1-abs(t-14.5)*14,1-abs(t-18.13)*11)
 storm=track(t,[(0,[.32]),(2,[.1]),(5.6,[.55]),(7,[.3]),(12,[.36]),(14,[.24]),(16,[.21]),(16.75,[.61]),(17.46,[.22]),(18.18,[.7]),(18.62,[0]),(25.5,[0]),(26,[.1])])[0]
 for pr in [prog,bg]:pr['night'].value=night;pr['flash'].value=flash
 prog['haze'].value=.00083
 bg['t'].value=t;bg['storm'].value=storm
 back.render(vertices=3);ctx.enable(gl.DEPTH_TEST)
 if t<5 or t>=25.45:wide(t)
 elif t<18.62:low(t)
 else:high(t)
 batch(items)
 return fb.read(components=3,alignment=1)
if test:
 sheet=Image.new('RGB',(W*6,H*3))
 for i,t in enumerate([.23,1.3,2.7,4.2,5.9,7.47,8.86,10.5,12.22,13.81,15.02,16.66,19.24,20.45,21.9,23.58,25,29.4]):
  sheet.paste(Image.frombytes('RGB',(W,H),render(t)).transpose(Image.Transpose.FLIP_TOP_BOTTOM),(i%6*W,i//6*H))
 sheet.save('preview.jpg',quality=92)
else:
 p=subprocess.Popen([get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-vf','vflip,format=yuv420p','-c:v','libx264','-crf','17','-preset','veryfast','master.mp4'],stdin=subprocess.PIPE)
 for i in range(900):
  p.stdin.write(render(i/30))
  if i%90==0:print(i,flush=True)
 p.stdin.close();sys.exit(p.wait())
