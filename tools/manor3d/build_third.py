"""Menating villa expansion: real 20-tread stair, elevated gallery, two arched rooms.
Blender metric coordinates; the navigation mesh uses the same footprint and height."""
import bpy, math, random, os, sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.name='Menating | Grand stair & upper gallery';s.unit_settings.system='METRIC'
random.seed(118)
def mat(name,color,rough=.65,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 return m
ivory=mat('Lime plaster ivory',(.63,.55,.43));cream=mat('Cream stone trim',(.78,.70,.55));stone=mat('Honed sandstone',(.48,.42,.33));darkstone=mat('Honed sandstone dark',(.22,.20,.16))
walnut=mat('Walnut horizontal panel',(.16,.075,.035));wood=mat('Walnut vertical grain',(.105,.046,.020));brass=mat('Aged brass',(.57,.35,.12),.32,.7)
rug=mat('Deep teal woven rug',(.055,.18,.15));gilt=mat('Old gold thread',(.57,.39,.14));cloth=mat('Linen fabric',(.65,.54,.35));blue=mat('Frosted luminous window',(.55,.77,.85));green=mat('Velvet green upholstery',(.09,.23,.17));paper=mat('Parchment paper',(.82,.70,.46));ink=mat('Dark ink',(.035,.027,.016))
def box(n,xyz,d,m,bev=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bev:
  b=o.modifiers.new('Soft crafted edges','BEVEL');b.width=bev;b.segments=2
 return o
def cyl(n,xyz,r,dep,m,vertices=16):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=dep,location=xyz);o=bpy.context.object;o.name=n;o.data.materials.append(m);return o
def beam(n,a,b,r,m,vertices=12):
 a,b=Vector(a),Vector(b);o=cyl(n,(a+b)/2,r,(b-a).length,m,vertices);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def sphere(n,xyz,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=xyz);o=bpy.context.object;o.name=n;o.scale=scale;o.data.materials.append(m);return o
def light(n,loc,power,color=(1,.84,.65),size=.4):
 d=bpy.data.lights.new(n,'POINT');d.energy=power;d.color=color;d.shadow_soft_size=size;o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc
def area(n,loc,target,power,size=3):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.color=(.86,.92,1);d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def panelwall(x,lo,hi,z0):
 for j in range(round((hi-lo)/.85)):
  y=lo+(j+.5)*(hi-lo)/round((hi-lo)/.85)
  box('Walnut raised wall panel',(x,y,z0+.52),(.08,.71,.87),walnut,.012);box('Inset carved panel',(x-math.copysign(.055,x),y,z0+.52),(.045,.56,.66),wood,.008)
 box('Walnut dado rail',(x,(lo+hi)/2,z0+1.03),(.13,hi-lo,.10),walnut,.012)
# Second staircase, gallery and three distinct rooms; Y is north, floor +6.4m.
Z0=3.2; Z=6.4; Y0=25.76; Y1=32.96; CY=36.8; BACK=40.64
navy=mat('Deep indigo woven velvet',(.029,.07,.15));gold=mat('Antique gold',(.61,.40,.13),.36,.64);red=mat('Burgundy woven carpet',(.25,.045,.058));clay=mat('Terracotta ceramics',(.43,.16,.065));china=mat('Cream glazed porcelain',(.77,.73,.59),.28);iron=mat('Bronzed iron',(.17,.16,.13),.38,.8);glass=mat('Pale blue glass',(.37,.64,.72),.25);green2=mat('Olive green glaze',(.17,.29,.19))
# Stairs: exact same 20 treads and matched stair runner.
box('Second stair foundation',(0,(Y0+Y1)/2,Z0-.12),(5.2,7.35,.24),stone)
for sign in [-1,1]:
 x=sign*2.6
 box('Second stair double height plaster',(x,(Y0+Y1)/2,Z0+3.65),(.24,7.35,7.3),ivory)
 for j,y in enumerate([27.0,29.5,31.7]):
  z=Z0+2.6+j*.85
  box('Stair luminous window',(sign*2.455,y,z),(.04,1.40,1.90),blue)
  for dy in [-.76,0,.76]:box('Window frame',(sign*2.4,y+dy,z),(.12,.095,2.04),walnut,.012)
  for dz in [-1.00,0,1.0]:box('Window lintel',(sign*2.4,y,z+dz),(.12,1.55,.10),cream,.012)
  light('Stair wall sconce',(sign*2,y,z-.9),52)
for i in range(20):
 y=Y0+(i+.5)*.36;top=Z0+(i+1)*.16
 box('Second solid stair %02d'%i,(0,y,(Z0+top)/2),(3.13,.367,top-Z0),stone if i%3 else cream)
 box('Polished tread nosing',(0,y-.165,top-.022),(3.21,.065,.044),cream,.008)
 box('Indigo stair runner',(0,y+.05,top+.01),(1.39,.27,.02),navy)
 box('Gold woven binding',(0,y-.144,top+.02),(1.40,.028,.012),gilt)
 for sign in [-1,1]:
  x=sign*1.52
  cyl('Turned brass spindle',(x,y,top+.4),.033,.8,brass)
  sphere('Walnut spindle bead',(x,y,top+.37),(.06,.06,.085),walnut)
  if i%5==0:box('Carved newel',(x,y,top+.48),(.15,.15,.96),walnut,.015);sphere('Newel finial',(x,y,top+1),(.10,.10,.095),gold)
for sign in [-1,1]:beam('Continuous oak banister',(sign*1.52,Y0,Z0+.98),(sign*1.52,Y1,Z+ .98),.078,walnut)
box('High stair ceiling',(0,(Y0+Y1)/2,Z0+7.4),(5.45,7.5,.18),ivory)
for y in [26,28.25,30.5,32.8]:box('Coffered stair ceiling beam',(0,y,Z0+7.2),(5.35,.16,.24),walnut)
area('Stair dome daylight',(0,29.3,Z0+7),(0,29.3,Z0+2.5),540,3.5)
# Grand landing with three arch openings.
def deck(n,cx,cy,w,d,carpet=None):
 box(n+' stone deck',(cx,cy,Z-.13),(w,d,.26),stone)
 for i in range(round(w/.67)):
  for j in range(round(d/.67)):
   nx=round(w/.67);ny=round(d/.67);dx=w/nx;dy=d/ny
   box(n+' parquet tile',(cx-w/2+(i+.5)*dx,cy-d/2+(j+.5)*dy,Z+.012),(dx-.007,dy-.007,.024),[walnut,wood,stone,cream][(i*3+j)%4] if carpet else [stone,cream][(i+j)%5==0])
 if carpet:
  box(n+' woven carpet',(cx,cy,Z+.045),(min(w-1.1,5.4),min(d-1.1,4.7),.036),carpet,.02)
  for x in [-1,1]:box('Carpet gold binding',(cx+x*min((w-1.1)/2-.06,2.64),cy,Z+.067),(.045,min(d-1.2,4.59),.012),gilt)
def ceiling(n,cx,cy,w,d):
 box(n+' ceiling',(cx,cy,Z+3.83),(w+.22,d+.22,.18),ivory)
 for y in [cy-d/2+.20,cy-d/4,cy,cy+d/4,cy+d/2-.2]:box(n+' walnut coffer beam',(cx,y,Z+3.66),(w,.15,.21),walnut)
 for y in [cy-d/4,cy+d/4]:area(n+' broad soft illumination',(cx,y,Z+3.53),(cx,y,Z+.3),290,2.7)
def arch(axis,x,y):
 # wall on x plane or y plane, opening width 2.1m
 side=(axis=='x')
 def pos(t,z):return (x,y+t,Z+z) if side else (x+t,y,Z+z)
 def dims(w,h,depth):return (depth,w,h) if side else (w,depth,h)
 for t in [-1.12,1.12]:
  box('Carved limestone jamb',pos(t,.95),dims(.22,1.90,.36),cream,.02)
  box('Moulded impost',pos(t,1.91),dims(.34,.16,.45),cream,.02)
 for i in range(18):
  a=i*math.pi/18;b=(i+1)*math.pi/18
  beam('Radial sandstone arch',pos(math.cos(a)*1.12,1.94+math.sin(a)*1.12),pos(math.cos(b)*1.12,1.94+math.sin(b)*1.12),.12,cream)
 box('Plaster arch lintel',pos(0,3.49),dims(2.16,.56,.24),ivory)
 # solid spandrels above arch at sides, avoid a visible hole at the shoulder
 for sign in [-1,1]:
  box('Masonry arch shoulder',pos(sign*.93,2.71),dims(.28,1.0,.23),ivory)
def partition(axis,fixed,segments):
 for lo,hi in segments:
  xyz=(fixed,(lo+hi)/2,Z+1.875) if axis=='x' else ((lo+hi)/2,fixed,Z+1.875)
  dim=(.24,hi-lo,3.75) if axis=='x' else (hi-lo,.24,3.75)
  box('Plaster partition',xyz,dim,ivory)
def window(cx,y,w=2.1):
 box('Luminous tall glazed window',(cx,y,Z+2.15),(w,.04,2.12),blue)
 for dx in [-w/2,0,w/2]:box('Window mullion',(cx+dx,y-.085,Z+2.15),(.10,.16,2.24),walnut,.01)
 for z in [1.04,2.15,3.26]:box('Window rail',(cx,y-.085,Z+z),(w+.14,.16,.10),walnut,.01)
def frame(x,y,z,side=1,c=paper):
 box('Gilt frame',(x,y,z),(.08,1.55,1.20),gilt,.02);box('Illustrated print',(x-side*.065,y,z),(.025,1.40,1.05),c)
# landing walls and arch thresholds
deck('Third gallery',0,CY,9.2,7.68);ceiling('Third gallery',0,CY,9.2,7.68)
box('Gallery blue runner',(0,CY,Z+.038),(2.02,6.58,.028),navy,.02)
for side in [-1,1]:box('Runner border',(side*.96,CY,Z+.056),(.045,6.44,.01),gilt)
partition('y',Y1,[(-4.6,-1.42),(1.42,4.6)])
for sign in [-1,1]:
 partition('x',sign*4.55,[(Y1,CY-1.1),(CY+1.1,BACK)])
 arch('x',sign*4.55,CY)
 for y in [34.7,39.0]:
  box('Walnut dado panel',(sign*4.37,y,Z+.5),(.14,1.65,.91),walnut,.02)
  frame(sign*4.39,y,Z+2.3,sign,green2 if y>37 else paper)
  light('Gallery brass sconce',(sign*3.9,y,Z+2.7),64)
partition('y',BACK,[(-4.6,-1.1),(1.1,4.6)]);arch('y',0,BACK)
# Side rooms: observatory west, antiquities east.
for side,carpet in [(-1,navy),(1,red)]:
 cx=side*8.72
 deck('Upper chamber',cx,CY,8.34,7.68,carpet);ceiling('Upper chamber',cx,CY,8.34,7.68)
 partition('x',side*12.89,[(Y1,BACK)]);partition('y',Y1,[(min(side*4.55,side*12.89),max(side*4.55,side*12.89))])
 partition('y',BACK,[(min(side*4.55,side*12.89),max(side*4.55,side*12.89))])
 for dx in [-1.85,1.85]:window(cx+dx,BACK-.15)
 for i in range(10):box('Raised oak wall panel',(side*(4.95+i*.78),Y1+.16,Z+.52),(.73,.12,.90),walnut,.012)
# Observatory: brass telescope, star chart, orrery stand in the center.
# Telescope has its own clickable body, visible immediately through the arch.
for a in [0,2*math.pi/3,4*math.pi/3]:beam('Telescope carved tripod',(-10.25,CY,Z+1.20),(-10.25+math.cos(a)*.72,CY+math.sin(a)*.72,Z+.12),.065,walnut)
sphere('Equatorial mount',(-10.25,CY,Z+1.28),(.17,.17,.17),brass)
a=Vector((-10.25+.58,CY,Z+1.35));b=Vector((-10.25-.82,CY+.20,Z+2.20))
beam('Brass telescope optical tube',a,b,.19,brass,24)
beam('Telescope leather grip',a.lerp(b,.3),a.lerp(b,.65),.202,wood,24)
beam('Telescope objective bezel',b-(b-a).normalized()*.10,b+(b-a).normalized()*.07,.24,brass,32)
sphere('Objective blue lens',b,(.16,.16,.16),glass)
beam('Eyepiece',a,a-(b-a).normalized()*.24,.09,iron)
# West wall celestial chart with zodiac-style engraved circles, no generated text.
frame(-12.70,CY,Z+2.15,-1,navy)
for i in range(30):
 dy=random.uniform(-.62,.62);dz=random.uniform(-.45,.45)
 sphere('Hand plotted star',(-12.62,CY+dy,Z+2.15+dz),(.012,.018,.018),gilt)
for i in range(24):
 aa=i*math.tau/24;bb=(i+1)*math.tau/24
 beam('Celestial chart engraved circle',(-12.60,CY+.45*math.cos(aa),Z+2.15+.40*math.sin(aa)),(-12.60,CY+.45*math.cos(bb),Z+2.15+.40*math.sin(bb)),.008,gilt)
# Side table with book, planetary armillary spheres.
box('Science side cabinet',(-11.25,34.10,Z+.56),(2.0,.85,1.12),walnut,.035)
for i in range(3):box('Science drawer',(-11.85+i*.60,34.55,Z+.82),(.49,.08,.28),wood,.018)
cyl('Orrery brass pedestal',(-11.65,34.08,Z+1.23),.19,.15,brass)
sphere('Orrery globe',(-11.65,34.08,Z+1.61),(.27,.27,.27),blue)
for j in range(32):
 t=j*math.tau/32;tt=(j+1)*math.tau/32
 beam('Orrery ring',(-11.65+.39*math.cos(t),34.08,Z+1.61+.39*math.sin(t)),(-11.65+.39*math.cos(tt),34.08,Z+1.61+.39*math.sin(tt)),.016,gold)
for i in range(3):box('Astronomy book',(-10.62,34.06,Z+1.15+i*.065),(.40,.53,.061),[navy,red,green][i],.006)
# Antiquities cabinet: staggered stone plinths, ceramic amphorae and vessels.
def vase(name,loc,r,h,m):
 # lathed profile, closed base and open lip.
 n=28;profile=[(0,0),(.62*r,0),(.75*r,.08*h),(r,.42*h),(.83*r,.70*h),(.44*r,.83*h),(.49*r,.94*h),(.60*r,h),(.46*r,h),(.39*r,.93*h),(.34*r,.84*h),(.31*r,.77*h)]
 verts=[];faces=[]
 for rad,z in profile:
  for j in range(n):
   a=j*math.tau/n;verts.append((loc[0]+rad*math.cos(a),loc[1]+rad*math.sin(a),loc[2]+z))
 for i in range(len(profile)-1):
  for j in range(n):faces.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);s.collection.objects.link(o);me.materials.append(m)
 for poly in me.polygons:poly.use_smooth=True
 return o
# Central amphora target; stone plinth at x10.05.
box('Antiquities carved display pedestal',(10.1,CY,Z+.48),(1.18,1.18,.96),stone,.04)
box('Pedestal cream cornice',(10.1,CY,Z+.99),(1.30,1.30,.13),cream,.03)
vase('Central terracotta amphora',(10.1,CY,Z+1.05),.37,.86,clay)
for sign in [-1,1]:
 for i in range(10):
  a=i*math.pi/10;b=(i+1)*math.pi/10
  beam('Amphora curved handle',(10.1,CY+sign*(.25+.21*math.sin(a)),Z+1.45+.34*math.cos(a)),(10.1,CY+sign*(.25+.21*math.sin(b)),Z+1.45+.34*math.cos(b)),.037,clay)
for y in [34.2,39.15]:
 box('Walnut exhibit console',(12.28,y,Z+.58),(.82,2.25,1.16),walnut,.035)
 for j in range(3):
  yy=y-.68+j*.67;vase('Pottery collection',(12.22,yy,Z+1.19),.20+.025*j,.44+.11*j,[china,clay,green2][j])
for y in [34.6,39.15]:
 frame(12.7,y,Z+2.38,1,paper)
 for j in range(8):box('Museum antiquity inscription line',(12.62,y,Z+1.99+j*.095),(.012,.95 if j%3 else .55,.018),ink)
# North workshop with an interactive brass gear mechanism.
deck('Inventors workshop',0,44.5,9.2,7.72,green);ceiling('Inventors workshop',0,44.5,9.2,7.72)
partition('x',-4.55,[(BACK,48.36)]);partition('x',4.55,[(BACK,48.36)]);partition('y',48.36,[(-4.6,4.6)])
window(-2.35,48.21);window(2.35,48.21)
for x in [-3.1,-1.55,0,1.55,3.1]:box('Workshop north dado panel',(x,48.19,Z+.50),(1.42,.12,.90),walnut,.012)
# Working desk target oriented to entrance; avoid collision with central path.
for x in [-1.15,1.15]:
 for y in [45.55,46.65]:box('Carved bench leg',(x,y,Z+.48),(.15,.15,.90),wood,.018)
box('Inventor workbench apron',(0,46.10,Z+.76),(2.55,1.35,.22),wood,.03)
box('Inventor polished workbench',(0,46.10,Z+.96),(2.85,1.56,.17),walnut,.04)
box('Gear demonstration support',(0,46.05,Z+1.12),(1.45,.75,.14),wood,.02)
# Gear wheels vertical in xz plane, visible from entry.
for i,(x,z,r) in enumerate([(-.45,Z+1.46,.33),(.13,Z+1.63,.27),(.55,Z+1.36,.23)]):
 o=cyl('Solid mechanical brass gear',(x,46.02,z),r,.09,brass,32);o.rotation_euler.x=math.pi/2
 for j in range(16):
  a=j*math.tau/16;o=box('Precisely cut gear tooth',(x+(r+.026)*math.cos(a),46.02,z+(r+.026)*math.sin(a)),(.089,.10,.10),gold,.006);o.rotation_euler.y=-a
 o=cyl('Gear iron spindle',(x,46.0,z),.055,.22,iron);o.rotation_euler.x=math.pi/2
box('Engineer blueprint',(1.0,45.88,Z+1.06),(.64,.55,.018),paper,.006)
for x in [-3.86,3.86]:
 box('Workshop instrument cabinet',(x,44.8,Z+1.12),(.85,2.3,2.24),walnut,.025)
 for j in range(4):box('Cabinet inset drawer',(x-math.copysign(.48,x),44.8,Z+.37+j*.46),(.07,2.05,.38),wood,.016)
# Center gallery pendant, warm localized lighting and original plant details.
for x,y in [(0,36.8),(-8.6,CY),(8.6,CY),(0,44.0)]:
 z=Z+3.06;beam('Chandelier rod',(x,y,z+.57),(x,y,z),.032,brass);sphere('Chandelier hub',(x,y,z),(.15,.15,.12),brass)
 for j in range(5):
  a=j*math.tau/5;xx=x+.57*math.cos(a);yy=y+.57*math.sin(a)
  beam('Chandelier curved brass arm',(x,y,z),(xx,yy,z-.05),.024,brass)
  cyl('Warm linen lampshade',(xx,yy,z+.04),.105,.22,cloth);light('Chandelier bulb',(xx,yy,z+.04),29)
# Add bright warm window fills; no external copyrighted assets.
for x,y in [(-8.5,40.10),(8.5,40.10),(0,47.95)]:area('Diffused window light',(x,y,Z+2.8),(x,y-3,Z+1),420,3.2)
for x in [-3.6,3.6]:
 cyl('Gallery ceramic planter',(x,39.92,Z+.28),.30,.56,clay,24)
 for j in range(7):
  a=j*math.tau/7;xx=x+.25*math.cos(a);yy=39.92+.25*math.sin(a);zz=Z+.92+random.random()*.35
  beam('Plant stem',(x,39.92,Z+.47),(xx,yy,zz),.014,green);sphere('Lush oval leaf',(xx,yy,zz),(.16,.105,.047),green2)
w=bpy.data.worlds.new('Warm daylight');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.68,.77,.84,1);w.node_tree.nodes['Background'].inputs[1].default_value=.5;s.world=w
s.render.engine='CYCLES';s.cycles.samples=18;s.cycles.use_denoising=True;s.render.resolution_x=900;s.render.resolution_y=562;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX'
def camera(name,loc,target,lens=20):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;return o
cams=[camera('CAM_Stairs2',(0,25.93,Z0+1.67),(0,32.6,Z+ .35),19),camera('CAM_Landing2',(0,33.23,Z+1.67),(0,39.0,Z+1.6),14),camera('CAM_Stars',(-4.88,CY,Z+1.67),(-10.25,CY,Z+1.55),20),camera('CAM_Relic',(4.88,CY,Z+1.67),(10.1,CY,Z+1.5),20),camera('CAM_Mechanism',(0,40.94,Z+1.67),(0,46.0,Z+1.35),20)]
s.camera=cams[0];out=os.path.abspath(sys.argv[sys.argv.index('--')+1]);bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
print('Third storey built:',len(s.objects),flush=True)
