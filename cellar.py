import bpy as b,os,sys,random
from math import *
from mathutils import Vector
random.seed(8)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.use_denoising=True
s.render.resolution_x=576
s.render.resolution_y=1024
s.render.resolution_percentage=100
s.render.fps=30
s.frame_start=0
s.frame_end=599
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sky')
s.world.color=(.12,.16,.23)
def mat(hexcode,metal=0,rough=.48,grain=0,glow=0):
 m=b.data.materials.new(hexcode);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new;p=n.get('Principled BSDF')
 c=[(int(hexcode[j:j+2],16)/255)**2.2 for j in (0,2,4)]+[1]
 p.inputs['Base Color'].default_value=c
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if glow:
  p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=glow
 if grain:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=grain
  scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(1,4,9) if grain<10 else (1,1,1)
  link(n.new('ShaderNodeTexCoord').outputs['Generated'],scale.inputs[0]);link(scale.outputs[0],tex.inputs[0])
  r=n.new('ShaderNodeValToRGB');a,z=r.color_ramp.elements;a.position=.28;z.position=.7
  a.color=[x*.36 for x in c[:3]]+[1];z.color=c
  link(tex.outputs[0],r.inputs[0]);link(r.outputs[0],p.inputs['Base Color'])
  bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.003;bump.inputs['Strength'].default_value=.38
  link(tex.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal'])
 return m
oak=mat('B56A39',grain=4);nut=mat('673522',grain=5);blue=mat('177375',grain=32);red=mat('CC4627',grain=48)
cream=mat('FFF1CE');brass=mat('FDAF52',.75,.26);iron=mat('23303A',.65,.32);skin=mat('FFBB87');hair=mat('A73B16',grain=7);eye=mat('221521');fur=mat('667286',grain=65);pink=mat('F88A83');green=mat('519347');glow=mat('FFBD62',glow=5);cake=mat('FFA332',grain=12);sky=mat('AADFFF',glow=1.4)
s.frame_end=899;s.cycles.samples=12
import bmesh
def mesh(kind):
 d=b.data.meshes.new(kind);a=bmesh.new()
 if kind=='cube':bmesh.ops.create_cube(a,size=1)
 if kind=='ball':bmesh.ops.create_uvsphere(a,u_segments=16,v_segments=12,radius=1)
 if kind=='rod':bmesh.ops.create_cone(a,cap_ends=True,segments=24,radius1=1,radius2=1,depth=1)
 a.to_mesh(d);a.free();d.materials.append(cream)
 for p in d.polygons:p.use_smooth=kind=='ball' or kind=='rod' and len(p.vertices)==4
 return d
meshes={k:mesh(k) for k in ['cube','ball','rod']}
parent=None
def make(k,pos,scale,m):
 o=b.data.objects.new(k,meshes.get(k));s.collection.objects.link(o);o.location=pos;o.scale=scale;o.parent=parent
 if m:o.material_slots[0].link='OBJECT';o.material_slots[0].material=m
 return o
def group(name,x=0,y=0,z=0):return make(name,(x,y,z),(1,1,1),None)
def box(x,y,z,w,d,h,m,r=.0):
 o=make('cube',(x,y,z),(w,d,h),m)
 if r:q=o.modifiers.new('Rim','BEVEL');q.width=r;q.segments=3
 return o
def ball(x,y,z,w,d,h,m):return make('ball',(x,y,z),(w,d,h),m)
def rod(a,c,r,m):
 v=Vector(c)-Vector(a);o=make('rod',(Vector(a)+Vector(c))/2,(r,r,v.length),m);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def key(o,t,attr,v):
 setattr(o,attr,v);o.keyframe_insert(attr,frame=t)
def move(o,*keys):
 for f,x,y,z in keys:key(o,f,'location',(x,y,z))
 return o
def live(o,f=0,e=900):
 for t,h in [(f-1,True),(f,False),(e-1,False),(e,True)]:key(o,t,'hide_render',h)
 return o
def interval(root,a,z):
 for o in s.objects:
  if o.parent==root:live(o,a,z)
R=random.uniform;pick=random.choice
soil=mat('612C16',grain=47);grass=mat('99C53B',grain=17);pine=mat('476C1B',grain=28);white=mat('FFF9DC');roof=mat('BC3520',grain=8);glass=mat('5683A0',.32,.21);rock=mat('BAABA0',grain=22);yellow=mat('FFB320',grain=30);water=mat('118AAF',.35,.17,18);neon=mat('62FF59',glow=.65);navy=mat('2C2431',grain=28);rose=mat('F5477C');bark=mat('502714',grain=7)
# garden and carved log facade
box(0,6.05,-3.3,40,9,6.4,soil);box(0,6.05,-.05,40,9,.1,grass)
box(0,-.2,-9.85,40,3.5,12,soil)
for side in [-1,1]:
 box(side*8.85,-.2,-1.97,12,3.5,3.76,soil);box(side*8.85,-.2,-.05,12,3.5,.1,grass)
for i in range(2500):
 x=R(-7,7);z=R(-8.8,-.13)
 if abs(x)<2.85 and z>-3.9:continue
 r=R(.012,.095);ball(x,-1.95,z,r,r*.4,r*.65,pick([nut,bark,oak,soil]))
for i in range(22):rod((-4,4.5,.08+i*.154),(4,4.5,.08+i*.154),.091,blue)
for side in [-1,1]:
 for i in range(22):rod((side*3.88,4.34,.08+i*.154),(side*3.88,8,.08+i*.154),.095,blue)
for j in range(37):
 x=-4.14+.23*j;box(x,5.19,4,.228,3.37,.11,roof).rotation_euler.x=.48
 rod((x,3.7,3.29),(x,6.67,4.83),.018,nut)
box(0,3.68,3.21,8.6,.16,.14,nut)
box(-2,5.24,4.66,.55,.53,1.42,oak);box(-2,5.24,5.38,.67,.66,.14,iron)
for x in [-2.54,0,2.54]:
 box(x,4.32,1.68,1.39,.16,2.14,white)
 box(x,4.21,1.68,1.17,.1,1.92,glass)
 for a in [-.61,0,.61]:box(x+a,4.12,1.68,.055,.11,1.97,cream)
 for z in [.65,2.28,2.69,2.83]:box(x,4.1,z,1.54,.21,.079,white)
 for k in [-1,1]:
  for j in range(12):
   u=x+k*(.39+.072*cos(j*.5));ball(u,4.148,.77+.128*j,.149,.03,.13,cream)
  for j in range(25):ball(x+k*.706,4.15,.67+.084*j,.055,.05,.056,white)
  rod((x+k*.33,4,.66),(x+k*.33,4,.88),.108,oak)
  for j in range(9):ball(x+k*.33+R(-.12,.12),4,R(.87,1.08),.05,.06,.052,pick([red,green]))
 for j in range(21):
  u=(j-10)*.072;ball(x+u,4.11,2.87+.185*cos(2.2*u),.053,.074,.054,white)
  ball(x+u,4.12,.59-.09*cos(16*u),.044,.056,.046,white)
for j in range(490):
 x=R(-5,5);y=R(2.79,3.8);z=R(.11,.48)
 ball(x,y,z*.5,.165,.14,z*.68,pick([green,pine,grass]))
 ball(x,y,z+.07,.069,.065,.057,pick([rose,red,yellow,cream]))
for x in [-4,-3.6,3.46,3.89,4.3,4.62]:
 h=R(1.25,2.47);rod((x,3,0),(x,3,h),.023,pine)
 for j in range(15):
  a=j*.419;ball(x+.16*sin(a),2.97,h+.16*cos(a),.06,.04,.075,yellow)
 ball(x,2.93,h,.138,.068,.14,bark)
for x in [-6,6,8,-8,11]:
 rod((x,5,0),(x,5,4),.185,nut)
 for j in range(50):ball(x+R(-1.45,1.45),R(4.3,6),R(3.3,5.5),.61,.5,.64,pick([green,grass,pine]))
for j in range(95):box(j*.23-11,7,.62,.207,.12,1.36,oak)
# excavate
for j in range(12):
 x=-2.6125+j*.475;f=-3+abs(j-6)*4
 for z,h,m in [(-1.975,3.75,soil),(-.05,.1,grass)]:
  o=box(x,-.2,z,.475,3.5,h,m);move(o,(f,x,-.2,z),(f+16,x,-.2,z-4));live(o,0,f+17)
for i in range(300):
 t=pick([random.randint(5,50),random.randint(371,427)]);x=R(-2.6,2.6);z=R(-1,0) if t<60 else R(-3,0);y=R(-1.7,1.4);r=R(.008,.061)
 o=ball(x,y,z,r,r,r,pick([soil,nut,oak]));move(o,(t,x,y,z),(t+6,x+.16,y-.13,z+.27),(t+21,x+.51,y-.3,z-3.7));live(o,t,t+22)
# first timber shelter
parent=group('Shelter')
for j in range(14):box(0,1.5,-3.7+j*.266,5.7,.09,.26,pick([nut,oak,bark]))
for x in [-2.7,2.7]:
 for y in [-1.71,1.3]:box(x,y,-2,.17,.17,3.71,nut)
 box(x,-.2,-.29,.21,3.5,.22,nut)
for x in [-1.77,1.75]:box(x,1.24,-2,.17,.19,3.7,nut)
for j in range(6):box(1.35,.95,-3.72+j*.237,1.08,.49,.224,oak)
for j in range(3):box(-1.43,-.2,-3.77+j*.14,.87,.59,.12,nut)
interval(parent,48,316);parent=None
for j in range(18):
 x=-2.72+.32*j;t=52+3*j
 o=box(x,-.2,-.14,.31,3.49,.16,pick([oak,nut]));move(o,(t,x,2,.87),(t+12,x,-.2,-.14));live(o,t,316)
 o=box(x,-.2,-.02,.31,3.49,.08,grass);live(o,t+11,316)
# flood
o=box(0,-.2,-5.4,5.69,3.49,3,water);move(o,(192,0,-.2,-5.4),(254,0,-.2,-4.18));live(o,192,314)
for j in range(46):
 t=random.randint(198,266);x=R(-2.7,2.7);y=R(-1.7,1.4)
 o=ball(x,y,-.36,.015,.015,.065,glass);move(o,(t,x,y,-.36),(t+12,x,y,-3.67));live(o,t,t+12)
# character local rig
def actor(old=False):
 global parent
 root=parent=group('Grandmother' if old else 'Builder')
 m=rose if old else yellow
 for k in [-1,1]:
  x=k*.126;leg=rod((x,0,.14),(x,0,.75),.093,navy);boot=ball(x,-.051,.09,.108,.18,.09,bark)
  arm=rod((k*.223,0,1.16),(k*.276,-.065,.81),.088,m)
  hand=ball(k*.276,-.071,.78,.075,.082,.092,skin)
  for f in list(range(0,55,6))+[60]+list(range(297,372,6))+[384]+list(range(419,544,6)):
   v=0 if f in [60,384] else k*sin(f*pi/12)
   key(leg,f,'rotation_euler',(v*.41,0,0));key(boot,f,'location',(x,-.05+v*.19,.095+.075*max(v,0)))
   key(hand,f,'location',(k*.276,-.07-v*.17,.78+.045*abs(v)));key(arm,f,'rotation_euler',(.17-v*.42,-k*.15,0))
 box(0,0,.946,.447,.343,.612,m,.21)
 for j in range(5):ball(0,0,.772+j*.089,.246,.198,.084,m)
 box(0,-.19,.96,.063,.028,.59,navy)
 ball(0,0,1.235,.267,.214,.103,navy)
 box(-.095,-.207,1.08,.109,.059,.37,navy,.11)
 ball(0,0,1.51,.311,.286,.31,skin)
 for k in [-1,1]:
  ball(k*.115,-.268,1.49,.029,.022,.048,eye);ball(k*.12,-.29,1.51,.008,.006,.008,white)
  ball(k*.117,-.261,1.565,.052,.014,.011,bark)
  ball(k*.295,0,1.485,.05,.043,.065,skin)
 ball(0,-.286,1.429,.033,.027,.026,skin);ball(0,-.262,1.377,.039,.011,.009,eye)
 ball(0,.025,1.728,.356,.343,.303,red if old else bark)
 for j in range(44):
  a=j*pi/22;ball(.324*cos(a),.318*sin(a),1.699,.037,.036,.162,red if old else nut)
 if old:box(0,0,.598,.54,.41,.73,rose,.16)
 parent=None
 return root
g=actor()
move(g,(0,-1.83,-.45,0),(31,-1.51,-.45,0),(57,-.14,-.31,-3.81),(190,0,-.31,-3.81),(216,0,-.37,-3.83),(255,.03,-.32,-3.72),(285,0,-.32,-3.83),(335,-.26,-.26,-3.84),(390,-.8,-.3,-3.84),(421,1.7,-.24,-3.84),(505,-1.78,-.26,-3.84),(549,-3.4,-.35,-3.84))
for t,a in [(0,1.27),(32,1.27),(60,0),(190,0),(212,.3),(245,0),(318,-1),(357,0),(391,1),(423,-1),(539,-1)]:key(g,t,'rotation_euler',(.36 if t==212 else 0,0,a))
interval(g,0,543)
gr=actor(True);move(gr,(0,0,2,0),(305,0,2,0),(306,4,1.94,0),(860,4,1.94,0),(899,2.9,1.97,0))
for o in list(s.objects):
 if o.parent==gr:
  for t,h in [(0,True),(268,False),(306,True),(862,False)]:key(o,t,'hide_render',h)
parent=group('Stall')
for j in range(15):
 x=-1.54+.22*j;m=red if j%2 else cream
 box(x,2,1.98,.22,1.1,.16,m);box(x,1.47,1.87,.22,.08,.23,m)
 box(x,1.51,.74,.22,.15,.82,oak if j%2 else nut)
for x in [-1.48,1.48]:
 rod((x,1.64,.3),(x,1.64,2),.045,nut);rod((x,1.39,.215),(x,1.6,.215),.204,iron)
for j in range(44):ball(pick([-1,1])*R(.52,1.42),1.57,R(1.15,1.38),.09,.09,.09,pick([green,red,yellow]))
interval(parent,266,306);parent=None
# shoring and structural phases
def install(o,f,e=900):
 live(o,f,e);x,y,z=o.location;move(o,(f,x+.48,y,z+.6),(f+11,x,y,z))
 ghost=make('cube',(x,y,z),o.scale,neon);ghost.rotation_euler=o.rotation_euler;live(ghost,f-21,f+10)
neon.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.28
for j in range(7):
 x=-2.43+.81*j;t=435+15*j
 for h in range(14):install(box(x,1.47,-3.7+.26*h,.804,.11,.257,pick([nut,oak,bark])),t,602)
 install(box(x,1.35,-2,.104,.127,3.6,nut),t+2,601)
 live(rod((x,1.3,-1.5),(x,.2,-3.8),.071,oak),t+8,606)
for k in [-1,1]:
 for j in range(13):install(box(k*2.79,-.2,-3.69+j*.28,.12,3.5,.277,nut),443 if k<0 else 535,620)
for j in range(6):
 x=-2.375+j*.95;install(box(x,-.2,-3.74,.949,3.49,.21,rock),567+4*j)
 install(box(x,1.29,-2,.947,.29,3.45,rock),601+5*j)
 for z in [-.62,-1.52,-2.42,-3.32]:live(rod((x-.46,1.1,z),(x-.46,1.21,z),.047,iron),630,900)
for k in [-1,1]:
 install(box(k*2.69,-.2,-1.99,.31,3.48,3.51,rock),627)
 for j in range(4):
  z=-3+j*.72
  live(rod((k*3.85,-2,z),(k*3.04,-2,z),.053,glow),652,691)
  for a in [-1,1]:live(rod((k*3.23,-2,z+a*.135),(k*3.04,-2,z),.043,glow),652,691)
for j in range(18):
 x=(j-8.5)*.316;f=688+j*2
 for h,m,z in [(.12,nut,-.36),(.28,soil,-.16)]:
  o=box(x,-.2,z,.316,3.49,h,m);live(o,f,780)
  move(o,(734,x,-.2,z),(763,x,-.2,z-.79*(1-(x/2.85)**2)),(779,x,-.2,z-.79*(1-(x/2.85)**2)))
for j in range(7):
 x=-2.44+.814*j;f=779+j*9
 install(box(x,-.2,-.182,.811,3.5,.278,rock),f)
 for k in range(5):
  u=x-.32+k*.16;o=rod((u,-1.964,-.182),(u,-1.939,-.182),.055,navy);live(o,f+11,900)
 install(box(x,-.2,-.021,.812,3.5,.057,grass),f+68)
# earth texture in world space
for material,rate in [(soil,2.9),(grass,4.2),(rock,1.9)]:
 n=material.node_tree.nodes
 helper=group('texture space')
 tc=next(node for node in n if node.type=='TEX_COORD');tc.object=helper
 sc=next(node for node in n if node.type=='VECT_MATH');sc.inputs[1].default_value=(1,1,1.35)
 material.node_tree.links.new(tc.outputs['Object'],sc.inputs[0])
 noise=next(node for node in n if node.type=='TEX_NOISE');noise.inputs['Scale'].default_value=rate;noise.inputs['Detail'].default_value=9
 ramp=next(node for node in n if node.type=='VALTORGB').color_ramp
 ramp.elements[0].position=.36;ramp.elements[1].position=.65
 ramp.elements[0].color=[v*.45 for v in ramp.elements[0].color[:3]]+[1]
for j in range(160):
 x=R(-2.83,2.83);h=R(.08,.38)
 live(rod((x,-1.96,-.07),(x+R(-.07,.07),-1.96,-h),.006,nut),122,270)
for j in range(12):
 x=R(-2.65,2.65);y=R(-1.83,1.32)
 o=ball(x,y,-2.68,.12,.12,.009,cream);live(o,237,274)
 move(o,(237,x,y,-2.81),(254,x,y,-2.674))
for j in range(540):
 x=R(-5,5);y=R(2.5,4);z=R(.14,.51)
 ball(x,y,z,.042,.045,.06,pick([white,rose,red,yellow,green]))
for j in range(210):
 x=pick([-1,1])*R(4.3,7.5);y=R(3.8,6.3);z=R(2.6,5.4)
 ball(x,y,z,.32,.32,.32,pick([pine,grass,green]))
for x in [-2.54,0,2.54]:
 for k in [-1,1]:
  for j in range(23):ball(x+k*.683,4.083,.71+.085*j,.022,.027,.025,blue)
 for j in range(15):
  u=(j-7)*.084
  rod((x+u,4.08,2.81),(x+u,4.08,2.92+.18*cos(2*u)),.022,white)
# warm shafts
fog=b.data.materials.new('Sunshaft');fog.use_nodes=True
n=fog.node_tree.nodes;n.remove(n.get('Principled BSDF'))
v=n.new('ShaderNodeVolumePrincipled');v.inputs['Density'].default_value=.026;v.inputs['Emission Strength'].default_value=1.5;v.inputs['Emission Color'].default_value=(1,.57,.19,1)
fog.node_tree.links.new(v.outputs[0],n.get('Material Output').inputs['Volume'])
for x,r in [(-1.61,.037),(-1.43,.086),(-1.2,.029)]:
 live(rod((x,-.32,-.26),(x+1.29,-.32,-3.85),r,fog),77,307)
for j in range(120):
 x=R(-1.9,.2);z=R(-3.6,-.37)
 live(ball(x,-.48,z,.005,.005,.005,glow),87,263)
# lights
def aim(o,v):o.rotation_euler=(Vector(v)-o.location).to_track_quat('-Z','Y').to_euler()
s.world.color=(.21,.29,.42)
b.ops.object.light_add(type='SUN',location=(-5,-3,9));sun=b.context.object;aim(sun,(0,0,0));sun.data.energy=5;sun.data.angle=.075;sun.data.color=(1,.81,.57)
for f,v in [(0,5),(49,5),(71,1.4),(255,1.4),(275,5)]:key(sun.data,f,'energy',v)
for pos,target,power,col in [((-3,-4,5),(0,3,1),275,(1,.79,.54)),((0,-3,-1),(0,0,-3),46,(1,.64,.36)),((-1,0,-.44),(0,-.5,-3.8),70,(1,.65,.29))]:
 b.ops.object.light_add(type='AREA',location=pos);l=b.context.object;aim(l,target);l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=3 if pos[1] else .62
 if not pos[1]:live(l,52,314)
b.ops.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.sensor_fit='HORIZONTAL';cam.data.lens=46
for f,x,y,z,u,v,w in [(0,-2.4,-7.4,3.71,-.85,0,-.36),(34,-1.58,-7.56,2.76,-.28,0,-.82),(64,-.44,-7.59,1.47,0,0,-1.21),(103,0,-7,.47,0,0,-1.46),(148,0,-5.55,-.67,0,0,-1.73),(191,0,-5.3,-1.14,0,0,-1.91),(218,0,-5.8,-.64,0,0,-1.78),(247,0,-6.67,.43,0,0,-1.38),(279,0,-7.31,1.41,0,0,-.65),(306,0,-7.05,.77,0,0,-1),(335,0,-6.13,-.42,0,0,-1.64),(380,-.55,-5.48,-.84,-.38,0,-2.04),(430,1,-6.86,.4,.42,0,-1.42),(492,.51,-7.56,1.22,-.2,0,-.96),(558,3.3,-9.26,2.56,.5,0,-.97),(610,5.13,-9,2.87,1,0,-1.01),(675,-3.97,-8.04,1.77,-1.27,0,-1.25),(729,0,-7.31,1,0,0,-1.19),(764,0,-6.1,1.65,0,0,-1.17),(811,3.41,-7.62,3.33,.7,0,-.77),(847,2.5,-6.85,2.63,1.9,0,-.73),(899,5.21,-5.17,1.86,3.1,1.4,.32)]:
 cam.location=(x,y,z);aim(cam,(u,v,w));cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f)
os.makedirs('output',exist_ok=True)
s.frame_set(0)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('output/cellar.blend'),compress=True)
if 'stills' in sys.argv:
 for f in [10,153,249,495,674,851]:
  s.frame_set(f);s.render.filepath=os.path.abspath('output/%03d.png'%f);b.ops.render.render(write_still=True)
