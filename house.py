# Cutaway after the initial pour, frames 900 onwards
s.frame_end=3756
s.frame_set(899)
initial_objects=set(s.objects)
parent=None
random.seed(71)
def show(o,start,end=3800):
 key(o,start-1,'hide_render',True);key(o,start,'hide_render',False)
 if end<3800:key(o,end-1,'hide_render',False);key(o,end,'hide_render',True)
 return o
def off(o,t):
 key(o,t-1,'hide_render',False);key(o,t,'hide_render',True)
for obj in bay.children_recursive:
 if obj.type=='MESH' and not obj.hide_render:off(obj,900)
for obj in list(s.objects):
 if obj.name.startswith('Verge') and not obj.hide_render:off(obj,900)
def cast(root,windows):
 for o in root.children_recursive:
  if o.type=='MESH' and o.animation_data:
   for start,end in windows:show(o,start,end)
cast(g,[(1046,1171),(1334,1448),(1568,1678),(2366,2614),(3339,3489)])
cast(gr,[(900,962),(3210,3350),(3542,3630)])
for part in [g,gr,spine,head,*hips.values(),*knees.values(),*feet.values(),*arms.values(),*elbows.values()]:
 for prop in ['location','rotation_euler']:key(part,899,prop,getattr(part,prop)[:])
for f in range(900,3757):
 if not any(lo-2<=f<=hi+2 for lo,hi in [(1046,1171),(1334,1448),(1568,1678),(2366,2614),(3339,3489)]):continue
 x,y,z=-.6,-.32,-3.64
 walk=0;turn=0
 if f<1172:
  x=min(-.2,-2.86+(f-1046)*.064);walk=1 if f<1087 else 0;turn=1.55*cue(f,[(1046,1),(1080,1),(1091,0)])
 elif f<1450:x=-4.13;z=-3.5
 elif f<1680:
  x=min(-2.4,-4.55+max(0,f-1610)*.049);walk=int(1610<=f<1654);turn=1.34*walk;z=-3.5
 elif f<2700:x=-1.55;y=.05;z=-3.76+.018*sin(.17*f)
 else:x=4.14+.05*sin(f*.16);y=-.36;z=-4.03+.04*sin(.15*f);turn=1.29
 if f<1172 or 1566<=f<1680:
  # Each foot rests in world space until the next swing.
  first=f<1172
  start,frames,x0,L,floor=(1046,54,-2.40,2.20,-3.635) if first else (1604,54,-4.55,2.15,-3.439)
  u=max(0,min(1,(f-start)/frames))
  n=6
  step=L/(n-1)
  phase=n*u
  d=step*(phase-.5) if 1<=phase<=n-1 else step*(phase**2/2 if phase<1 else n-1-(n-phase)**2/2)
  x=x0+d
  turn=pi/2*cue(f,[(start-12,0),(start,1),(start+frames,1),(start+frames+13,0)])
  chill=cue(f,[(1096,0),(1107,.35),(1117,1),(1171,1)]) if first else 0
  offsets={}
  for k in [-1,1]:
   j=int(phase)
   if j==n:j=n-1
   q=phase-j
   active=k==(-1 if j%2==0 else 1)
   w=q*q*q*(10+q*(-15+6*q))
   left=max(0,j-1)
   target=step*(left+(min(n-1,j+1)-left)*w if active else j)
   offsets[k]=(d-target,.097*sin(pi*q)**2 if active else 0)
  sway=sin(pi*phase); pulse=sin(2*pi*phase)
  dip=max(.023+.017*cos(pi*phase*2)+.035*chill,.601-sqrt(.594**2-min(.55,max(abs(v[0]) for v in offsets.values()))**2))
  shiver=chill*sin(.97*f)
  key(g,f,'location',(x,y+.038*sway,floor-.003-dip))
  key(g,f,'rotation_euler',(0,0,turn))
  key(spine,f,'rotation_euler',(.085+.142*chill+.018*pulse,.058*sway+.018*shiver,.108*cos(pi*phase)-.108+.025*shiver))
  key(head,f,'rotation_euler',(-.12+.27*chill+.024*shiver,-.032*sway,-.24*cue(f,[(start+30,0),(start+41,1),(start+54,0)])))
  for k,(dy,lift) in offsets.items():
   from mathutils import Euler
   roll=atan2(.038*sway,.597-dip-lift)
   h=hypot(.597-dip-lift,.038*sway)
   bend=acos(max(-1,min(1,(dy*dy+h*h-.302**2-.295**2)/(2*.302*.295))))
   theta=atan2(dy,h)-atan2(.295*sin(bend),.302+.295*cos(bend))
   key(hips[k],f,'rotation_euler',(theta,roll,0))
   key(knees[k],f,'rotation_euler',(bend,0,0))
   key(feet[k],f,'rotation_euler',Euler((theta+bend+.14*lift/.097,roll,0)).to_matrix().transposed().to_euler())
   hug=cue(f-k*2,[(1097,0),(1108,.5),(1117,1)]) if first else 0
   key(arms[k],f,'rotation_euler',(.13-1.47*dy-.93*hug+.04*shiver,-k*(.14+.13*hug),-k*.51*hug))
   key(elbows[k],f,'rotation_euler',(-.33-.45*abs(dy)-1.2*hug,k*1.23*hug,0))
  continue
 ph=f*.334
 key(g,f,'location',(x,y,z+.025*walk*cos(2*ph)))
 key(g,f,'rotation_euler',(0,0,turn))
 chill=cue(f,[(900,0),(1100,0),(1118,1),(1170,1),(1190,0)])
 key(spine,f,'rotation_euler',(.13*chill,.027*sin(.18*f),.061*sin(.22*f)))
 key(head,f,'rotation_euler',(-.14+.135*sin(f*.131),0,.26*sin(f*.096)))
 for k in [-1,1]:
  swing=k*walk*sin(ph)
  key(hips[k],f,'rotation_euler',(.41*swing-.13,0,0))
  key(knees[k],f,'rotation_euler',(.19+.37*max(0,-swing),0,0))
  key(feet[k],f,'rotation_euler',(-.28*swing,0,0))
  key(arms[k],f,'rotation_euler',(-.37*swing-.5*chill+.06*sin(f*.18),-k*(.14+.57*(f>3300)),0))
  key(elbows[k],f,'rotation_euler',(-.22-1.22*chill,k*.85*chill,0))
move(gr,(900,2.9,1.97,0),(954,3.42,1.9,0),(3210,1.6,1.8,0),(3303,4.77,1.69,0),(3350,5.2,1.7,0),(3542,-2.5,.1,0),(3605,-4.65,-.44,0))
for t,v in [(900,-.8),(962,-1.1),(3210,1.47),(3282,1.28),(3320,-.83),(3542,-1.28),(3610,-2.78)]:key(gr,t,'rotation_euler',(0,0,v))
for o in gr.children:
 if o.type=='MESH' and o.location.z<.2:
  for f in list(range(3210,3304,4))+list(range(3542,3610,4)):
   key(o,f,'location',(o.location.x,-.05+.14*sin(f*.27)*(1 if o.location.x>0 else -1),.1+.06*abs(sin(.27*f))))
# Set assembly cues
con=mat('A39688',grain=17);cedar=mat('D38950',grain=4);steel=mat('647584',.72,.24)
moss=mat('56723B',grain=23);ivory=mat('EBD2A0',grain=14);tile=mat('E9DCC5',rough=.26)
aqua=mat('53D2FF',glow=2);heat=mat('F34A12',glow=2);hot=mat('FF9F4B',glow=4)
pewter=mat('556064',.52,.39);clear=mat('9CDAD9',.01,.14)
clear.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.19
def addprop(name,x,y,z,t,end=3800,ghost=None):
 global parent
 parent=group(name,x,y,z)
 if t>900:
  key(parent,t-1,'scale',(.00001,)*3);key(parent,t,'scale',(1,)*3)
  if name not in ('Garden can','Cottage finish','Partition','Exit shaft','Screen','Seascape'):
   frames=7 if name in ('Kitchen','Shower','Icebox','Sauna','Shed') else 12
   for j in range(frames+5):
    rise=4.905*(frames**2-j**2)/900 if j<=frames else .00545*(j-frames)*(4-j+frames)
    key(parent,t+j,'location',(x,y,z+rise))
 if end<3800:
  key(parent,end-1,'scale',(1,1,1));key(parent,end,'scale',(.00001,)*3)
 if ghost:
  h=box(0,0,ghost[2]/2,*ghost,neon)
  show(h,t,t+17)
 return parent
def close():
 global parent
 parent=None
def pipe(pts,r,m,t):
 for j,(u,v) in enumerate(zip(pts,pts[1:])):
  f=t+j*4
  o=rod(u,v,r,m);center=Vector(o.location);size=o.scale[:]
  key(o,f-1,'scale',(r,r,.00001));key(o,f+6,'scale',size)
  move(o,(f-1,*u),(f+6,*center))
  show(o,f);show(ball(*u,r*1.12,r*1.12,r*1.12,m),f)
def lamp_at(name,pos,target,power,color,size,keys):
 l=b.data.lights.new(name,'AREA');o=b.data.objects.new(name,l);s.collection.objects.link(o);o.location=pos;aim(o,target)
 l.color=color;l.size=size
 for t,v in keys:key(l,t,'energy',power*v)
 return o
def fan(x,y,z,r,t):
 show(box(x,y+.065,z,r*2.28,.14,r*2.28,steel,.05),t)
 show(rod((x,y,z),(x,y-.04,z),r,iron),t)
 for j in range(5):
  p=ball(x,y-.066,z,r*.92,.02,r*.089,cream)
  show(p,t)
  for a0 in range(t,3757,15):key(p,a0,'rotation_euler',(0,j*pi/5+(a0-t)*.09,0))
 show(ball(x,y-.104,z,r*.188,.034,r*.188,brass),t)
# concrete shell
for k in [-1,1]:
 box(k*12.48,-.2,-2,12,3.5,3.93,soil)
 box(k*12.48,-.2,-.035,12,3.5,.07,grass)
 box(k*6.31,-.2,-2,.3,3.5,3.63,con)
for j in range(14):
 x=-6.04+j*.929
 box(x,-.2,-3.74,.927,3.5,.21,con)
 box(x,1.31,-2,.925,.3,3.54,con)
 box(x,-.2,-.183,.925,3.5,.3,con)
 for h in range(5):
  rod((x-.362+.18*h,-1.964,-.181),(x-.362+.18*h,-1.946,-.181),.062,iron)
 for z in [-.59,-1.55,-2.5,-3.41]:
  box(x-.45,1.14,z,.13,.041,.085,steel)
  for d in [-.04,.04]:ball(x-.45+d,1.107,z,.014,.012,.014,iron)
 show(box(x,-.2,-.014,.926,3.5,.046,grass),900,1302)
for j in range(85):
 x=R(2.8,6.94);y=R(-1.4,1.33);t=random.randint(896,965)
 o=ball(x,y,1,.016,.015,.054,aqua);move(o,(t,3.1,1.58,.92),(t+7,x,y,1.15),(t+17,x,y,0));show(o,t,t+18)
for j in range(35):
 x=R(1.4,6.67);y=R(-1.88,1.25);show(chip(x,-1.97,-3.88,R(.04,.125)),970)
for j in range(15):
 x=6.24-j*.847
 show(box(x,-.24,-3.876,.84,3.37,.067,iron),982+j*4)
 show(box(x,-.24,-3.874,.845,3.42,.102,neon),978+j*4,997+j*4)
show(box(6.49,-.2,-2,.071,3.5,3.8,iron),966)
show(box(6.53,-.2,-2,.086,3.54,3.86,neon),960,1008)
pipe([(6.58,0,.13),(6.58,0,-3.92),(-5.5,0,-3.92)],.089,steel,967)
for j in range(49):
 x=6.5-j*.253;show(rod((x,-1.88,-3.91),(x+.242,-1.88,-3.91),.087,oak),1003+j)
for j in range(16):
 x=-5.99+j*.8;t=1166+j*2
 for y,z,d,h in [(1.134,-1.97,.09,3.21),(-.2,-.374,3.28,.076),(-.2,-3.58,3.45,.074)]:
  show(box(x,y,z,.799,d,h,ivory),t,1350)
  show(box(x,y-.05,z,.798,d+.03,h+.03,neon),t-4,t+11)
 pipe([(x-.34,-1.76,-3.518),(x-.34,.84,-3.518),(x+.31,.84,-3.518),(x+.31,-1.76,-3.518),(x+.46,-1.76,-3.518)],.029,heat,1240+j*3)
for j in range(15):
 y=1.04-j*.207
 show(box(0,y,-3.499,12.31,.206,.12,cedar),1293+j)
for i in range(29):
 x=-6+i*.43;show(box(x,-.24,-.414,.065,3.32,.144,nut),1330)
for x in [-5.75,-4.92]:
 show(rod((x,-.66,-3.46),(x,-.66,.17),.049,bark),1294)
for j in range(13):show(rod((-5.75,-.66,-3.22+j*.272),(-4.92,-.66,-3.22+j*.272),.042,oak),1294)
lid=box(-5.34,-.65,.06,1.18,1.38,.096,oak,.04)
show(lid,1299)
for t,angle in [(1300,-1.36),(1323,-1.36),(1346,0),(3582,0),(3608,-1.29)]:
 key(lid,t,'rotation_euler',(angle,0,0));key(lid,t,'location',(-5.34,.04-.69*cos(angle),.06-.69*sin(angle)))
# air, lighting, backup power, plumbing
for x,t,r in [(-3.12,1418,.34),(-1.26,1450,.34),(3.15,2920,.294)]:
 fan(x,.805,-1.01,r,t)
 pipe([(x,.95,-1),(x,.95,-.54),(5.5,.95,-.54),(5.5,.95,.74)],.086,steel,t+1)
for j in range(2):
 x=5.4+j*.32;show(rod((x,.5,-.45),(x,.5,.87),.106,steel),1500+j*6)
 show(rod((x,.5,.86),(x,.5,.972),.174,iron),1508+j*6)
 for h in range(22):
  t=1511+j*5+h*2;o=ball(x,.5,1,.041,.041,.093,aqua if j==0 else heat)
  show(o,t,t+12);move(o,(t,x,.5,.87),(t+12,x+(.29 if j else -.53),.5,1.62))
for i in range(0 if 'wire.py' in sys.argv else 23):
 show(box(-6+i*.55,.947,-.738,.55,.038,.031,iron),1620+i)
 show(box(-6+i*.55,.929,-.738,.55,.04,.047,neon),1615+i,1644+i)
for i in range(0 if 'wire.py' in sys.argv else 8):
 x=-5.45+i*1.55
 show(box(x,.94,-1.276,.31,.178,.42,iron,.061),1667)
 show(box(x,.838,-1.276,.251,.116,.353,hot,.152),1682,1724)
 show(box(x,.838,-1.276,.251,.116,.353,hot,.152),1803,2180)
 for z in [-1.43,-1.15]:show(box(x,.767,z,.293,.095,.022,brass),1667)
addprop('Backup',-3.98,.53,-3.44,1764,2180,(1.1,.71,1.51))
for j in range(3):
 box(0,0,.257+j*.456,1,.594,.419,iron,.069)
 box(.126,-.306,.259+j*.456,.23,.032,.11,green)
 for i in range(5):box(-.355+i*.053,-.31,.259+j*.456,.021,.04,.227,steel)
close()
for x in [-2.95,-2.38]:
 addprop('Tank',x,.63,-3.43,1893,2180,(.56,.59,1.64))
 rod((0,0,.13),(0,0,1.37),.27,blue);ball(0,0,1.39,.267,.27,.18,blue)
 for z in [.2,.75,1.3]:rod((0,0,z),(0,0,z+.028),.285,brass)
 close()
addprop('Heater',-1.45,.623,-3.43,1932,2180,(.78,.73,2.03))
rod((0,0,.21),(0,0,1.65),.367,cream);ball(0,0,1.65,.361,.369,.18,cream)
rod((0,-.36,1.22),(0,-.39,1.22),.128,iron);ball(0,-.399,1.22,.08,.015,.08,hot)
close()
addprop('Shower',.24,.29,-3.437,1846,2180,(1.39,1.33,2.49))
box(0,0,.077,1.42,1.36,.15,white,.051)
for k in [-1,1]:
 box(.67*k,0,1.25,.024,1.3,2.35,clear)
 for y in [-.63,.63]:rod((.67*k,y,.12),(.67*k,y,2.38),.022,steel)
box(0,-.65,1.24,1.32,.014,2.2,clear)
rod((0,.52,.45),(0,.52,2.19),.028,steel);rod((0,.52,2.18),(0,0,2.18),.034,steel);rod((0,0,2.11),(0,0,2.19),.183,steel)
close()
for j in range(24):
 x=R(.1,.4);y=R(.16,.46);t=random.randint(1960,2012)
 show(move(ball(x,y,-1.33,.009,.01,.089,aqua),(t,x,y,-1.33),(t+14,x,y,-3.22)),t,t+14)
addprop('Pump',1.97,.5,-3.43,2097,2180,(1.08,.82,.98))
box(0,0,.372,1.01,.707,.724,blue,.089)
rod((0,-.32,.4),(0,-.48,.4),.29,iron)
for j in range(6):box(0,-.492,.41,.495,.03,.038,brass).rotation_euler.y=j*pi/6
close()
for j,(x,m) in enumerate([(-2.84,aqua),(-1.4,red),(1.97,steel)]):
 pipe([(x,.55,-2.2),(x,.55,-.85-j*.23),(.3,.67,-.85-j*.23),(.3,.67,-2.44)],.031,m,1930+j*72)
pipe([(.23,-.46,-3.34),(1.99,-.46,-3.34),(1.99,.4,-2.86),(2.67,.4,-2.86),(2.67,.4,-.47)],.061,steel,2014)
# Animated illumination
level=[(899,0),(900,1),(1319,1),(1358,.095),(1415,.095),(1450,.78),(1545,.77),(1577,.035),(1679,.035),(1685,.57),(1721,.57),(1726,.035),(1800,.035),(1807,.55),(2180,.64),(2379,.64),(2401,.042),(2546,.039),(2578,.61),(3756,.6)]
for oldlight in list(s.objects):
 if oldlight.type=='LIGHT' and oldlight!=sun and oldlight!=window:
  off(oldlight,900) if not oldlight.hide_render else None
for i in range(4):
 x=-4.65+i*3.1
 lamp_at('Room key',(x-.77,-2.47,-.79),(x,.5,-2.53),124,(1,.757,.52),1.44,level)
 lamp_at('Practical',(x,.14,-.641),(x,.44,-3.4),77,(1,.55,.24),1.1,[(899,0),(1681,0),(1685,1),(1721,1),(1728,0),(1800,0),(1806,1),(2381,1),(2400,.018),(2562,.018),(2577,1)])
for t,w in [(899,5),(1344,5),(1360,1.2),(1410,1.3),(1435,4.8),(1556,4.8),(1580,.18),(1679,.18),(1688,4.4),(1722,4.4),(1726,.18),(1801,.18),(1806,4.8),(2380,4.8),(2402,.34),(2565,.34),(2576,5)]:
 key(sun.data,t,'energy',w);key(window.data,t,'energy',w*31)
# tracking shots: time, centre x, target z, dolly distance, crane z, orbit offset
shots=[(899,3.1,.32,5.17,1.86,2.11),(921,3.47,.16,6.08,2.09,1.3),(956,5.79,-.92,6.6,1.31,.58),(991,6.15,-1.58,6.53,.21,.02),(1020,3.61,-2.48,6.06,-.5,0),(1052,-.66,-1.9,6.87,-.14,0),(1091,-.25,-2.19,5.53,-.93,0),(1130,-.19,-2.41,4.47,-1.1,0),(1162,-.35,-2.11,5.12,-.92,-.11),(1199,-1.75,-1.43,7.69,.55,-.81),(1236,-1,-1.92,7.12,1.45,.25),(1273,.48,-2.41,6.65,2.05,1.1),(1298,.17,-2.24,6.8,2.1,.5),(1326,-5.21,-.26,5.96,3.48,-.28),(1363,-4.33,-1.59,6.62,1.14,.37),(1400,-4.14,-1.92,5.59,-.03,.41),(1438,-3.12,-1.57,6.56,-.31,.02),(1472,-2.17,-1.49,5.36,-.67,0),(1497,1.9,-.69,7.08,1.56,.54),(1529,5.51,.26,4.97,2.22,1.12),(1554,5.53,.42,4.57,2.1,1.2),(1597,-2.91,-1.54,6.54,.41,0),(1625,-3.97,-1.8,6.14,-.06,0),(1661,-3.61,-1.82,5.83,-.24,0),(1698,-2.64,-1.85,6.56,-.76,0),(1739,-3.42,-1.9,5.42,-1.51,0),(1779,-4.01,-2.04,4.72,-1.05,.44),(1811,-3.41,-1.92,5.24,-1.14,.19),(1859,.2,-1.84,5.56,-.91,-.32),(1919,-2.38,-2.1,5.74,-1.29,.07),(1955,-1.39,-2,5.53,-.71,.1),(1995,-.08,-2,5.86,-.76,.3),(2037,.61,-2.12,5.78,-.92,.1),(2076,1.19,-2.59,4.51,-1.68,.05),(2116,2,-2.41,4.32,-1.57,.35),(2156,1.64,-1.82,6.12,-.84,.22),(2180,-.2,-1.16,7.65,.53,.32)]
if 'late' in sys.argv or int(sys.argv[-2])>=2100:exec(compile(open('late.py').read(),'late.py','exec'))
for t,x,z,d,h,dx in shots:
 if t==899:continue
 cam.location=(x+dx,-d,h);aim(cam,(x,0,z))
 cam.keyframe_insert('location',frame=t);cam.keyframe_insert('rotation_euler',frame=t)
 key(cam.data,t,'lens',46);key(cam.data,t,'shift_y',0)
for ob in set(s.objects)-initial_objects:
 if ob.type=='MESH' and not ob.animation_data:
  show(ob,900)
