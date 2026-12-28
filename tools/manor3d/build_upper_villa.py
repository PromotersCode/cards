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
# open portal leads to the grand stair hall, built on solid foundation
box('Portal stone apron',(0,11.12,-.08),(2.24,.44,.16),stone)
box('Stair hall base',(0,14.7,-.12),(5.2,7.5,.24),stone)
for side in [-1,1]:
 x=side*2.60
 box('Double-height staircase plaster wall',(x,14.65,3.65),(.24,7.5,7.3),ivory)
 box('Stone wall crown',(side*2.46,14.65,7.0),(.22,7.5,.18),cream)
 # decorative lower plinth and tall inset glazing facing garden
 for y in [12.6,15.2,17.6]:
  z=2.9+(y-11.2)*.35
  box('Luminous tall window',(side*2.455,y,z),(.04,1.37,2.00),blue)
  for dy in [-.73,.73]:box('Carved window jamb',(side*2.42,y+dy,z),(.16,.12,2.18),cream,.015)
  for dz in [-1.07,1.07]:box('Carved window lintel',(side*2.42,y,z+dz),(.19,1.55,.13),cream,.015)
  for dz in [-.36,.36]:box('Walnut muntin',(side*2.38,y,z+dz),(.09,1.37,.065),walnut)
  box('Walnut mullion',(side*2.38,y,z),(.09,.065,2),walnut)
  light('Stair warm wall lantern',(side*1.95,y,z-.8),45)
 box('Stair handrail support plinth',(side*1.62,14.71,.06),(.42,7.32,.12),darkstone)
# width 3.1 m, 20 risers of 0.16 m, treads 0.36 m
for i in range(20):
 y=11.2+(i+.5)*.36;top=(i+1)*.16
 box('Solid stone stair %02d'%i,(0,y,top/2),(3.13,.367,top),stone if i%3 else cream)
 box('Polished nosing %02d'%i,(0,y-.165,top-.022),(3.21,.065,.044),cream,.008)
 box('Woven stair runner %02d'%i,(0,y+.05,top+.009),(1.39,.27,.018),rug)
 box('Runner binding',(0,y-.144,top+.018),(1.40,.027,.012),gilt)
 for side in [-1,1]:
  x=side*1.52
  cyl('Turned brass baluster',(x,y,top+.40),.033,.80,brass)
  sphere('Walnut spindle bead',(x,y,top+.37),(.061,.061,.084),walnut)
  if i%5==0:
   box('Square walnut newel',(x,y,top+.48),(.14,.14,.96),walnut,.018)
   sphere('Newel cap',(x,y,top+1.0),(.10,.10,.095),brass)
for side in [-1,1]:
 beam('Continuous walnut banister',(side*1.52,11.2,.98),(side*1.52,18.4,4.18),.078,walnut)
box('Stair high ceiling',(0,14.7,7.4),(5.45,7.6,.18),ivory)
for y in [11.2,13.6,16,18.35]:box('Coffered stair beam',(0,y,7.2),(5.35,.17,.24),walnut)
# landing and two branching arched entries
Z=3.2
box('Elevated gallery deck',(0,22.05,Z-.13),(9.2,7.4,.26),stone)
for i in range(14):
 for j in range(11):
  box('Upper limestone floor tile',(-4.27+i*.656,18.72+j*.663,Z+.009),(.65,.657,.018),[stone,cream,darkstone][0 if (i+j)%7 else 1])
box('Upper woven carpet',(0,22.1,Z+.034),(2.15,5.9,.04),rug,.015)
for x in [-.99,.99]:box('Carpet gold binding',(x,22.1,Z+.058),(.035,5.75,.009),gilt)
for x in [-3.56,3.56]:box('Gallery south wall',(x,18.38,Z+1.88),(2.24,.23,3.76),ivory)
box('Gallery north wall',(0,25.76,Z+1.88),(9.2,.24,3.76),ivory)
box('North daylight panorama',(0,25.61,Z+2.13),(5.8,.045,2.05),blue)
for x in [-2.91,-1.46,0,1.46,2.91]:box('Gallery glazed mullion',(x,25.55,Z+2.13),(.12,.15,2.20),walnut,.01)
for z in [Z+1.08,Z+2.13,Z+3.18]:box('Gallery glazed rail',(0,25.55,z),(6,.16,.115),walnut,.01)
box('Gallery ceiling',(0,22.05,Z+3.85),(9.35,7.5,.18),ivory)
for y in [18.5,20.4,22.3,24.2,25.65]:box('Upper ceiling oak crossbeam',(0,y,Z+3.67),(9.25,.14,.21),walnut)
# paired open doorways: designed masonry arches, no overlay controls
for side in [-1,1]:
 x=side*4.55
 for lo,hi in [(18.4,21.04),(22.96,25.76)]:box('Gallery side partition',(x,(lo+hi)/2,Z+1.875),(.24,hi-lo,3.75),ivory)
 box('Solid arch lintel',(x,22,Z+3.23),(.24,1.92,1.04),ivory)
 for dy in [-1.01,1.01]:
  box('Carved portal pilaster',(x,22+dy,Z+.9),(.34,.18,1.8),cream,.018)
  box('Moulded capital',(x,22+dy,Z+1.82),(.40,.26,.17),cream,.018)
 for i in range(16):
  a=i*math.pi/16;b=(i+1)*math.pi/16
  beam('Segmented sandstone arch',(x,22+math.cos(a)*1.01,Z+1.84+math.sin(a)*1.01),(x,22+math.cos(b)*1.01,Z+1.84+math.sin(b)*1.01),.11,cream)
 light('Warm arched entrance',(side*3.72,22,Z+2.6),95)
# room shells, floors, picture-frame paneling and windows
for side in [-1,1]:
 cx=side*8.72
 box('Upper wing deck',(cx,22.16,Z-.13),(8.30,7.10,.26),stone)
 box('Oak parquet',(cx,22.16,Z+.012),(8.12,7.06,.024),walnut)
 for i in range(13):
  for j in range(9):
   box('Oak board',(side*(4.70+i*.628),19.03+j*.784,Z+.031),(.620,.777,.014),[walnut,wood][(i+j)%4==0])
 box('Room exterior plaster',(side*12.89,22.16,Z+1.875),(.24,7.2,3.75),ivory)
 for y in [18.56,25.76]:box('Room north/south plaster',(cx,y,Z+1.875),(8.33,.24,3.75),ivory)
 box('Room ceiling',(cx,22.16,Z+3.84),(8.4,7.2,.17),ivory)
 for y in [19.0,21.1,23.2,25.5]:box('Room ceiling beam',(cx,y,Z+3.66),(8.35,.17,.24),walnut)
 for y in [20,22,24]:area('Soft upper room daylight',(cx,y,Z+3.56),(cx,y,Z+.3),180,2.3)
 # back wall wainscot with small panels
 for i in range(10):
  x=side*(4.95+i*.78)
  box('Carved southern wainscot',(x,18.72,Z+.52),(.72,.10,.87),walnut,.009)
  box('Inset walnut wainscot',(x,18.79,Z+.52),(.58,.055,.67),wood,.009)
 # windows
 for x in [side*7.0,side*10.75]:
  box('Upper wing frosted window',(x,25.6,Z+2.13),(2.15,.045,2.10),blue)
  for xx in [x-1.11,x,x+1.11]:box('Upper window vertical frame',(xx,25.52,Z+2.13),(.095,.17,2.22),walnut)
  for zz in [Z+1.05,Z+2.13,Z+3.21]:box('Upper window horizontal frame',(x,25.52,zz),(2.30,.17,.095),walnut)
# Archive room: carved wood writing table and the actual envelope aligned with game hotspot
box('Archive rug',(-9.45,22,Z+.052),(5.4,3.9,.025),rug,.02)
for x in [-11.07,-9.98]:
 for y in [21.02,22.98]:
  box('Writing desk carved leg',(x,y,Z+.44),(.14,.14,.83),wood,.019)
  sphere('Desk leg brass foot',(x,y,Z+.14),(.085,.085,.09),brass)
box('Writing desk apron',(-10.53,22,Z+.71),(1.15,2.10,.18),walnut,.025)
box('Writing desk polished top',(-10.53,22,Z+.89),(1.36,2.27,.13),walnut,.035)
box('Leather writing blotter',(-10.42,22,Z+.966),(.83,1.2,.022),green,.012)
box('Sealed parchment letter',(-10.02,22,Z+.995),(.35,.53,.024),paper,.006)
sphere('Wax seal',(-10.02,22,Z+1.016),(.05,.05,.015),mat('Crimson wax seal',(.39,.035,.025)))
for i in range(4):box('Paper ruled ink line',(-10.08+i*.033,22.09,Z+1.01),(.012,.18,.004),ink)
cyl('Brass desk lamp foot',(-10.77,22.83,Z+1.00),.14,.045,brass);beam('Desk lamp stem',(-10.77,22.83,Z+1.02),(-10.77,22.83,Z+1.51),.025,brass)
sphere('Green glass lamp shade',(-10.77,22.83,Z+1.54),(.23,.16,.13),green);light('Desk lamp practical',(-10.77,22.83,Z+1.50),38)
# filing cabinets along far wall, detailed drawers
for y in [20.1,23.8]:
 box('Archive drawer cabinet',(-12.45,y,Z+1.28),(.60,1.82,2.56),wood,.025)
 for j in range(7):
  z=Z+.22+j*.34;box('Raised file drawer',(-12.105,y,z),(.08,1.62,.29),walnut,.012)
  box('Brass label frame',(-12.049,y,z+.035),(.026,.24,.09),brass,.005);box('Paper drawer label',(-12.031,y,z+.035),(.01,.17,.05),paper)
  beam('Drawer pull',(-12.00,y-.13,z-.04),(-12.00,y+.13,z-.04),.018,brass)
# Drawing room false lead: upholstered sofa, coffee table, console and art.
box('Salon oval-style carpet',(9.05,22,Z+.05),(5.45,4.7,.04),cloth,.03)
box('Sofa walnut plinth',(11.9,21.75,Z+.22),(1.32,3.2,.27),walnut,.07)
box('Sofa upholstered back',(12.33,21.75,Z+.86),(.36,3.2,1.18),green,.14)
for i in range(3):box('Sofa individual seat cushion',(11.87,20.78+i*.97,Z+.51),(.99,.91,.20),green,.09)
for y in [20.13,23.36]:box('Sofa padded rolled arm',(11.9,y,Z+.73),(1.26,.31,.59),green,.12)
for x in [8.33,9.44]:
 for y in [21.23,22.58]:box('Coffee table taper leg',(x,y,Z+.31),(.10,.10,.56),walnut,.015)
box('Coffee table stone top',(8.88,21.9,Z+.64),(1.33,1.63,.13),cream,.07)
for i in range(3):box('Art book',(8.96,21.95,Z+.74+i*.052),(.39,.57,.05),[green,walnut,gilt][i],.008)
# artwork with layered simple geometric landscape, original design
for y in [20.7,23.1]:
 box('Gilt landscape frame',(12.72,y,Z+2.33),(.11,1.61,1.07),gilt,.023)
 box('Landscape canvas',(12.645,y,Z+2.33),(.025,1.43,.90),blue)
 for i in range(7):box('Landscape layered hill',(12.62,y-.62+i*.205,Z+2.03+math.sin(i*.65)*.14),(.017,.23,.25),[green,stone,rug][i%3])
# Additional architectural detail: layered wall panels, art, brass sconces,
# hand-carved cornice and planter alcoves give the landing its own identity.
for side in [-1,1]:
 for lo,hi in [(18.56,20.92),(23.08,25.6)]:
  for j in range(3):
   y=lo+(j+.5)*(hi-lo)/3
   box('Gallery walnut dado panel',(side*4.37,y,Z+.50),(.13,(hi-lo)/3-.06,.90),walnut,.014)
   box('Gallery decorative inset',(side*4.28,y,Z+.50),(.06,(hi-lo)/3-.19,.69),wood,.009)
  box('Gallery dado crown',(side*4.30,(lo+hi)/2,Z+1.01),(.18,hi-lo,.11),walnut,.012)
 # matching gold-framed, original botanical picture above the paneling
 y=24.30
 box('Gallery framed print',(side*4.40,y,Z+2.22),(.07,1.06,1.17),gilt,.025)
 box('Gallery ivory art board',(side*4.345,y,Z+2.22),(.025,.92,1.03),paper)
 beam('Original botanical stem',(side*4.32,y,Z+1.80),(side*4.32,y,Z+2.62),.018,green)
 for i in range(5):
  zz=Z+1.89+i*.145;dy=.16 if i%2 else -.16
  beam('Drawn botanical leaf stalk',(side*4.32,y,zz),(side*4.32,y+dy,zz+.11),.012,green)
  sphere('Botanical leaf relief',(side*4.31,y+dy,zz+.115),(.014,.105,.052),green)
 # planter at edge of gallery, safely outside normal walking path
 x=side*3.96;y=25.24
 cyl('Terracotta planter',(x,y,Z+.27),.29,.54,mat('Terracotta clay '+str(side),(.32,.12,.065)),24)
 cyl('Planter brass rim',(x,y,Z+.54),.32,.06,brass,24)
 cyl('Pot soil',(x,y,Z+.56),.26,.025,darkstone)
 for j in range(9):
  a=j*math.tau/9;dz=.73+random.random()*.39;dx=math.cos(a)*.32;dy=math.sin(a)*.32
  beam('Potted plant stalk',(x,y,Z+.58),(x+dx,y+dy,Z+dz+.5),.015,green)
  sphere('Potted plant leaf',(x+dx,y+dy,Z+dz+.5),(.16,.105,.045),green)
 # Wall sconces and limestone trims at room entrance
 for y in [20.3,23.7]:
  box('Sconce backplate',(side*4.39,y,Z+2.52),(.09,.21,.32),brass,.018)
  beam('Sconce arm',(side*4.33,y,Z+2.50),(side*4.14,y,Z+2.62),.028,brass)
  cyl('Linen wall lamp',(side*4.12,y,Z+2.71),.13,.23,cloth);light('Gallery wall lamp',(side*4.11,y,Z+2.71),32)
for x in [-3.1,-1.55,0,1.55,3.1]:
 box('Gallery north raised wainscot',(x,25.56,Z+.49),(1.44,.12,.81),walnut,.013)
 box('Gallery wainscot inset',(x,25.47,Z+.49),(1.26,.055,.65),wood,.009)
box('Gallery north dado crown',(0,25.49,Z+.94),(9.0,.19,.1),walnut,.01)
# Decorative paneling on archive outer wall, between the existing filing furniture.
box('Archive portrait frame',(-12.72,22,Z+2.34),(.09,1.18,1.33),gilt,.025)
box('Archive parchment backing',(-12.65,22,Z+2.34),(.025,1.04,1.19),paper)
for i in range(9):box('Archive document ruled line',(-12.63,22,Z+1.94+i*.095),(.012,.74 if i%3 else .51,.023),ink)
# Chair behind desk, in the blocked area of the desk cabinet, no route obstruction.
box('Desk chair green seat',(-11.61,22,Z+.46),(.54,.59,.13),green,.05)
box('Desk chair wooden back',(-11.85,22,Z+.86),(.12,.59,.65),walnut,.04)
for x in [-11.82,-11.39]:
 for y in [21.79,22.21]:box('Chair leg',(x,y,Z+.225),(.07,.07,.43),walnut,.01)
# chandeliers over upper gallery and stair
for y,z in [(15.1,6.20),(22.2,Z+2.98)]:
 beam('Chandelier hanging rod',(0,y,z+.63),(0,y,z),.034,brass)
 sphere('Chandelier brass hub',(0,y,z),(.16,.16,.13),brass)
 for i in range(6):
  a=i*math.tau/6;x=.65*math.cos(a);dy=.65*math.sin(a)
  beam('Chandelier arm',(0,y,z),(x,y+dy,z-.06),.025,brass)
  cyl('Linen lampshade',(x,y+dy,z+.03),.115,.21,cloth);light('Chandelier warm bulb',(x,y+dy,z+.02),29)
area('Stair skylight',(0,15,7.05),(0,15,2.5),550,3.5)
area('Gallery soft daylight',(0,25.4,Z+2.95),(0,21,Z+1),380,3.5)
w=bpy.data.worlds.new('Warm daylight');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.68,.77,.84,1);w.node_tree.nodes['Background'].inputs[1].default_value=.5;s.world=w
s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=True;s.render.resolution_x=1000;s.render.resolution_y=625;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX'
def camera(name,loc,target):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=20;return o
cams=[camera('CAM_Stairs',(0,11.22,1.67),(0,17.4,3.5)),camera('CAM_Landing',(0,17.95,Z+1.55),(0,25,Z+1.65)),camera('CAM_Archive',(-4.9,22,Z+1.67),(-10.7,22,Z+1.15)),camera('CAM_Salon',(4.9,22,Z+1.67),(11.8,22,Z+1.4))]
cams[1].data.lens=13;s.camera=cams[0];out=os.path.abspath(sys.argv[sys.argv.index('--')+1]);bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
print('Upper wing created:',len(s.objects),flush=True)
