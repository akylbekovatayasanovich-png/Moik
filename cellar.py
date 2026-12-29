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
  bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.003;bump.inputs['Strength'].default_value=.22
  link(tex.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p.inputs['Normal'])
 return m
oak=mat('B56A39',grain=4);nut=mat('673522',grain=5);blue=mat('177375',grain=32);red=mat('CC4627',grain=48)
cream=mat('FFF1CE');brass=mat('FDAF52',.75,.26);iron=mat('23303A',.65,.32);skin=mat('FFBB87');hair=mat('A73B16',grain=7);eye=mat('221521');fur=mat('667286',grain=65);pink=mat('F88A83');green=mat('519347');glow=mat('FFBD62',glow=5);cake=mat('FFA332',grain=12);sky=mat('AADFFF',glow=1.4)
s.frame_end=899;s.cycles.samples=12
import bmesh
def mesh(kind):
 d=b.data.meshes.new(kind);a=bmesh.new()
 if kind=='chip':bmesh.ops.create_icosphere(a,subdivisions=1,radius=1)
 if kind=='cube':bmesh.ops.create_cube(a,size=1)
 if kind=='ball':bmesh.ops.create_uvsphere(a,u_segments=16,v_segments=12,radius=1)
 if kind=='rod':bmesh.ops.create_cone(a,cap_ends=True,segments=24,radius1=1,radius2=1,depth=1)
 a.to_mesh(d);a.free();d.materials.append(cream)
 for p in d.polygons:p.use_smooth=kind=='ball' or kind=='rod' and len(p.vertices)==4
 return d
meshes={k:mesh(k) for k in ['cube','ball','rod','chip']}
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
 for o in root.children_recursive:live(o,a,z)
R=random.uniform;pick=random.choice
soil=mat('612C16',grain=47);grass=mat('99C53B',grain=17);pine=mat('476C1B',grain=28);white=mat('FFF9DC');roof=mat('BC3520',grain=8);glass=mat('5683A0',.32,.21);rock=mat('BAABA0',grain=22);yellow=mat('FFB320',grain=30);water=mat('175C82',.22,.28,12);neon=mat('62FF59',glow=.65);navy=mat('2C2431',grain=28);rose=mat('F5477C');bark=mat('502714',grain=7)
# garden and carved log facade
box(0,6.05,-3.3,40,9,6.4,soil);box(0,6.05,-.05,40,9,.1,grass)
box(0,-.2,-9.85,40,3.5,12,soil)
boundary=set(s.objects)
for side in [-1,1]:
 box(side*8.85,-.2,-1.97,12,3.5,3.76,soil);box(side*8.85,-.2,-.05,12,3.5,.1,grass)
def chip(x,y,z,r):
 o=make('chip',(x,y,z),(r,r*.41,r*.77),pick([soil,soil,bark,nut,oak]))
 o.rotation_euler=(R(-.4,.4),R(0,4),R(-.4,.4))
 return o
for i in range(3100):
 x=R(-7,7);z=R(-8.8,-.13)
 if abs(x)<2.85 and z>-3.9:continue
 r=R(.004,.065);chip(x,-1.94,z,r)
sides=set(s.objects)-boundary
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
 box(x,4.21,1.68,1.17,.1,1.92,navy)
 for a in [-.61,0,.61]:box(x+a,4.12,1.68,.055,.11,1.97,cream)
 for z in [.65,2.28,2.69,2.83]:box(x,4.1,z,1.54,.21,.079,white)
 for k in [-1,1]:
  for j in range(7):
   u=x+k*(.106+.07*j)
   for t in range(16):
    z=.73+t*.096
    rod((u+.065*k*sin(t*.2),4.125,z),(u+.065*k*sin((t+1)*.2),4.125,z+.098),.033,cream if j%2 else fur)
   box(u,4.15,2.49,.069,.051,.36,cream if j%2 else fur)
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
  o=box(x,-.19,z,.474,3.46,h,m);move(o,(f,x,-.2,z),(f+16,x,-.2,z-3.84));live(o,0,f+17)
for i in range(300):
 t=pick([random.randint(0,37),random.randint(371,427)]);x=R(-2.6,2.6);z=R(-1,0) if t<60 else R(-3,0);y=R(-1.7,1.4);r=R(.008,.061)
 o=chip(x,y,z,r);move(o,(t,x,y,z),(t+6,x+.16,y-.13,z+.27),(t+21,x+.51,y-.3,z-3.7));live(o,t,t+22)
# first timber shelter
parent=group('Shelter')
boards=[mat(c,grain=8) for c in ['9E4925','AD562E','7A3316','B16337','894421','552A16']]
for j in range(14):
 box(0,1.5,-3.7+j*.266,5.7,.09,.26,boards[[1,2,3,0,4,5,2,4,5,0,5,1,5,4][j]],.014)
 pick([nut,nut,bark])
for x in [-2.7,2.7]:
 for y in [-1.71,1.3]:box(x,y,-2,.17,.17,3.71,nut)
 box(x,-.2,-.29,.21,3.5,.22,nut)
for x in [-1.77,1.75]:box(x,1.24,-2,.17,.19,3.7,nut)
for j in range(6):box(2.35,.95,-3.72+j*.237,.65,.49,.224,nut)
for x in [-1.81,-1.08]:
 box(x,-.2,-3.56,.038,.63,.465,iron)
for x in [-1.42,0,1.42]:
 for j in range(14):rod((x,1.409,-3.7+j*.266),(x,1.43,-3.7+j*.266),.018,iron)
for x in [-2.22,1.12]:box(x,1.34,-1.98,.155,.17,3.65,bark)
for j in range(3):box(-1.43,-.2,-3.77+j*.14,.87,.59,.129,nut,.025)
interval(parent,48,316);parent=None
for j in range(18):
 x=-2.72+.32*j;t=52+3*j
 o=box(x,-.2,-.58,.31,3.49,.16,pick([oak,nut]));move(o,(t,x,2,.87),(t+12,x,-.2,-.58));live(o,t,316)
 o=box(x,-.2,-.036,.31,3.49,.085,grass);live(o,t+11,316)
# flood
o=box(0,-.2,-5.4,5.69,3.49,3,water);move(o,(182,0,-.2,-5.4),(210,0,-.2,-5.02),(240,0,-.2,-4.39),(264,0,-.2,-4.19));live(o,174,314);pool=o
for j in range(46):
 t=random.randint(198,266);x=R(-2.7,2.7);y=R(-1.7,1.4)
 o=ball(x,y,-.36,.015,.015,.065,glass);move(o,(t,x,y,-.36),(t+12,x,y,-3.67));live(o,t,t+12)
# character local rig
# Tailored silhouettes and moving pivots
def loft(x,y,rows,m,ribs=0,shape=1):
 count=96 if ribs else 32
 verts=[];faces=[]
 for j,(z,w,d) in enumerate(rows):
  for i in range(count):
   a=i*tau/count;v=1+.017*cos(ribs*a) if ribs else 1
   verts.append((x+w*v*copysign(abs(cos(a))**shape,cos(a)),y+d*v*copysign(abs(sin(a))**shape,sin(a)),z))
   if j:
    k=j*count+i;l=j*count+(i+1)%count;faces.append((k-count,l-count,l,k))
 faces.extend([tuple(reversed(range(count))),tuple(range(len(verts)-count,len(verts)))])
 d=b.data.meshes.new('Tailored');d.from_pydata(verts,[],faces);d.materials.append(m)
 for p in d.polygons:p.use_smooth=True
 o=b.data.objects.new('Tailored',d);s.collection.objects.link(o);o.parent=parent
 return o
def cord(points,r,m):
 for a,c in zip(points,points[1:]):rod(a,c,r,m)
knit=mat('70412C',rough=.87,grain=65);coat=mat('FFAC19',rough=.79);seam=mat('AD621B');boots=mat('AD592E');hood=mat('3F3035');pants=mat('211D28');face=mat('FFD08D',rough=.68)
def actor(old=False):
 global parent
 root=parent=group('Grandmother' if old else 'Builder')
 m=rose if old else coat
 for k in [-1,1]:
  leg=parent=group('hip',k*.114,0,.757)
  loft(0,0,[(-.613,.086,.096),(-.58,.09,.102),(-.32,.096,.112),(-.29,.099,.113),(-.015,.106,.129),(.049,.095,.115)],pants,shape=.68)
  rod((k*.096,0,-.54),(k*.104,0,-.005),.006,white)
  loft(0,-.044,[(-.754,.105,.165),(-.728,.111,.172),(-.703,.11,.17)],bark,shape=.54)
  loft(0,-.042,[(-.707,.109,.164),(-.672,.11,.16),(-.626,.098,.141),(-.61,.09,.116)],boots,shape=.61)
  rod((0,0,-.69),(0,0,-.539),.094,boots)
  parent=root;arm=parent=group('shoulder',k*.225,0,1.22)
  ball(0,0,-.05,.085,.091,.105,m)
  for j in range(4):
   z=-.08-j*.118
   loft(0,0,[(z-.118,.076,.082),(z-.1,.088,.093),(z-.037,.089,.093),(z,.078,.085)],m)
   rod((0,0,z-.123),(0,0,z-.115),.078,seam)
  ball(0,0,-.598,.042,.054,.069,face)
  for l in range(4):ball(k*.009,-.035+l*.022,-.65+.005*l,.016,.014,.035,face)
  ball(-k*.036,-.029,-.599,.017,.022,.04,face)
  parent=root
  for f in list(range(0,55,6))+[60,144,154,167,192,215,243,263,287]+list(range(297,372,6))+[384]+list(range(419,544,6)):
   v=k*sin(f*pi/12) if f<55 or 297<=f<372 or f>410 else 0
   if f==154:v=.34*k
   key(leg,f,'rotation_euler',(v*.48,0,0));key(arm,f,'rotation_euler',(-v*.43+.08,-k*((.72 if k>0 else 1.11) if 215<=f<=263 else .14),0))
 for j in range(5):
  z=.619+j*.127;w=.232-.003*j
  loft(0,0,[(z,w-.01,.167),(z+.012,w,.182),(z+.095,w,.183),(z+.127,w-.01,.17)],m,shape=.74)
  if j:rod((0,0,z-.004),(0,0,z+.003),.17,seam)
 box(0,-.185,.935,.104,.032,.614,hood,.11)
 rod((0,-.206,.65),(0,-.206,1.175),.005,iron)
 box(0,.189,.98,.37,.24,.548,bark,.22)
 for k in [-1,1]:
  cord([(k*.177,-.128,.89),(k*.182,-.148,1.12),(k*.17,-.106,1.253),(k*.17,.184,1.235)],.034,bark)
  rod((k*.096,-.177,.93),(k*.093,-.182,1.19),.006,cream)
  rod((k*.125,-.161,.71),(k*.17,-.144,.83),.009,seam)
  rod((k*.155,-.106,1.291),(0,-.207,1.114),.064,hood)
 ball(0,.021,1.263,.217,.195,.095,hood)
 rod((0,0,1.21),(0,0,1.43),.102,face)
 head=parent=group('Head',0,0,1.33)
 loft(0,0,[(0,.081,.09),(.018,.15,.144),(.063,.192,.177),(.117,.209,.194),(.245,.217,.202),(.35,.201,.19),(.42,.14,.14)],face,shape=.79)
 ball(0,.082,.249,.227,.176,.222,bark)
 for k in [-1,1]:
  ball(k*.206,0,.123,.033,.034,.05,face)
  ball(k*.072,-.196,.21,.018,.014,.03,eye);ball(k*.077,-.21,.22,.004,.004,.006,white)
  rod((k*.026,-.203,.258),(k*.133,-.18,.251),.015,eye)
  ball(k*.201,-.055,.228,.021,.039,.079,bark)
  if old:
   cord([(k*.092+.082*cos(a*.19635),-.215,.19+.082*sin(a*.19635)) for a in range(33)],.008,iron)
 cord([(.039*t,-.198,.109+.013*t*t) for t in [-1,-.5,0,.5,1]],.005,eye)
 if not old:
  for j in range(4):
   for i in range(-8,9):
    x=(i+.45*(j%2))*.02;z=.034+.014*j+.054*(x/.16)**2
    y=-.19*(1-(abs(x)/.208)**2.53)**.395+max(0,.062-z)*.78
    rod((x,y,z),(x+.004,y-.004,z+.008),.0025,knit)
 hat=red if old else knit
 loft(0,.015,[(.294,.243,.239),(.34,.25,.241),(.407,.24,.226),(.465,.214,.2),(.518,.16,.152),(.549,.093,.091),(.561,.01,.01)],hat,24)
 loft(0,.015,[(.294,.247,.241),(.302,.258,.25),(.364,.256,.248),(.372,.245,.244)],hat,32)
 for f,r in [(0,.24),(50,.09),(90,0),(150,-.18),(184,.29),(223,-.12),(331,.24),(442,-.15)]:key(head,f,'rotation_euler',(-.19 if f>50 else .18,0,r))
 parent=root
 if old:loft(0,0,[(.22,.32,.27),(.7,.26,.22),(1.12,.26,.23)],rose)
 parent=None
 return root
g=actor()
move(g,(0,-2.28,-.45,0),(31,-2.14,-.45,0),(57,-.14,-.31,-3.81),(190,0,-.31,-3.81),(216,0,-.37,-3.83),(255,.03,-.32,-3.72),(285,0,-.32,-3.83),(335,-.26,-.26,-3.84),(390,-.8,-.3,-3.84),(421,1.7,-.24,-3.84),(505,-1.78,-.26,-3.84),(549,-3.4,-.35,-3.84))
for t,a in [(0,1.84),(32,1.67),(60,0),(190,0),(212,.3),(245,0),(318,-1),(357,0),(391,1),(423,-1),(539,-1)]:key(g,t,'rotation_euler',(.36 if t==212 else 0,0,a))
interval(g,0,543)
# Articulated torso, elbows, knees and planted feet
parts=list(g.children)
parent=g
spine=group('Spine',0,0,.757)
hips={};arms={};knees={};elbows={};feet={}
for ob in parts:
 k=1 if ob.location.x>0 else -1
 if ob.name.startswith('hip'):
  hips[k]=ob;parent=ob;knees[k]=group('Knee',0,0,-.302)
  parent=knees[k];feet[k]=group('Ankle',0,0,-.295)
  for item in list(ob.children):
   if item==knees[k]:continue
   if item.type=='MESH' and item.data.name.startswith('Tailored') and max(v.co.z for v in item.data.vertices)>.01:
    item.hide_viewport=True
    item.animation_data_clear();item.hide_render=True
   elif item.data.name.startswith('rod') and item.scale.z>.4:
    item.animation_data_clear();item.hide_render=True
   else:item.parent=feet[k];item.location.z+=.597
  parent=ob
  for pivot in [ob,knees[k]]:
   parent=pivot
   loft(0,0,[(-.34,.092,.097),(-.29,.096,.105),(-.04,.102,.117),(.035,.099,.108)],pants,shape=.74)
   rod((k*.096,0,-.315),(k*.102,0,.005),.005,cream)
  ball(0,0,0,.096,.105,.085,pants)
  continue
 ob.parent=spine;ob.location.z-=.757
 if ob.name.startswith('Head'):head=ob
 if ob.name.startswith('shoulder'):
  arms[k]=ob;parent=ob
  lower=[a for a in ob.children if (a.location.z<-.31 or (a.data.name.startswith('Tailored') and max(v.co.z for v in a.data.vertices)<-.3))]
  elbows[k]=group('Elbow',0,0,-.315)
  for a in lower:a.parent=elbows[k];a.location.z+=.315
  ball(0,0,-.31,.079,.082,.076,coat)
parent=None
for part in [g,head,*hips.values(),*arms.values()]:
 part.animation_data_clear()
def cue(f,track):
 for (a,x),(c,y) in zip(track,track[1:]):
  if f<=c:
   u=max(0,min(1,(f-a)/(c-a)));return x+(y-x)*u*u*(3-2*u)
 return track[-1][1]
for f in range(544):
 # Travel metres, alternating planted steps
 walk=f<32 or 311<=f<356 or 380<=f<419 or 445<=f<=522
 dist=0;speed=0
 if f<32:x=-2.52+f*.019;dist=f*.019;speed=.019
 elif f<311:x=cue(f,[(31,-1.931),(57,-.14),(140,0),(217,-.04),(250,.06),(310,0)])
 elif f<380:x=-min(f-311,45)*.018;dist=-x;speed=.018
 elif f<445:x=-.81+min(f-380,39)*.064;dist=x+.81;speed=.064
 else:dist=min(f-445,77)*.059-.22*sin(pi*min(f-445,77)/77);x=1.686-dist;speed=.059
 yaw=cue(f,[(0,1.76),(30,1.58),(57,0),(190,-.09),(212,-.44),(245,.07),(300,.02),(311,-1.57),(355,-1.57),(363,0),(380,1.57),(419,1.57),(429,.17),(437,.02),(445,-pi/2),(522,-pi/2),(531,-.08)])
 stride=.49 if speed>.03 else .265
 phase=dist/(2*stride)
 weight=min(1,dist/.20,max(0,(4.543-dist)/.28)) if walk else 0
 sway=sin(2*pi*phase)*weight
 bob=-.027*weight*cos(4*pi*phase)
 swim=cue(f,[(0,0),(226,0),(247,1),(292,1),(310,0)])
 z=cue(f,[(0,0),(31,0),(56,-3.84),(59,-3.89),(66,-3.85),(191,-3.85),(217,-3.85),(237,-3.85),(251,-3.79),(273,-3.86),(310,-3.85)])+swim*.039*sin(f*.28)
 drop=cue(f,[(0,.022),(32,.022),(54,.008),(59,.135),(69,.025),(191,.023),(206,.076),(224,.047),(250,.021)])+.035*weight-bob
 if 31<=f<=58:
  t=(f-31)/30
  x=-1.931+1.791*t/.9
  z=max(-3.85,.1386*t-4.905*t*t)
 if 24<=f<=70:drop=cue(f,[(24,.023),(29,.095),(32,.01),(46,.143),(55,.026),(58,.018),(61,.205),(66,.07),(70,.026)])
 key(g,f,'location',(x,-.32,z-drop));key(g,f,'rotation_euler',(0,0,yaw))
 lean=cue(f,[(0,.13),(31,.16),(58,.39),(70,.08),(130,.02),(188,0),(199,.1),(211,.24),(223,.26),(236,.21),(246,.06),(267,.17),(308,0),(367,-.1),(380,.18),(421,0),(452,.12),(510,.09),(527,.01)])
 key(spine,f,'rotation_euler',(lean+.016*sin(.135*f),.065*sway+.035*sin(.12*f),.095*sway+.09*swim*sin(.29*f)))
 nod=cue(f,[(0,.29),(44,.15),(60,.31),(73,-.29),(120,-.14),(145,-.21),(161,-.27),(190,-.17),(197,.24),(208,.16),(230,.075),(247,-.28),(271,-.08),(302,-.12),(330,.1),(370,-.4),(417,-.1),(440,-.28),(477,-.18),(523,.04)])
 turn=cue(f,[(0,.06),(56,-.32),(77,.24),(136,0),(149,-.28),(162,-.18),(181,.17),(199,-.28),(224,-.23),(245,.22),(263,-.17),(302,0),(355,.24),(391,-.15),(426,-.5),(448,.14),(464,.36),(486,-.12),(502,.32),(537,0)])
 key(head,f,'rotation_euler',(nod-.34*lean,.025*sin(f*.16),turn-.11*sway))
 for k in [-1,1]:
  q=(phase+(.5 if k>0 else 0))%1
  u=2*q-1
  dy=(stride*(q*2-.5) if q<.5 else stride*(.5+u-6*u*u+4*u*u))*weight
  lift=.115*sin(pi*u)**2*weight if q>=.5 else 0
  air=cue(f,[(31,0),(42,1),(49,.92),(58,0)])
  dy+=k*.205*air
  lift+=.078*air*(1+k*.6)
  h=.597-drop-lift
  # solve sagittal two-bone chain, with level ankle
  bend=acos(max(-1,min(1,(dy*dy+h*h-.302**2-.295**2)/(2*.302*.295))))
  theta=atan2(dy,h)-atan2(.295*sin(bend),.302+.295*cos(bend))
  key(hips[k],f,'rotation_euler',(theta,0,0));key(knees[k],f,'rotation_euler',(bend,0,0));key(feet[k],f,'rotation_euler',(-theta-bend,0,0))
  salute=cue(f,[(0,0),(198,0),(205,1),(232,1),(242,0)]) if k<0 else 0
  stroke=.28*f+k*1.56
  shoulder=.11-1.24*dy-1.44*salute-.72*swim*sin(stroke)-.52*lean
  spread=.13-.06*salute+swim*(1.19+.41*cos(stroke))+.21*lean
  spread+=air*(1.19+k*.23)
  shoulder-=air*(.62-k*.45)
  key(arms[k],f,'rotation_euler',(shoulder,-k*spread,0))
  key(elbows[k],f,'rotation_euler',(-.15-.35*weight-1.90*salute-swim*(.74+.38*cos(stroke)),k*.28*salute,0))
for item in g.children_recursive:
 if item.type=="MESH" and not item.animation_data and not item.hide_render:live(item,0,543)

gr=actor(True);move(gr,(0,0,2,0),(305,0,2,0),(306,4,1.94,0),(860,4,1.94,0),(899,2.9,1.97,0))
for o in gr.children_recursive:
 if o.type=="MESH":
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
# The second excavation opens a wider bay before the braces arrive.
bay=group('Extended excavation')
for o in sides:o.parent=bay
for f,x in [(0,1),(315,1),(395,1.64),(899,1.64)]:key(bay,f,'scale',(x,1,1))
boundary=set(s.objects)
# shoring and structural phases
def install(o,f,e=900):
 live(o,f,e);x,y,z=o.location; 
 for j in range(12):key(o,f+j,'location',(x+.48*(1-j/11)**2,y,z+.00545*(121-j*j)))
 ghost=make('cube',(x,y-.13,z),o.scale,neon);ghost.rotation_euler=o.rotation_euler;live(ghost,f-(25 if f<550 else 21),f+10)
neon.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.17
for j in range(7):
 x=-2.43+.81*j;t=467+8*j
 for h in range(14):install(box(x,1.47,-3.7+.26*h,.804,.11,.257,pick([nut,oak,bark])),t,602)
 install(box(x,1.35,-2,.104,.127,3.6,nut),t+2,601)
 live(rod((x,1.3,-1.5),(x,.2,-3.8),.071,oak),t+8,606)
for j in range(7):
 x=-2.43+.81*j
 t=467+8*j
 for u in [x-.40,x+.40]:
  live(rod((u,1.15,-3.78),(u,1.15,-.14),.016,neon),t-25,t+9)
 for z in [-.14,-3.78]:
  live(rod((x-.4,1.15,z),(x+.4,1.15,z),.016,neon),t-25,t+9)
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
for o in set(s.objects)-boundary:o.parent=bay
# earth texture in world space
for material,rate in [(soil,11),(grass,18),(rock,9)]:
 n=material.node_tree.nodes
 helper=group('texture space')
 tc=next(node for node in n if node.type=='TEX_COORD');tc.object=helper
 sc=next(node for node in n if node.type=='VECT_MATH');sc.inputs[1].default_value=(1,1,1.35)
 material.node_tree.links.new(tc.outputs['Object'],sc.inputs[0])
 noise=next(node for node in n if node.type=='TEX_NOISE');noise.inputs['Scale'].default_value=rate;noise.inputs['Detail'].default_value=9
 ramp=next(node for node in n if node.type=='VALTORGB').color_ramp
 ramp.elements[0].position=.28;ramp.elements[1].position=.71
 ramp.elements[0].color=[v*(.24 if material==soil else 1.45) for v in ramp.elements[0].color[:3]]+[1]
for j in range(160):
 x=R(-2.83,2.83);h=R(.08,.38)
 live(rod((x,-1.96,-.07),(x+R(-.07,.07),-1.96,-h),.006,nut),122,270)
foam=mat('92DBE7',rough=.36,glow=.27)
d=b.data.meshes.new('Ripple');verts=[];faces=[]
for i in range(40):
 a=i*tau/40
 for r in [.93,1.0]:verts.append((r*cos(a),r*sin(a),0))
 faces.append((i*2,i*2+1,(i*2+3)%80,(i*2+2)%80))
d.from_pydata(verts,[],faces);d.materials.append(foam)
for j in range(114):
 t=random.randint(191,262);x=R(-2.53,2.53);y=R(-1.72,1.24)
 o=b.data.objects.new('Raindrop ring',d);s.collection.objects.link(o)
 o.parent=pool;o.location=(x/5.69,y/3.49,.502)
 live(o,t,t+12)
 for f,r in [(t,.013),(t+11,R(.088,.179))]:key(o,f,'scale',(r/5.69,r/3.49,1))
for j in range(540):
 x=R(-5,5);y=R(2.5,4);z=R(.14,.51)
 ball(x,y,z,.042,.045,.06,pick([white,rose,red,yellow,green]))
for j in range(210):
 x=pick([-1,1])*R(4.3,7.5);y=R(3.8,6.3);z=R(2.6,5.4)
 for m in range(6):
  o=make("chip",(x+R(-.25,.25),y,z+R(-.25,.25)),(.16,.19,.16),pick([pine,grass,green]));o.rotation_euler.y=R(0,4)
for x in [-2.54,0,2.54]:
 for k in [-1,1]:
  for j in range(23):ball(x+k*.683,4.083,.71+.085*j,.022,.027,.025,blue)
 for j in range(15):
  u=(j-7)*.084
  rod((x+u,4.08,2.81),(x+u,4.08,2.92+.18*cos(2*u)),.022,white)
# warm shafts
fog=b.data.materials.new('Sunshaft');fog.use_nodes=True
n=fog.node_tree.nodes;n.remove(n.get('Principled BSDF'))
v=n.new('ShaderNodeVolumePrincipled');v.inputs['Density'].default_value=.038;v.inputs['Emission Strength'].default_value=.77;v.inputs['Emission Color'].default_value=(1,.57,.19,1)
fog.node_tree.links.new(v.outputs[0],n.get('Material Output').inputs['Volume'])
# Feather the shafts in their own radial coordinates
link=fog.node_tree.links.new
coords=n.new('ShaderNodeTexCoord')
sub=n.new('ShaderNodeVectorMath');sub.operation='SUBTRACT';sub.inputs[1].default_value=(.5,.5,.5)
link(coords.outputs['Generated'],sub.inputs[0])
mask=n.new('ShaderNodeVectorMath');mask.operation='MULTIPLY';mask.inputs[1].default_value=(2,2,0)
link(sub.outputs[0],mask.inputs[0])
dist=n.new('ShaderNodeVectorMath');dist.operation='LENGTH';link(mask.outputs[0],dist.inputs[0])
fall=n.new('ShaderNodeMapRange');fall.interpolation_type='SMOOTHERSTEP';fall.inputs['To Min'].default_value=1.04;fall.inputs['To Max'].default_value=0
link(dist.outputs['Value'],fall.inputs['Value']);link(fall.outputs[0],v.inputs['Emission Strength'])
v.inputs['Density'].default_value=.005
for x,r in [(-1.48,.121),(-1.19,.228),(-.84,.105)]:
 live(rod((x,-.32,-.61),(x+1.09,-.32,-3.85),r,fog),77,307)
for j in range(55):
 x=R(-1.9,.2);z=R(-3.6,-.37)
 live(ball(x,-.48,z,.003,.003,.003,glow),87,263)
# lights
# verge, grass blades and excavation markers
def blades(zone,a,z):
 verts=[];faces=[]
 for _ in range(3200):
  x=R(*zone);y=R(-1.94,1.54);h=R(.009,.054)
  i=len(verts);verts.extend([(x-.009,y,0),(x+.009,y,0),(x+R(-.022,.022),y+.012,h)]);faces.append((i,i+1,i+2))
 d=b.data.meshes.new('Grass');d.from_pydata(verts,[],faces)
 for m in [pine,grass,green]:d.materials.append(m)
 for p in d.polygons:p.material_index=pick([0,1,1,1,2])
 o=b.data.objects.new('Verge',d);s.collection.objects.link(o);live(o,a,z)
blades((-5,-2.86),0,900);blades((2.86,5),0,900);blades((-2.83,2.83),117,313)
for x in [-2.84,2.84]:
 for y in [-1.83,1.46]:
  live(box(x,y,.167,.068,.068,.334,oak),0,54)
  live(rod((x,y,.186),(x,y,.216),.055,white),0,54)
 live(rod((x,-1.83,.235),(x,1.46,.235),.011,neon),0,54)
for j in range(80):
 x=-5+.124*j;ball(x,2.38,.071,.093,.094,R(.07,.129),pick([nut,rock,oak]))
for x in [-2.54,0,2.54]:
 for j in range(12):
  a=j*tau/12
  rod((x,3.98,2.83),(x+.177*cos(a),3.98,2.83+.177*sin(a)),.012,white)
  rod((x+.177*cos(a),3.98,2.83+.177*sin(a)),(x+.177*cos(a+tau/12),3.98,2.83+.177*sin(a+tau/12)),.021,white)
 for side in [-1,1]:
  rod((x,4,3.188),(x+side*.8,4,2.886),.024,white)
  rod((x,4,.36),(x+side*.69,4,.62),.019,white)
for j in range(430):
 x=R(-2.8,2.8);z=R(-.51,-.089);r=R(.007,.067)
 live(chip(x,-1.944,z,r*.86),110,316)
live(box(0,-.2,-.295,5.7,3.498,.45,mat("48200D",grain=38)),110,316)
b.ops.object.light_add(type='AREA',location=(-.8,-1.85,-1.79))
l=b.context.object;l.data.energy=5;l.data.size=1.1;l.data.color=(1,.74,.47)
l.rotation_euler=(Vector((0,-.3,-2.61))-l.location).to_track_quat('-Z','Y').to_euler()
live(l,70,310)
def aim(o,v):o.rotation_euler=(Vector(v)-o.location).to_track_quat('-Z','Y').to_euler()
s.world.color=(.088,.115,.16)
b.ops.object.light_add(type='SUN',location=(-5,-5,7));sun=b.context.object;aim(sun,(0,0,0));sun.data.energy=5;sun.data.angle=.123;sun.data.color=(1,.81,.57)
for f,v in [(0,5),(49,5),(71,4.4),(255,4.4),(275,5)]:key(sun.data,f,'energy',v)
for pos,target,power,col in [((-3,-4,5),(0,3,1),175,(1,.79,.54)),((0,-3,-1),(0,0,-3),39,(1,.71,.47)),((-1,0,-.69),(0,-.5,-3.8),11,(1,.65,.29))]:
 b.ops.object.light_add(type='AREA',location=pos);l=b.context.object;aim(l,target);l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=3 if pos[1] else .62
 if not pos[1]:live(l,52,314)
# directional key casts the character silhouette onto back wall
b.ops.object.light_add(type='SPOT',location=(-1.59,-3.88,.79))
keylight=b.context.object
aim(keylight,(0,-.22,-2.86))
keylight.data.energy=700
keylight.data.color=(1,.76,.46)
keylight.data.shadow_soft_size=.21
keylight.data.spot_size=.93
keylight.data.spot_blend=.72
live(keylight,65,317)
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.look='None'
s.view_settings.exposure=.17
s.cycles.samples=16
# Bounced light and a motivated pool of light on the lower boards
def lamp(name,kind,pos,target,size,color):
 b.ops.object.light_add(type=kind,location=pos)
 o=b.context.object;o.name=name;aim(o,target);o.data.color=color
 if kind=='AREA':o.data.size=size
 else:
  o.data.shadow_soft_size=size;o.data.spot_size=1.35;o.data.spot_blend=.94
 return o
def fade(o,vals):
 for t,w in vals:key(o.data,t,'energy',w)
wall=lamp('Board bounce','SPOT',(1.36,-.82,-1.84),(.78,1.38,-3.26),.39,(1,.54,.28))
fade(wall,[(56,0),(105,115),(173,115),(215,32),(286,32),(311,0)])
hero=lamp('Face bounce','AREA',(-.44,-1.41,-1.82),(0,-.33,-2.37),.85,(1,.78,.5))
fade(hero,[(62,0),(126,12),(178,12),(243,7),(310,0)])
rim=lamp('Amber edge','AREA',(-.72,.63,-1.65),(0,-.32,-2.73),.72,(1,.47,.17))
fade(rim,[(62,0),(119,24),(179,24),(245,9),(310,0)])
window=lamp('Window fill','AREA',(0,1.88,1.7),(0,4.25,1.6),4.8,(.73,.88,1))
fade(window,[(0,115),(95,330),(175,330),(222,424),(273,424),(331,135)])
for f,c in [(0,(1,.84,.64)),(174,(1,.84,.64)),(221,(.53,.74,1)),(285,(.53,.74,1)),(322,(1,.84,.64))]:key(sun.data,f,'color',c)
for f,vv in [(0,0),(174,0),(227,1),(282,1),(322,0)]:
 key(window.data,f,'color',(.87-.33*vv,.93-.18*vv,1))
# small scale water ripples
n=water.node_tree.nodes;wire=water.node_tree.links.new
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=27;noise.inputs['Detail'].default_value=4
tc=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeMapping')
mapping.inputs['Scale'].default_value=(1,2.3,1)
wire(tc.outputs['Generated'],mapping.inputs[0]);wire(mapping.outputs[0],noise.inputs[0])
for f,y in [(175,0),(314,.29)]:key(mapping.inputs['Location'],f,'default_value',(0,y,0))
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.34;bump.inputs['Distance'].default_value=.038
wire(noise.outputs[0],bump.inputs['Height']);wire(bump.outputs[0],n.get('Principled BSDF').inputs['Normal'])
# Real-world size microstructure and ambient contact
space=group('world texture axes')
for m in list(b.data.materials):
 if not m.use_nodes:continue
 n=m.node_tree.nodes;p=n.get('Principled BSDF')
 if not p or m in (glow,neon,iron,water,glass,eye,brass):continue
 wire=m.node_tree.links.new
 wool=m in (coat,knit,pants,hood,boots,bark)
 earth=m in (soil,grass,rock) or m.name.startswith('48200D')
 p.inputs['Roughness'].default_value=.86 if m!=face else .67
 p.inputs['Specular IOR Level'].default_value=.13 if m!=face else .2
 if m==face:
  p.inputs['Subsurface Weight'].default_value=.065
  p.inputs['Subsurface Scale'].default_value=.012
 if wool:
  p.inputs['Sheen Weight'].default_value=.11
  p.inputs['Sheen Roughness'].default_value=.86
 tc=n.new('ShaderNodeTexCoord');tc.object=space
 src=tc.outputs['Object'] if earth else tc.outputs['Generated']
 def noise(rate,detail,rough):
  a=n.new('ShaderNodeTexNoise');wire(src,a.inputs['Vector'])
  a.inputs['Scale'].default_value=rate;a.inputs['Detail'].default_value=detail;a.inputs['Roughness'].default_value=rough
  return a.outputs[0]
 fine=noise(61 if earth else 42,4,.71)
 bump=n.new('ShaderNodeBump')
 bump.inputs['Strength'].default_value=.21 if earth else .14
 bump.inputs['Distance'].default_value=.006 if earth else (.0009 if wool else .00035)
 wire(fine,bump.inputs['Height'])
 if p.inputs['Normal'].is_linked:wire(p.inputs['Normal'].links[0].from_socket,bump.inputs['Normal'])
 wire(bump.outputs[0],p.inputs['Normal'])
 base=p.inputs['Base Color']
 if earth:
  multi=n.new('ShaderNodeMixRGB');multi.blend_type='MIX';multi.inputs[0].default_value=.075
  wire(noise(3.1,5,.61),multi.inputs[1]);wire(fine,multi.inputs[2])
  ramp=n.new('ShaderNodeValToRGB');cr=ramp.color_ramp
  colors=['22120B','301914','4C291C','603623'] if m==soil or m.name.startswith('48200D') else (['3E5016','7D962E','A8BD4E','D3DB79'] if m==grass else ['736658','A0907D','B4A796','C8BEAC'])
  cr.elements.remove(cr.elements[1])
  for j,(t,c) in enumerate(zip([.32,.46,.54,.68],colors)):
   el=cr.elements.new(t) if j else cr.elements[0];el.position=t;el.color=[(int(c[h:h+2],16)/255)**2.2 for h in (0,2,4)]+[1]
  wire(multi.outputs[0],ramp.inputs[0]);wire(ramp.outputs[0],base)
  relief=n.new('ShaderNodeBump');relief.inputs['Distance'].default_value=.043 if m!=rock else .015;relief.inputs['Strength'].default_value=.19
  wire(multi.outputs[0],relief.inputs['Height']);wire(bump.outputs[0],relief.inputs['Normal']);wire(relief.outputs[0],p.inputs['Normal'])
 if m in (soil,oak,nut,bark,rock,grass,coat,hood,knit,cream,face,blue,boots,pants):
  ao=n.new('ShaderNodeAmbientOcclusion');ao.samples=4;ao.inputs['Distance'].default_value=.19 if not wool and m!=face else .043
  if base.is_linked:wire(base.links[0].from_socket,ao.inputs['Color'])
  else:ao.inputs['Color'].default_value=base.default_value
  wire(ao.outputs['Color'],base)
b.ops.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.sensor_fit='HORIZONTAL';cam.data.lens=46
for f,x,y,z,u,v,w in [(0,-2.4,-7.4,3.71,-.85,0,-.36),(34,-1.58,-7.56,2.76,-.28,0,-.82),(64,-.44,-7.59,1.47,0,0,-1.21),(103,0,-7,.47,0,0,-1.46),(148,0,-5.62,-1.47,0,0,-1.76),(191,0,-5.36,-1.36,0,0,-1.91),(218,0,-5.8,-.64,0,0,-1.78),(247,0,-6.67,-.07,0,0,-1.58),(279,0,-7.31,1.41,0,0,-.65),(306,0,-7.05,.77,0,0,-1),(335,0,-6.13,-.42,0,0,-1.64),(380,-.55,-5.48,-.84,-.38,0,-2.04),(430,1,-6.86,.4,.42,0,-1.42),(492,.51,-7.56,1.22,-.2,0,-.96),(558,3.3,-9.26,2.56,.5,0,-.97),(610,5.13,-9,2.87,1,0,-1.01),(675,-4.22,-7.33,1.78,-1.46,0,-1.31),(729,0,-7.31,1,0,0,-1.19),(764,0,-6.1,1.65,0,0,-1.17),(811,3.41,-7.62,3.33,.7,0,-.77),(847,2.15,-6.21,1.58,.7,0,-.55),(899,5.21,-5.17,1.86,3.1,1.4,.32)]:
 cam.location=(x,y,z);aim(cam,(u,v,w));cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f)
# Raised garden behind the cutaway. All facade elements remain in the 3D scene.
terrace=group('Garden elevation')
for ob in list(s.objects):
 if ob.type=='MESH' and not ob.parent and ob.location.y>=2.36 and ob.location.z>=0 and not ob.animation_data:
  ob.parent=terrace
  if 2.37<ob.location.y<3.85 and ob.location.z<.56:
   ob.location.z-=1.035;ob.location.y-=1.84
terrace.location.z=1.32
terrace.scale=(1.04,1,1.15)
box(0,6.1,.63,40,7.55,1.27,soil)
box(0,6.1,1.277,40,7.55,.09,blue)
box(0,2.25,.642,22,.15,1.32,blue)
# Ivy and flowers break up the visible retaining edge.
for j in range(530):
 x=R(-5.5,5.5);z=R(.08,.43)
 ball(x,2.13,z,.132,.108,.13,pick([green,pine,pine,grass]))
 if j%6==0:ball(x,2.02,z+.06,.045,.038,.043,pick([yellow,rose,white,red]))
window.location.z+=1.32
# Camera in metres. Frame line positions are in a 150 x 266.667 measurement grid.
def spline(t,rows,col):
 for i,(a,c) in enumerate(zip(rows,rows[1:])):
  if t>c[0]:continue
  u=(t-a[0])/(c[0]-a[0]);p=rows[max(i-1,0)];q=rows[min(i+2,len(rows)-1)]
  m=(c[col]-p[col])/(c[0]-p[0]);n=(q[col]-a[col])/(q[0]-a[0])
  if (c[col]-a[col])*(a[col]-p[col])<=0:m=0
  if (q[col]-c[col])*(c[col]-a[col])<=0:n=0
  return (1-u*u*(3-2*u))*a[col]+u*u*(3-2*u)*c[col]+u*(1-u)*(c[0]-a[0])*((1-u)*m-u*n)
 return rows[-1][col]
# time, distance, height, pitch, grass edge, nominal hat crown, screen x
dolly=[(120,8.55,-1.12,-.047,74,153,75),(134,8.2,-1.41,-.062,66,149,75),
 (144,7.92,-1.55,-.067,56,145,75),(154,7.62,-1.6,-.084,42,139,74),
 (164,7.39,-1.62,-.10,28,135,73),(174,7.25,-1.66,-.107,17,132,72),
 (186,7.18,-1.68,-.109,11,130,72),(195,7.2,-1.68,-.107,11,130,72),
 (204,7.23,-1.65,-.105,15,132,72),(214,7.29,-1.6,-.104,23,135,71),
 (224,7.39,-1.52,-.108,37,141,70),(234,7.55,-1.29,-.13,52,146,70),
 (244,7.82,-1.13,-.158,68,152,70),(254,8.16,-.93,-.19,88,159,71),
 (264,8.55,-.56,-.223,107,168,72),(278,8.76,1.24,-.245,123,175,74)]
# Walk: translate right as the camera retreats, uncovering the shoring.
track=[(425,7.34,.32,-.15,25.8,139,-.58),(438,7.6,.4,-.16,25.15,139,-.84),
 (444,7.76,.83,-.17,24.8,139,-.82),(452,7.92,.94,-.183,24.05,140,-1.06),
 (462,8.25,.9,-.201,22.7,142,-1.23),(474,8.77,1.02,-.225,20.65,144,-.89),
 (484,9.32,1.04,-.234,19,145,-.48),(494,9.84,1.05,-.24,17.6,146,.19),
 (504,10.26,1.08,-.248,16.8,147,.81),(524,10.97,1.71,-.25,16.1,147,1.12)]
for f in [0,103,306,380,558,899]:
 for prop,val in [('shift_y',0),('lens',46)]:key(cam.data,f,prop,val)
for table in [dolly,track]:
 for f in range(table[0][0],table[-1][0]+1):
  D,H,P,A,B,X=[spline(f,table,i) for i in range(1,7)]
  def v(y,z):return -tan(atan2(z-H,D+y)-P)
  crown=v(-.32,-1.98)
  dep=(D-.32)*cos(P)+(-1.98-H)*sin(P)
  if table is dolly:
   F=(B-A)/(crown-v(-1.95,.005))
   cx=(75-X)*dep/F
  else:
   F=dep*A
   cx=X
  key(cam,f,'location',(cx,-D,H))
  key(cam,f,'rotation_euler',(pi/2+P,0,0))
  key(cam.data,f,'lens',F*36/150)
  key(cam.data,f,'shift_y',(B-F*crown-400/3)/150)
os.makedirs('output',exist_ok=True)
s.frame_set(0)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('output/cellar.blend'),compress=True)
if 'stills' in sys.argv:
 for f in [10,153,249,495,674,851]:
  s.frame_set(f);s.render.filepath=os.path.abspath('output/%03d.png'%f);b.ops.render.render(write_still=True)

if 'motion' in sys.argv:
 block=int(sys.argv[-1])
 s.render.use_persistent_data=True
 s.cycles.samples=8;s.cycles.max_bounces=3
 s.render.resolution_x=324;s.render.resolution_y=576
 for f in range([144,174,204,234,444,474][block],[174,204,234,264,474,504][block]):
  s.frame_set(f);s.render.filepath=os.path.abspath('output/%03d.png'%f);b.ops.render.render(write_still=True)
