# Stand-alone cutaway, 1590 <= frame < 1710, 30 Hz. Scene dimensions in m.
import sys,os
from mathutils import Euler,Matrix
exec(compile(open('cellar.py').read(),'cellar.py','exec'))
exec(compile(open('house.py').read(),'house.py','exec'))
parent=None
def local(o):
 return Matrix.Translation(o.location)@o.rotation_euler.to_matrix().to_4x4()
def outline(x,z,w,h,m,t,e,y=.81,r=.009):
 corners=[(x+u*w*.5,y,z+v*h*.5) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]]
 for p,q in zip(corners,corners[1:]):show(rod(p,q,r,m),t,e)
def dot(name,colour,radius,keys):
 l=b.data.lights.new(name,'POINT');o=b.data.objects.new(name,l);s.collection.objects.link(o)
 l.color=colour;l.shadow_soft_size=radius;fade(o,keys)
 return o
# Subtle concrete joints and tie holes visible in the torch cone
slate=mat('37485B',.19,.64);seamM=mat('46454A',.17,.58);ash=mat('9F9A91',rough=.79,grain=19)
for i in range(7):
 x=-5.84+i*.923
 box(x,1.135,-1.944,.918,.035,2.965,ash)
 box(x-.461,1.105,-1.95,.011,.025,2.94,seamM)
 for j in range(4):
  for sign in [-1,1]:
   rod((x+.39*sign,1.11,-.86-.744*j),(x+.39*sign,1.117,-.86-.744*j),.021,iron)
for j in range(15):
 box(-6+j*.415,.86,-.48,.038,1.74,.051,nut)
for zed in [-3.392,-3.33]:
 rod((-6,1,zed),(1,1,zed),.028,iron)
for x in [-3.12,-1.26]:
 for j in range(-4,5):
  box(x,.689,-1.01+.067*j,.665,.018,.012,slate)
 for side in [-1,1]:box(x+.329*side,.69,-1.01,.018,.021,.665,steel)
# Soft cool skylight and a small shoulder kicker
night=[(1590,1),(1670,1),(1689,0)]
lamp_at('Skylight',(-2.4,-1.9,-.85),(-2.63,.9,-2.28),21,(.18,.43,1),3.45,night)
lamp_at('Edge',(-2.06,.52,-.6),(-2.55,-.55,-2.65),12,(.27,.52,1),.68,night)
lamp_at('Face',(-3.45,-2,-1.98),(-2.5,-.5,-2.4),9,(1,.61,.35),1.25,[(1590,1),(1644,.85),(1652,0)])
lamp_at('Evening',(-2,-4,4),(-2,1,1),65,(.22,.48,1),4,night)
for light in list(s.objects):
 if light.type=='LIGHT' and light.name.startswith('Room key'):
  for f0 in [1588,1679]:key(light.data,f0,'energy',1.05)
# Handgrip, ridged collar, reflector, wrist and wrapped fingers
torch=parent=group('Torch')
rubber=mat('1A202D',.21,.67);lensmat=mat('FFF0C4',glow=6)
for lo,hi,r,m in [(-.14,.13,.045,rubber),(.048,.089,.049,steel),(.101,.162,.063,iron),(.15,.175,.067,steel),(.175,.178,.056,lensmat)]:
 rod((0,0,lo),(0,0,hi),r,m)
for j in range(4):
 ball(-.033,-.025,-.06+j*.032,.035,.049,.021,skin)
ball(.01,.032,.024,.051,.03,.031,skin)
parent=None
beam=lamp('Hand beam','SPOT',(-2,0,-2),(-3,1,-1),.025,(1,.75,.45))
beam.data.spot_blend=.72
fade(beam,[(1590,66),(1613,38),(1638,34),(1645,19),(1652,0)])
spill=dot('Lens spill',(1,.65,.34),.115,[(1590,1.5),(1644,1.5),(1652,0)])
# Dissolve out while the wiring diagram takes over
styles={}
for o in list(g.children_recursive)+list(torch.children):
 if o.type!='MESH' or not o.material_slots:continue
 m=o.active_material
 if not m:continue
 if m not in styles:
  mm=m.copy();styles[m]=mm
  nt=mm.node_tree;out=nt.nodes.get('Material Output');sock=out.inputs['Surface']
  mx=nt.nodes.new('ShaderNodeMixShader');clearsh=nt.nodes.new('ShaderNodeBsdfTransparent')
  nt.links.new(sock.links[0].from_socket,mx.inputs[1]);nt.links.new(clearsh.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],sock)
  for f0,val in [(1643,0),(1653,1)]:
   mx.inputs[0].default_value=val;mx.inputs[0].keyframe_insert('default_value',frame=f0)
 o.material_slots[0].link='OBJECT';o.material_slots[0].material=styles[m]
 if o.animation_data or o.parent==torch:off(o,1653)
for f in range(1590,1654):
 # Two full strides and a closing step. Support foot stays planted.
 ph=4*max(0,min(1,(f-1603)/40));j=min(3,int(ph));q=ph-j
 step=.374;d=step*(ph**2*.5 if ph<1 else ph-.5 if ph<3 else 3-(4-ph)**2*.5)
 sway=.036*sin(pi*ph);bend0=.036+.028*cos(2*pi*ph)
 yaw=cue(f,[(1590,-.46),(1595,-.75),(1603,-pi/2),(1644,-pi/2),(1653,-1.9)])
 key(g,f,'location',(-1.97-d,-.54-sway,-3.442-bend0))
 key(g,f,'rotation_euler',(0,0,yaw))
 twist=cue(f,[(1590,-.11),(1600,-.33),(1610,-.53),(1623,-.22),(1632,-.65),(1646,-.39)])
 key(spine,f,'rotation_euler',(.092+.032*cos(pi*ph),.043*sin(pi*ph),twist))
 key(head,f,'rotation_euler',(cue(f,[(1590,-.39),(1606,-.17),(1619,-.25),(1632,-.53),(1645,-.19)]),.046*sin(f*.26),cue(f,[(1590,-.38),(1600,-.15),(1616,-.57),(1626,-.11),(1634,-.33),(1647,-.46)])))
 for k in [-1,1]:
  active=k==(-1 if j%2==0 else 1)
  st=max(0,j-1);en=min(3,j+1)
  dy=d-step*(st+(en-st)*q*q*(3-2*q) if active else j)
  lift=.103*sin(pi*q)**2 if active else 0
  h=hypot(.597-bend0-lift,sway)
  roll=atan2(sway,.597-bend0-lift)
  bend=acos(max(-1,min(1,(dy*dy+h*h-.302**2-.295**2)/(2*.302*.295))))
  theta=atan2(dy,h)-atan2(.295*sin(bend),.302+.295*cos(bend))
  key(hips[k],f,'rotation_euler',(theta,roll,0))
  key(knees[k],f,'rotation_euler',(bend,0,0))
  key(feet[k],f,'rotation_euler',Euler((theta+bend+.16*lift/.103,roll,0)).to_matrix().transposed().to_euler())
 key(arms[1],f,'rotation_euler',(.19-.36*cos(pi*ph),-.18,-.08))
 key(elbows[1],f,'rotation_euler',(-.53-.17*cos(pi*ph),.21,0))
 rise=cue(f,[(1590,.19),(1601,.5),(1615,.28),(1623,.49),(1633,.62),(1645,.29)])
 key(arms[-1],f,'rotation_euler',(-rise,.112,.22))
 key(elbows[-1],f,'rotation_euler',(-1.32-.076*sin(f*.23),-.18,0))
 grip=local(g)@local(spine)@local(arms[-1])@local(elbows[-1])@Vector((0,-.009,-.288))
 aimpoint=Vector((cue(f,[(1590,-4.28),(1600,-3.94),(1610,-3.43),(1620,-3.94),(1630,-2.9),(1640,-3.41),(1653,-4.33)]),1.13,cue(f,[(1590,-1.5),(1599,-1.29),(1615,-2.04),(1632,-1.31),(1642,-1.78),(1650,-2.48)])))
 direction=(aimpoint-grip).normalized()
 key(torch,f,'location',grip);key(torch,f,'rotation_euler',direction.to_track_quat('Z','Y').to_euler())
 key(beam,f,'location',grip+.192*direction);key(beam,f,'rotation_euler',direction.to_track_quat('-Z','Y').to_euler())
 key(beam.data,f,'spot_size',2*atan2(.774,(aimpoint-grip).length-.19))
 key(spill,f,'location',grip+.225*direction)
# Frame the face first and then track along the copper run.
for f in range(1590,1710):
 x=cue(f,[(1590,-1.75),(1603,-2.16),(1623,-2.93),(1641,-3.14),(1653,-3.13),(1689,-2.18),(1709,-1.91)])
 dist=cue(f,[(1590,6.87),(1612,6.43),(1640,6.06),(1656,5.91),(1695,6.43),(1709,6.6)])
 cam.location=(x,-dist,-.79);aim(cam,(x,0,-1.94))
 cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f)
# Electrical panel and luminous linework. Light follows the pulse.
signal=mat('7EFF87',glow=1.55);flux=mat('FFDB52',glow=4);fixture=mat('FFDA8D',glow=4)
bx=-4.79;bz=-1.589
outline(bx,-2.674,.46,.69,signal,1611,1659)
show(box(bx,.949,-2.674,.432,.184,.675,iron,.035),1617)
show(box(bx,.829,-2.674,.276,.08,.404,cream,.04),1622)
show(box(bx,.781,-2.563,.237,.012,.123,slate),1622)
show(box(bx,.761,-2.563,.237,.015,.123,fixture),1649,1661)
for x in [bx-.039,bx+.039]:show(rod((x,.794,-2.33),(x,.794,bz),.009,signal),1611,1660)
show(rod((bx,.94,-2.384),(bx,.94,bz),.036,rubber),1618)
for i in range(22):
 x=bx+.267*i;t=1612-i//2
 for dz in [-.06,.06]:show(rod((x,.805,bz+dz),(x+.267,.805,bz+dz),.011,signal),t,1656+i)
 show(box(x+.132,.948,bz,.268,.071,.081,rubber),t+5)
 if i%2==0:
  show(box(x,.891,bz,.036,.07,.135,brass),t+6)
  outline(x,bz,.056,.143,signal,t+1,1656+i)
for i,x in enumerate([-4.05,-2.5,-.95,.6]):
 t=1647+5*i;on=1672+4*i
 show(box(x,.883,bz,.284,.167,.193,iron,.046),1616)
 outline(x,bz,.29,.202,signal,1612,1657+5*i)
 show(box(x,.859,bz-.08,.27,.119,.398,iron,.065),t)
 show(ball(x,.744,bz-.104,.095,.092,.171,fixture),on)
 outline(x,bz-.091,.286,.452,signal,t,on,.619,.011)
 for z0 in [-.255,-.05,.074]:
  show(rod((x-.144,.629,bz+z0),(x+.144,.629,bz+z0),.012,brass),t)
 for xx in [-.12,-.064,.064,.12]:
  show(rod((x+xx,.635,bz-.267),(x+xx,.635,bz+.072),.009,iron),t)
 lamp_at('Wall wash',(x,.56,bz-.09),(x,1.1,-1.88),17,(1,.57,.21),.44,[(on-2,0),(on+3,1)])
 lamp_at('Pool',(x,.49,bz-.13),(x,.22,-3.46),21,(1,.64,.29),.42,[(on-2,0),(on+3,1)])
for index in range(2):
 pulse=dot('Charge',(1,.68,.056),.16,[(1648+index*6,0),(1652+index*6,6),(1677+index*6,6),(1679+index*6,0)])
 for f in range(1650,1678):
  for j in range(6):
   d=(f-1650)*.235-j*.106
   if d<0:continue
   x=bx+max(0,d-.8);z=bz+min(0,d-.8)
   if not j:key(pulse,f+index*6,'location',(x,.585,z))
   shift=(.115,0,0) if d>=.8 else (0,0,.115)
   p=Vector((x,.705,z))
   show(rod(p,p+Vector(shift),.019+.002*(5-j),flux),f+index*6,f+index*6+1)
   if j==0:
    offset=Vector((0,0,.059) if d>=.8 else (.059,0,0))
    for side in [-1,1]:show(rod(p+side*offset,p+Vector(shift),.019,flux),f+index*6,f+index*6+1)
s.render.use_persistent_data=True
s.cycles.samples=9
s.cycles.max_bounces=3
s.cycles.transparent_max_bounces=8
s.render.resolution_x=576;s.render.resolution_y=1024
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=12
if 'save_project' in sys.argv:
 s.frame_start=1590;s.frame_end=1709;s.frame_set(1628)
 b.ops.wm.save_as_mainfile(filepath=os.path.abspath('output/wire.blend'),compress=True)
for f in range(*map(int,sys.argv[-2:])):
 s.frame_set(f);s.render.filepath=os.path.abspath('output/%04d.png'%f)
 b.ops.render.render(write_still=True)
