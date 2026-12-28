"""Signal bridge. Run from this directory. Right handed, y up, hero faces +Z."""
import numpy as np,moderngl as gl,cv2,sys,subprocess,wave,random
from math import *
from PIL import Image,ImageFont,ImageDraw
cv2.setNumThreads(1)
W,H=1280,720
fps=24
duration=17
starts=[.04,2.46,4,6.04,8.1,10.32,12.02,14.52]
hits=[3.05,4.92,6.205,6.575,6.945,7.315,7.685,8.055,9.75,10.75,12.25,12.94,14.98,15.18,15.38,15.58]
def sound():
 rate=22050
 v=np.zeros(rate*duration);fx=v.copy()
 rng=np.random.default_rng(2)
 for i,s in enumerate(starts):
  with wave.open('v%d.wav'%i) as a:
   assert a.getframerate()==rate
   y=np.frombuffer(a.readframes(a.getnframes()),'<i2')/32768.
   j=round(s*rate);v[j:j+len(y)]=y*.78/max(abs(y))
 t=np.arange(len(v))/rate
 fx+=np.convolve(rng.normal(size=len(v)),np.ones(45)/45,'same')*.035
 # Muted mechanical relay every 12 frames under narration
 for j in range(1,duration*2):
  start=round(j*.5*rate);u=t[:int(rate*.18)]
  fx[start:start+len(u)]+=.064*np.sin(tau*(84-128*u)*u)*np.exp(-25*u)
 for s in hits:
  j=round(s*rate);u=t[:rate]
  p=98 if s<9 else 740 if s<14 else 235
  z=(np.sin(tau*p*u*(1-.32*u))*.22+rng.normal(size=rate)*.092)*np.exp(-u*(24 if 6<s<9 else 9))
  fx[j:j+rate]+=z
 y=v+fx
 print('peak',max(abs(y)), 'voice to ambience+fx dB',20*log10(np.linalg.norm(v)/np.linalg.norm(fx)))
 with wave.open('mix.wav','wb') as a:
  a.setparams((1,2,rate,0,'NONE','NONE'));a.writeframes((np.clip(y,-.97,.97)*32767).astype('<i2').tobytes())
ctx=gl.create_context(standalone=True,backend='egl')
fb=ctx.simple_framebuffer((W,H));fb.use();ctx.enable(gl.DEPTH_TEST)
prog=ctx.program(vertex_shader="""#version 330
in vec3 pt,norm,pos,sz,tint,rot;
uniform mat4 vp;
out vec3 co,n,base,world;
void main(){
vec3 s=sin(rot),c=cos(rot);
mat3 m=mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y)*mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1)*mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);
co=pt*sz;world=pos+m*co;n=m*norm;base=tint;
gl_Position=vp*vec4(world,1);
}""",fragment_shader="""#version 330
in vec3 co,n,base,world;
uniform vec3 eye,source,foot;
uniform float power;
out vec4 color;
void main(){
float d=length(world-eye);
vec3 g=floor((co+11.)*17.);
float tex=fract(sin(dot(g,vec3(43.17,31.42,7.13)))*2345.);
vec3 L=source-world;
float a=length(L);
vec3 light=vec3(.56,.67,.9)+vec3(.32,.26,.20)*max(0.,dot(n,normalize(vec3(-1,2,1))))+vec3(1.,.53,.16)*power*(.45+.55*max(0.,dot(n,normalize(L))))/(.35+a*a);
if(abs(world.y)<.009 && n.y>.9){
 vec2 q=(world.xz-foot.xz)*vec2(1.2,2.3);
 float shadow=.53*exp(-dot(q,q)*3.);
 q=(world.xz-vec2(.74,1.02))*vec2(1.3,1.8);
 shadow+=.61*exp(-dot(q,q)*4.);
 light*=1.-shadow;
}
vec3 col=base*light*(.89+.21*tex);
col+=vec3(.12,.28,.4)*pow(max(0.,1.-abs(dot(n,normalize(eye-world)))),4.);
if(base.r>1.||base.b>1.)col=base;
color=vec4(mix(col,vec3(.20,.35,.54),smoothstep(4.,32.,d)*.91),1.);
}""")
verts=[]
for i in range(3):
 for sign in [-1,1]:
  for j,k in [(-1,-1),(1,-1),(1,1),(1,1),(-1,1),(-1,-1)]:
   verts.append([*np.roll([sign*.5,j*.5,k*.5],i),*np.roll([sign,0,0],i)])
buf=ctx.buffer(reserve=480000)
vao=ctx.vertex_array(prog,[(ctx.buffer(np.array(verts,'f4')),'3f 3f','pt','norm'),(buf,'3f 3f 3f 3f /i','pos','sz','tint','rot')])
def box(x,y,z,w,h,l,c,r=0,b=0,q=0):
 if type(c)==int:c=((c>>16)/255,(c>>8&255)/255,(c&255)/255)
 B.append((x,y,z,w,h,l,*c,r,b,q))
def ease(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
gold=(1.4,.88,.32);blue=(.22,1.,1.4);ink=0x211926;wood=0x76433b
B=[];R=random.Random(88)
for side in [-1,1]:
 for j in range(18):
  x=side*R.uniform(4.7,12);z=j*1.7-21;h=R.uniform(-1,8)
  box(x,h-9,z,2.85,18,1.59,R.choice([0x573351,0x294567,0x753d45]))
  for a in range(3):
   box(x,h+a*.31,z,3.3-a*.72,.31,1.8,0x213152)
  for a in range(10):
   y=h-a*1.38-.7
   box(x,y-.52,z,3.02,.12,1.69,ink)
   for u in [-.37,.37]:
    box(x-side*1.44,y,z+u,.09,.53,.34,R.choice([gold,0xf48a46,0x374066]))
    box(x+u,y,z+.81,.31,.54,.06,R.choice([gold,0x35485e]))
for j in range(170):
 box(R.uniform(-25,25),R.uniform(-6,17),-22,.09,.09,.09,blue)
# Roof vents, fabric canopies and illuminated tram cables
for side in (-1,1):
 for j in range(10):
  z=-17+2.85*j
  x=side*(4.2+.27*sin(j))
  for y in [-2.8,1.5,5.8]:
   if R.random()<.34: continue
   for k in range(7):
    box(x,y,z+.23*k,1.31,.12,.22,0xbe3944 if k%2 else 0xffbd71,0,0,side*.28)
    box(x-side*.62,y-.24,z+.23*k,.09,.19,.22,0xa92a38 if k%2 else 0xf5a758)
   box(x,y-.86,z+.65,1.32,.15,1.83,0x402d45)
   for k in range(6):box(x-side*.59,y-.61,z+.27*k,.05,.46,.045,0x211b32)
   box(x-side*.59,y-.4,z+.68,.06,.06,1.67,0xcc8737)
for Z in [-6.5,-10,-14]:
 for k in range(41):
  X=(k-20)*.24; Y=2.72+.085*X**2
  box(X,Y,Z,.26,.038,.038,ink,0,0,.17*X)
  if k%3==0:box(X,Y-.1,Z,.13,.17,.13,[gold,blue,(1.3,.39,.31)][k%9//3])
static=B
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',48)
def unit(a):return a/np.linalg.norm(a)
def frame(t):
 global B
 B=static.copy()
 run=max(0,min(1,(t-6.02)/2.22));z=-4+4.65*run;x=-.42
 phase=run*6
 step=(2/pi)*asin(sin(pi*phase))
 leap=ease((t-15.92)/.38)*(1-ease((t-16.30)/.36))
 y=.053*step**2+.014*sin(5*t)+.32*leap
 lit=t<3.05 or t>=15
 glow=ease((t-12.48)/.90)
 for j in range(-10,11):
  drop=ease((t-4.8-.10*abs(j-4))/.63)*(1-ease((t-14.59-.10*abs(j-1))/.58)) if j>=2 else 0
  Y=-drop*10
  for a in range(5):
   box((a-2)*.67,Y-.15,j,.66,.30,.98,[0x995845,0xbd7652,0xa76646][(a+j)%3],drop)
   for u in [-.39,.39]:box((a-2)*.67,Y+.002,j+u,.065,.01,.06,ink)
  for a in [-1,1]:
   box(a*1.68,Y-.22,j,.13,.48,.98,ink)
   box(a*1.68,Y+.03,j,.08,.05,.93,blue if lit else 0x244867)
   if j%3==0:
    X=a*1.55
    box(X,Y+.61,j,.15,1.32,.16,wood)
    for h in [1.28,1.87]:box(X,Y+h,j,.51,.12,.51,ink)
    box(X,Y+1.57,j,.37,.49,.37,gold if (lit or (3.05<=t<4.9 and (j!=-3 or a<0))) else 0x38425c)
    for u in [-.18,.18]:box(X+u,Y+1.58,j+.19,.04,.53,.04,wood)
 # courier
 
 for a in [-1,1]:
  # Stance foot travels back at world speed. Swing foot clears the deck.
  stride=a*step*.382
  lift=.135*max(0,-a*cos(phase*pi)) if 0<run<1 else 0
  r=asin(stride/.68)
  box(x+a*.148,y+.36+lift/2,z-stride/2,.272,.645/cos(r)-lift,.31,0x233459,r)
  box(x+a*.148,y+.099+lift,z-stride+.027,.29,.19,.37,ink,-lift*2)
  r=r*1.6+leap*2.32+(1.15*ease((t-8)/.45)*(1-ease((t-9.25)/.61)) if a==1 else 0)
  for off,h,c in [(.23,.46,0x079692),(.49,.1,0xf9ac36),(.63,.18,0xe29161)]:
   box(x+a*.435,y+1.32-off*cos(r),z-off*sin(-r),.255,h,.28,c,-r)
 for k in range(3):
  box(x,y+1+.075*k,z+.19,.048,.045,.028,0xffce70)
 for side in (-1,1):
  box(x+.21*side,y+1.04,z+.2,.072,.39,.043,wood)
  box(x+.21*side,y+.97,z+.23,.082,.075,.026,0xffae32)
 box(x,y+1,z,.59,.68,.37,0x088a8f)
 box(x,y+.79,z,.61,.105,.41,wood)
 box(x,y+.79,z+.22,.14,.123,.05,0xffb936)
 box(x,y+1.28,z,.7,.16,.52,0xff4629)
 for j in range(6):box(x-.16,y+1.26+.09*sin(7*t-j*.8),z-.31-j*.14,.24,.085,.18,0xf53226)
 worry=ease((t-3)/.31)*(1-ease((t-14.8)/.46))
 tilt=.19*ease((t-8.4)/.65)*(1-ease((t-14.5)/.65))
 Y=y+1.69+.018*sin(4*t)
 def face(u,v,d,w,h,l,c,q=0):
  box(x+u,Y+v*cos(tilt)-d*sin(tilt),z+d*cos(tilt)+v*sin(tilt),w,h,l,c,tilt,0,q)
 face(0,0,0,.76,.73,.71,0xf4ad76)
 face(0,.28,0,.81,.24,.79,0x41202b)
 for j in range(6):face(-.326+.13*j,.16,.37,.13,[.27,.17,.11,.06,.12,.24][j],.06,0x492333)
 face(0,.386,0,.86,.19,.85,0xda4922);face(0,.53,0,.71,.13,.7,0xfa7531)
 face(-.24,.4,.45,.18,.16,.06,0xffcc51)
 blink=min(1,min(abs(t-a) for a in [1.1,3.44,8.88,11.6,15.93])*15)
 for a in [-1,1]:
  face(.4*a,0,0,.11,.34,.27,0xe88b31)
  face(.18*a,-.038,.362,.215,.16*blink+.008,.03,0xfff8de)
  look=ease((t-7.83)/.4)*(1-ease((t-14)/.6))
  u=.17*a+.038*sin(t*2)*(1-look)+.051*look
  face(u,-.039-.017*look,.384,.113,.164*blink+.009,.02,ink)
  if blink>.5:face(u-.023,-.005-.017*look,.4,.04,.043,.012,0xffffff)
  face(.18*a,.073+.049*worry,.411,.235,.049,.038,ink,-a*(worry*.36-.12))
  face(.257*a,-.153,.363,.108,.042,.023,0xe27658)
 for j in range(3):
   face(a*(.214+.048*j),-.135-.036*(j%2),.382,.019,.019,.013,0xa54a32)
 face(0,-.227,.365,.16,.036+.079*worry+.032*leap,.025,ink)
 if worry<.3:face(.095,-.204,.372,.06,.039,.023,ink)
 # clockwork helper
 X=.74;Z=1.02;h=.46+.045*sin(t*5)+.37*glow
 
 box(X,h,Z,.52,.43,.45,0xb56023)
 box(X,h+.34,Z,.71,.44,.54,0xf59939)
 box(X,h+.34,Z+.276,.6,.29,.044,ink)
 for a in [-1,1]:
  box(X+a*.152,h+.35,Z+.31,.084,.12+.035*sin(7*t),.02,blue)
  box(X+a*.35,h+.06+.18*glow,Z,.12,.26,.15,0xffb346,0,0,a*(.23+glow))
  box(X+a*.15,h-.26,Z,.14,.14,.25,ink)
 box(X,h+.65,Z,.053,.22,.053,ink);box(X,h+.79,Z,.115,.115,.115,gold)
 for a in [-1,1]:box(X+a*.05,h+.014,Z+.247,.1,.13,.042,blue if glow>.47 else 0x591e2c)
 box(X,h-.066,Z+.25,.1,.08,.05,blue if glow>.47 else 0x591e2c)
 box(1.26,.16,.42,.47,.32,.53,ink);box(1.26,.55,.42,.09,.57,.1,0xaaaacc,.41);box(1.26,.84,.55,.28,.13,.13,0xe13326)
 # Wind vanes on the helper
 for a in [-1,1]:
  for j in range(3):
   box(X+a*(.39+.095*j),h+.25+(.04+.045*j)*sin(15*t)*glow,Z-.085,.092,.08+.067*j,.05,0xe09739 if j<2 else blue,0,0,a*.31*sin(t*15))
 for j in range(185):
  box((j*7.13)%8-4,((j*3.67-t*3)%6)-1,j*2.13%14-9,.012,.094,.012,0x709bc3,0,0,-.18)
 for j in range(54):
  u=(t-12.91-j*.031)
  if 0<u<1.4:box(X+u*cos(j*2.4),h+u*(2.8+j%4*.32)-2*u*u,Z+u*sin(j*2.4),.052,.052,.052,gold,u,j)
 shots=[(0,(.42,1.46,-1.7),(-.37,1.52,-4)),(1.48,(-2.65,3,1.8),(0,1,-4)),(2.48,(.61,1.36,-1.67),(1.55,1.58,-3)),(3.38,(.01,1.74,-2.45),(x,1.68,z)),(4,(3.27,4.35,7.3),(0,.1,2)),(5.52,(.48,1.12,-1.53),(x,1.53,z)),(6,(-1.23,.94,z+3.45),(x,1.08,z)),(8.1,(.91,1.8,2.62),(x,1.56,z)),(9.46,(-.22,1.53,2.92),(.91,.72,1)),(10.5,(1.31,.76,2.46),(X,.69,Z)),(12,(.55,.39,2.02),(X,h+.07,Z)),(13.5,(.34,.97,3.79),(.08,1.2,.9)),(14.51,(-3.38,3.8,7.61),(0,.16,3.6)),(15.94,(.38,1.31,4.88),(.05,1.31,.8))]
 s,e,p=next(a for a in reversed(shots) if t>=a[0])
 u=t-s;P=np.array(p);E=P+(np.array(e)-P)*(.99-.115*ease(u/1.5))+[.08*sin(u*2),.018*sin(5*t),0]
 f=unit(P-E);right=unit(np.cross(f,[0,1,0]));up=np.cross(right,f)
 V=np.eye(4);V[:3,:3]=[right,up,-f];V[:3,3]=-V[:3,:3]@E
 vp=np.array([[1.22,0,0,0],[0,2.17,0,0],[0,0,-1.003,-.16],[0,0,-1,0]])@V
 prog['vp'].write(vp.T.astype('f4').tobytes());prog['eye'].value=tuple(E)
 prog['foot'].value=(x,0,z)
 prog['source'].value=(X,h,1.94) if t>9 else (x+.8,2,z+1.23)
 prog['power'].value=.042+glow*.13 if t>9 else .98 if lit else .49
 fb.clear(.095,.154,.32);buf.write(np.array(B,'f4').tobytes());vao.render(instances=len(B))
 im=np.frombuffer(fb.read(components=3),np.uint8).reshape(H,W,3)[::-1].copy()
 small=cv2.resize(im,(320,180));b=cv2.GaussianBlur(cv2.subtract(small,(180,155,135,0)),(21,21),5)
 im=cv2.addWeighted(im,1,cv2.resize(b,(W,H)),1.18,0)
 label=next((w for a,b,w in captions if a<=t<b),'')
 im=Image.fromarray(im)
 if label:ImageDraw.Draw(im).text((640,640),label,font=font,anchor='mm',stroke_width=5,stroke_fill='#100f21',fill='#ffd25a')
 return im
captions=[(0,.5,'Здесь'),(.5,.92,'гасить'),(.92,1.29,'фонари'),(1.29,2.1,'ЗАПРЕЩЕНО'),(2.46,3.05,'Погас'),(3.05,3.68,'ОДИН'),(4.24,4.6,'И мост'),(4.6,4.94,'начал'),(4.94,5.8,'ИСЧЕЗАТЬ'),(6.04,6.99,'Я бросился'),(6.99,7.85,'к рычагу'),(8.1,8.92,'Но кто-то'),(8.92,9.32,'уже был'),(9.32,10,'ТАМ'),(10.32,11.1,'Крошечный'),(11.1,11.73,'робот'),(12.02,12.64,'зажёг'),(12.64,12.92,'своё'),(12.92,13.58,'СЕРДЦЕ'),(14.66,15.06,'И мост'),(15.06,15.84,'ВЕРНУЛСЯ')]
if __name__=='__main__':
 sound()
 if len(sys.argv)>1:
  for s in sys.argv[1:]:frame(float(s)).save('check'+s+'.jpg',quality=94)
 else:
  proc=subprocess.Popen('ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 24 -i - -i mix.wav -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p -c:a aac -movflags +faststart signal.mp4'.split(),stdin=subprocess.PIPE)
  for n in range(fps*duration):proc.stdin.write(frame(n/fps).tobytes())
  proc.stdin.close();assert proc.wait()==0
