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
def finish(m):
 o=b.context.object;o.data.materials.append(m);return o
def box(x,y,z,w,d,h,m,r=.015):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=finish(m);o.dimensions=(w,d,h)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  a=o.modifiers.new('Soft edges','BEVEL');a.width=r;a.segments=3;a.harden_normals=True
 return o
def ball(x,y,z,w,d,h,m):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=(x,y,z))
 o=finish(m);o.scale=(w,d,h)
 for f in o.data.polygons:f.use_smooth=True
 return o
def rod(a,c,r,m,top=None):
 v=Vector(c)-Vector(a)
 b.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=r if top is None else top,depth=v.length,location=(Vector(a)+Vector(c))/2)
 o=finish(m);o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
 q=o.modifiers.new('Rolled rim','BEVEL');q.width=min(.009,r*.22);q.segments=3
 return o
def line(points,r,m):
 d=b.data.curves.new('Spline','CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=3
 a=d.splines.new('POLY');a.points.add(len(points)-1)
 for p,v in zip(a.points,points):p.co=(*v,1)
 o=b.data.objects.new('Trim',d);s.collection.objects.link(o);d.materials.append(m);return o
def ring(x,y,z,r,t,m):
 return line([(x+r*cos(i*pi/32),y+r*sin(i*pi/32),z) for i in range(65)],t,m)
for j in range(20):box(0,1.9-j*.32,-.07,9,.317,.14,oak)
for j in range(24):
 z=.1+.2*j
 for x,w in [(-2.66,3.9),(2.66,3.9)] if 5<=j<14 else [(0,9.2)]:box(x,1.84,z,w,.18,.198,oak)
box(0,2.4,1.9,2,.05,2.1,sky)
for x in [-.71,0,.71]:box(x,1.7,1.9,.075,.14,1.86,cream)
for z in [1,2.25,2.8]:box(0,1.67,z,1.57,.2,.08,cream)
for j in range(12):
 x=random.uniform(-.9,.9);rod((x,2.14,.7),(x,2.14,random.uniform(1.5,2.45)),.32,green,.001)
for x in [-2.1,1.88]:
 box(x,1.4,.42,2.52,.64,.84,blue);box(x,1.38,.88,2.6,.74,.09,nut)
 for k in range(4):
  u=x-.94+k*.63;box(u,1.05,.44,.61,.05,.72,blue);box(u,1.01,.44,.52,.04,.61,blue);ball(u,.95,.67,.045,.045,.045,brass)
 for z in [1.56,2.25,2.92]:
  box(x,1.51,z,2.48,.42,.07,nut)
  for k in range(8):
   u=x-1.04+k*.3;h=random.uniform(.15,.33)
   rod((u,1.48,z+.04),(u,1.48,z+h),.107,random.choice([cream,blue,red,iron]),.09)
   rod((u,1.48,z+h),(u,1.48,z+h+.042),.1,brass)
   box(u,1.38,z+h*.58,.115,.012,.067,cream)
for x in [-.54,.51]:
 rod((x,1.54,1.04),(x,1.54,1.25),.09,red,.13)
 for j in range(12):
  a=j*2.4;ball(x+.1*cos(a),1.54+.1*sin(a),1.29+j*.009,.05,.04,.14,green).rotation_euler.y=cos(a)
for x in [-1.55,1.55]:
 rod((x,.3,2.8),(x,.3,4),.012,iron);rod((x,.3,2.67),(x,.3,2.85),.26,blue,.07);ring(x,.3,2.67,.254,.012,brass);ball(x,.3,2.65,.087,.087,.09,glow)
# workbench
box(0,-.34,.78,4.5,.81,.12,oak,.04)
for x in [-2,-.45,2,.45]:box(x,-.35,.36,.13,.65,.72,nut)
box(-.86,-.38,.93,.86,.64,.18,blue,.045)
for x in [-1.09,-.86,-.63]:rod((x,-.69,.93),(x,-.76,.93),.052,brass)
ring(-.86,-.38,1.04,.22,.025,glow)
line([(-.86+.15*cos(i*.19),-.38+.15*sin(i*.19),1.04+i*.0013) for i in range(165)],.022,brass)
rod((-.86,-.38,1.26),(-.86,-.38,1.37),.235,iron,.31);ring(-.86,-.38,1.37,.306,.009,brass)
rod((-1.12,-.38,1.33),(-1.6,-.38,1.43),.04,nut)
ball(-.86,-.38,1.375,.25,.25,.017,cake)
# Lida
X=-1.29
for k in [-1,1]:
 x=X+k*.115
 rod((x,.16,.12),(x,.16,.89),.085,blue,.12);ball(x,.085,.09,.11,.2,.1,nut)
ball(X,.16,1.15,.24,.17,.37,red)
ball(X,.15,.948,.252,.195,.28,blue)
box(X,-.015,1.14,.36,.05,.31,blue,.04)
for k in [-1,1]:
 x=X+.14*k;box(x,.006,1.34,.054,.074,.26,blue)
 ball(x,-.053,1.253,.026,.016,.026,brass)
 a=(X+.205*k,.12,1.35);c=(X+.34*k,-.033,1.15);e=(-1.56,-.35,1.44) if k<0 else (-.8,-.09,1.32)
 for u,v in [(a,c),(c,e)]:rod(u,v,.084,red)
 for u in [a,c]:ball(*u,.085,.085,.085,red)
 ball(*e,.075,.087,.086,skin)
rod((X,.16,1.35),(X,.16,1.61),.1,skin)
ball(X,.18,1.77,.32,.286,.345,hair)
ball(X,.072,1.745,.29,.255,.29,skin)
for k in [-1,1]:
 x=X+.112*k
 ball(x,-.163,1.726,.028,.021,.049,eye);ball(x+.009,-.183,1.746,.008,.006,.009,cream)
 ball(x+.054*k,-.136,1.65,.045,.01,.02,pink)
 line([(x+.04*t,-.161,1.81+.015*(1-t*t)) for t in [-1,-.5,0,.5,1]],.01,hair)
 ball(X+k*.284,.046,1.702,.043,.057,.061,skin)
ball(X,-.184,1.681,.031,.023,.024,skin)
line([(X+.04*t,-.154,1.605+.014*t*t) for t in [-1,-.5,0,.5,1]],.006,eye)
for j in range(7):
 x=X+(j-3)*.074;ball(x,-.072,1.959-.009*(j-3)**2,.086,.105,.119,hair).rotation_euler.y=.56
for j in range(11):
 ball(X-.29-.02*j+.028*(-1)**j,.205,1.78-.077*j,.105-j*.004,.096,.089,hair)
ball(X-.46,.21,1.01,.086,.09,.04,red)
# shelf and Ponchik
box(1.34,-.06,1.49,1.68,.88,.09,nut)
for x in [.65,2.03]:rod((x,.23,.84),(x,.23,1.48),.038,brass)
ball(1.57,-.01,1.91,.399,.293,.397,fur);ball(1.57,-.208,1.88,.29,.114,.286,cream)
ball(1.57,-.055,2.27,.358,.292,.285,fur)
for k in [-1,1]:
 x=1.57+k*.217
 rod((x,-.05,2.405),(x+.054*k,-.05,2.68),.132,fur,.016)
 rod((x,-.129,2.425),(x+.05*k,-.094,2.635),.079,pink,.006)
 ball(1.57+k*.129,-.323,2.29,.047,.034,.059,eye)
 ball(1.57+k*.129,-.353,2.31,.012,.008,.013,cream)
 ball(1.57+k*.064,-.326,2.187,.077,.046,.061,cream)
 ball(x,-.216,1.616,.104,.133,.082,cream)
 for j in range(3):line([(1.57+.094*k,-.357,2.18),(1.57+.36*k,-.375,2.16+.05*j)],.003,eye)
ball(1.57,-.377,2.224,.032,.022,.022,pink)
for j in range(3):ball(1.57+.071*(j-1),-.269,2.447,.021,.017,.055,fur)
for k in [-1,1]:
 ball(1.57+k*.23,-.261,1.91,.087,.096,.173,fur).rotation_euler.y=-k*.31
 ball(1.57+k*.18,-.319,1.785,.088,.087,.083,cream)
for j in range(18):box(0,1.7-j*.34,3.51,10,.337,.12,oak)
for x in [-3,-1.55,0,1.55,3]:box(x,0,3.366,.16,5,.18,nut)
for z in [3.05,3.17]:box(0,1.57,z,9,.23,.098,nut)
for j in range(10):
 u=-.95+.21*j
 line([(u,1.48,3.04),(u,1.48,2.92+.07*cos(j*.67))],.005,iron)
 ball(u,1.48,2.92+.07*cos(j*.67),.032,.032,.043,glow)
for j in range(9):
 u=-.57+j*.14
 for side in [-1,1]:
  box(side*.635+.04*sin(j),1.56,2.55,.12,.095,.58,red,.04)
 ball(u,1.56,2.71,.102,.062,.11,red)
for x in [-1.96,1.8]:
 rod((x,-.48,.84),(x,-.48,1.04),.083,cream,.1)
 ring(x,-.48,1.04,.1,.009,blue)
for j in range(5):
 ball(-.04+.055*j,-.55,.905,.053,.049,.062,red if j%2 else green)
box(X,-.051,1.114,.18,.017,.108,blue)
for j in range(9):ball(X-.08+.02*j,-.065,1.15,.005,.005,.005,cream)
line([(1.76+.34*sin(t/30),.07,1.61+.007*t) for t in range(70)],.059,fur)
for x,y,z in [(1.035,-.295,1.55),(.62,-.38,.86)]:
 rod((x,y,z),(x,y,z+.034),.163,cream,.199);ring(x,y,z+.034,.19,.006,brass)
 for j in range(3):ball(x,y,z+.052+.024*j,.145,.147,.017,cake)
# delivery chute
glass=mat('A4F6DF');p=glass.node_tree.nodes.get('Principled BSDF');p.inputs['Alpha'].default_value=.14
start=set(s.objects)
path=[(-.86,-.38,1.46),(-.86,-.38,1.8),(-.81,-.38,1.98),(-.7,-.38,2.09),(-.51,-.38,2.14),(.4,-.38,2.14),(.54,-.38,2.08),(.62,-.38,1.94),(.62,-.38,1.16)]
def smooth(path):
 for _ in range(3):
  path=[path[0]]+[tuple(a[i]*t+c[i]*(1-t) for i in range(3)) for a,c in zip(path,path[1:]) for t in (.75,.25)]+[path[-1]]
 return path
line(smooth(path),.185,glass)
for k in [0,1,4,5,7,8]:
 x,y,z=path[k];r=ring(0,0,0,.185,.017,brass);r.location=(x,y,z)
 if k in [4,5]:r.rotation_euler.y=pi/2
line(smooth([(.38,-.38,2.14),(.83,-.38,2.14),(.98,-.38,2.03),(1,-.38,1.87)]),.167,glass)
rod((.44,-.52,2.12),(.44,-.62,2.12),.106,brass);rod((.44,-.64,2.12),(.66,-.64,2.31),.022,iron);ball(.66,-.64,2.31,.063,.063,.063,red)
for o in set(s.objects)-start:
 o.hide_render=True;o.keyframe_insert('hide_render',frame=209)
 o.hide_render=False;o.keyframe_insert('hide_render',frame=260)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,target,power,size,color in [((-3,-3,4),(-1,0,1),310,2,(1,.72,.47)),((2,-2,3),(1,0,1),110,2,(1,.86,.71)),((0,1.42,2),(0,0,1),160,1.3,(.5,.75,1))]:
 b.ops.object.light_add(type='AREA',location=pos);l=b.context.object;l.data.energy=power;l.data.size=size;l.data.color=color;aim(l,target)
for x in [-1.55,1.55]:
 b.ops.object.light_add(type='POINT',location=(x,.3,2.51));l=b.context.object;l.data.energy=35;l.data.color=(1,.5,.21);l.data.shadow_soft_size=.16
b.ops.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.sensor_fit='HORIZONTAL';cam.data.lens=42
for f,pos,target in [(47,(-.53,-2.21,2.04),(-1.16,-.1,1.37)),(291,(.1,-5.13,2.55),(.12,0,1.53)),(572,(1.09,-2.18,2.64),(1.25,-.14,2.03))]:
 cam.location=pos;aim(cam,target);cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f)
os.makedirs('output',exist_ok=True)
for f in (47,291,572):
 s.frame_set(f)
 print('CHECK',f,len(s.objects),cam.location[:])
 if 'stills' in sys.argv:
  s.render.filepath=os.path.abspath('output/%03d.png'%f)
  b.ops.render.render(write_still=True)
s.frame_set(47)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('output/kitchen.blend'))
