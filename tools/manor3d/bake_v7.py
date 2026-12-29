"""Continuous Blender villa -> compact, textured WebGL-ready glTF.
Bake static diffuse lighting and ambient occlusion into vertex colours via Blender BVH.
The original meshes (doors, shelves, furniture, globe, map) retain the metric coordinate system.
Run: blender -b -t 4 --python bake_manor.py -- <source.blend> <zone> <out.glb>
"""
import bpy, math, sys, os, json, time, re
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from collections import defaultdict
src,zone,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(src))
scene=bpy.context.scene
start=time.time()
def log(*x): print(zone,*x,flush=True)
def add_box(name,xyz,dimensions,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz)
 ob=bpy.context.object;ob.name=name;ob.scale=dimensions;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(mat)
 return ob
def erase(ob): bpy.data.objects.remove(ob,do_unlink=True)
def material_like(starts):
 return next(m for m in bpy.data.materials if m.name.startswith(starts))
# Correct the real door apertures in the map/archive partition. The shared corridor door
# supplies the leaf, the original room-side trim supplies the jamb. No double wall/door.
if zone in ('maproom','study'):
 sign=1 if zone=='maproom' else -1; y=-7.35 if zone=='maproom' else 0
 side=bpy.data.objects['West wall' if zone=='maproom' else 'East wall']
 mat=side.data.materials[0]; x=side.location.x;erase(side)
 for delta in [-1,1]:add_box('Passage masonry',(x,y+delta*2.105,1.875),(.22,2.93,3.75),mat)
 add_box('Passage lintel',(x,y,3.065),(.22,1.28,1.37),mat)
 for ob in list(scene.objects):
  if ob.name.startswith(('Entry door interior','Inside brass handle')):erase(ob)
# The study shares its south partition with the library. Keep its original curtains
# and sashwork, add opaque frosted glazed panels rather than intersecting a neighboring room.
if zone=='study':
 for ob in list(scene.objects):
  if ob.name.startswith(('Distant sky','Garden lawn','Distant tree trunk','Garden foliage')):erase(ob)
 matte=bpy.data.materials.new('Frosted luminous window');matte.diffuse_color=(.64,.78,.86,1)
 for x in [-12.3,-7.3]:add_box('Frosted courtyard glazing',(x,-3.58,1.975),(1.98,.06,2.06),matte)
# Outdoor backdrops should not intersect rooms in the continuous building.
if zone in ('library','maproom'):
 for ob in list(scene.objects):
  if ob.name.startswith(('Distant sky','Garden lawn','Distant tree trunk','Garden foliage','Outdoor sky','Exterior ground','Distant garden')):erase(ob)
# Bridge threshold between the corridor slab and neighboring room floor.
active=[('library',-1,-7.35),('maproom',1,-7.35),('study',-1,0)]
if zone=='hall':
 # Open the original sealed stair pavilion, leaving a real stone portal.
 wall=bpy.data.objects['North wall'];mat=wall.data.materials[0];erase(wall)
 for ob in list(scene.objects):
  if ob.name.startswith(('Stair pavilion closed doors','Portal brass handle')):erase(ob)
 for sign in [-1,1]:add_box('Portal masonry',(sign*1.90,11.0,1.875),(1.4,.22,3.75),mat)
 add_box('Portal lintel',(0,11.0,3.36),(2.4,.22,.78),mat)
 add_box('Portal threshold',(0,11.18,-.08),(2.25,.55,.16),material_like('Honed sandstone'))
 for name,sign,y in active:
  add_box('Stone floor between rooms',(sign*2.72,y,-.01),(.58,1.21,.08),material_like('Honed sandstone'))
  knob=add_box('Door inside handle '+name,(sign*2.59,y-.40,1.10),(.13,.07,.075),material_like('Aged brass'))
  knob['moving_door']=name
# Injected into the original vertex-lit Blender export pipeline.
config=os.path.join(os.path.dirname(os.path.realpath(__file__)),'../../lib/lab')
stations=json.load(open(os.path.join(config,'manor-hotspots.json')))
door_specs=json.load(open(os.path.join(config,'manor-doors.json')))
def newmat(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);return m
stone=newmat('Warm honed sandstone V7',(.48,.36,.23))
wood=newmat('Dark walnut V7',(.18,.095,.045))
gold=newmat('Aged brass V7',(.52,.34,.105))
paper=newmat('Antique parchment V7',(.81,.68,.40))
green=newmat('Deep bottle green V7',(.08,.23,.18))
blue=newmat('Cobalt ceramic V7',(.10,.23,.36))
red=newmat('Burgundy lacquer V7',(.33,.075,.067))
def cylinder(name,xyz,r,dep,mat,rot=(0,0,0),vertices=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=dep,location=xyz,rotation=rot)
 o=bpy.context.object;o.name=name;o.data.materials.append(mat);return o
def sphere(name,xyz,scale,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=xyz)
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat);return o
def frame(d):
 x,y,f=d['x'],d['y'],d['floor'];vertical=d['axis']=='x'
 def dims(a,b,c):return (a,b,c) if vertical else (b,a,c)
 def center(a,b,z):return (x+a,y+b,z) if vertical else (x+b,y+a,z)
 cut=add_box('V7 aperture cutter',center(0,0,f+1.22),dims(1.04 if f==0 else .85,1.56,2.46),stone)
 bpy.context.view_layer.update()
 xyz=[cut.matrix_world@Vector(c) for c in cut.bound_box]
 lo=[min(v[i] for v in xyz) for i in range(3)];hi=[max(v[i] for v in xyz) for i in range(3)]
 for o in list(scene.objects):
  if o==cut or o.type!='MESH':continue
  vs=[o.matrix_world@Vector(c) for c in o.bound_box];a=[min(v[i] for v in vs) for i in range(3)];b=[max(v[i] for v in vs) for i in range(3)]
  if b[2]<=f+.045 or any(b[i]<=lo[i]+.002 or a[i]>=hi[i]-.002 for i in range(3)):continue
  if all(a[i]>=lo[i]-.04 and b[i]<=hi[i]+.04 for i in range(3)):erase(o);continue
  bpy.context.view_layer.objects.active=o
  mod=o.modifiers.new('V7 real doorway','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cut
  try:bpy.ops.object.modifier_apply(modifier=mod.name)
  except Exception as e:log('opening warning',o.name,str(e));o.modifiers.remove(mod)
 erase(cut)
 # One continuous frame and slab; on ground the hall owns the frame.
 if f>0 or zone=='hall':
  for side in [-1,1]:
   add_box('V7 carved passage pilaster',center(0,side*.865,f+1.22),dims(.66 if f==0 else .55,.17,2.44),stone)
   add_box('V7 passage base',center(0,side*.865,f+.12),dims(.72 if f==0 else .60,.24,.24),stone)
   add_box('V7 brass passage band',center(0,side*.865,f+2.25),dims(.68 if f==0 else .57,.18,.055),gold)
  add_box('V7 carved lintel',center(0,0,f+2.53),dims(.73 if f==0 else .59,1.9,.19),stone)
  add_box('V7 cornice',center(0,0,f+2.66),dims(.82 if f==0 else .68,2,.10),wood)
  add_box('V7 continuous threshold',center(0,0,f-.018),dims(.88 if f==0 else .80,1.56,.08),stone)
for d in door_specs:
 f=d['floor']
 if (f==0 and zone in ('hall',d['to'])) or (f==3.2 and zone=='upper') or (f==6.4 and zone=='third'):frame(d)
for t in stations:
 if not t['model']:continue
 room=t['room'];f=0 if room in ('library','study','maproom') else 3.2 if room in ('upperstudy','salon') else 6.4
 if not (zone==room or (f==3.2 and zone=='upper') or (f==6.4 and zone=='third')):continue
 x,y=t['x'],t['y'];m=t['model'];name='V7 '+t['spot']
 def box(s,dx,dy,z,a,b,c,mat):
  return add_box(name+' '+s,(x+dx,y+dy,f+z),(a,b,c),mat)
 box('plinth',0,0,.065,.64,.64,.13,stone)
 box('walnut cabinet',0,0,.47,.49,.49,.72,wood)
 for i in [-1,1]:
  box('brass inlay',i*.21,-.252,.48,.025,.025,.64,gold)
 box('display slab',0,0,.88,.67,.67,.10,stone)
 box('felt pad',0,0,.947,.54,.54,.035,green)
 if m=='book':
  for side in [-1,1]:
   o=box('book binding',side*.105,0,1.005,.24,.37,.067,red);o.rotation_euler.y=side*.17
   o=box('open pages',side*.105,0,1.053,.23,.34,.043,paper);o.rotation_euler.y=side*.17
   for j in range(5):box('ink line',side*.105,-.105+j*.047,1.081,.145,.012,.007,wood)
 elif m in ('compass','clock','seal'):
  vertical=m=='clock'; zz=1.21 if vertical else 1.035;rot=(math.pi/2,0,0) if vertical else (0,0,0)
  cylinder(name+' brass case',(x,y,f+zz),.225,.085,gold,rot)
  cylinder(name+' ivory face',(x,y-.048 if vertical else y,f+zz if vertical else f+zz+.048),.186,.024,paper,rot)
  if vertical:
   box('clock foot',0,0,1.012,.32,.19,.10,wood)
   box('hand',0,-.067,1.27,.025,.025,.19,wood)
  else:
   o=box('needle',0,0,zz+.075,.31,.035,.018,red);o.rotation_euler.z=.55
   box('needle pivot',0,0,zz+.086,.037,.037,.025,gold)
 elif m=='scroll':
  box('parchment',0,0,1.01,.34,.36,.045,paper)
  for side in [-1,1]:cylinder(name+' scroll end',(x,y+side*.15,f+1.06),.065,.42,gold,(0,math.pi/2,0))
  for j in range(4):box('ink line',0,-.09+j*.055,1.04,.23,.012,.006,wood)
 elif m=='tablet':
  o=box('stone inscription',0,0,1.20,.39,.12,.45,stone);o.rotation_euler.x=-.2
  box('tablet stand',0,0,1.005,.44,.30,.07,wood)
  for i in range(3):
   for j in range(3):box('incised symbol',-.12+i*.12,-.083,1.09+j*.11,.064,.012,.053,gold)
 elif m=='vase':
  sphere(name+' pot body',(x,y,f+1.18),(.21,.21,.235),red);cylinder(name+' foot',(x,y,f+.985),.12,.075,gold)
  cylinder(name+' neck',(x,y,f+1.40),.102,.13,red);cylinder(name+' lip',(x,y,f+1.48),.135,.045,gold)
 elif m=='orb':
  cylinder(name+' globe base',(x,y,f+1.005),.16,.085,gold)
  sphere(name+' celestial sphere',(x,y,f+1.27),(.23,.23,.23),blue)
  bpy.ops.mesh.primitive_torus_add(major_radius=.242,minor_radius=.013,major_segments=40,minor_segments=8,location=(x,y,f+1.27),rotation=(.55,.55,0));bpy.context.object.data.materials.append(gold)
 else:
  sphere(name+' ink vessel',(x-.09,y,f+1.07),(.10,.10,.12),blue)
  ob=box('quill',.11,0,1.19,.045,.045,.39,gold);ob.rotation_euler.y=.65
  sphere(name+' feather',(x+.21,y,f+1.32),(.105,.035,.13),paper)
log('V7 fitted doorways and puzzle objects')

def kind(mat):
 n=mat.name.lower()
 if 'walnut horizontal' in n or 'oak board' in n:return 'woodH'
 if 'walnut' in n or 'brown wood' in n:return 'woodV'
 if any(k in n for k in ('plaster','cream','lime','sandstone','stone tile','marble','honed')):return 'stone'
 if any(k in n for k in ('linen','rug','leather','velvet','cloth','woven')):return 'fabric'
 if any(k in n for k in ('paper','sand','parchment')):return 'paper'
 if any(k in n for k in ('brass','bronze','iron','gold')):return 'metal'
 return 'plain'
def base(mat):
 n=mat.name.lower()
 if 'frosted' in n:return (.78,.87,.92)
 if mat.use_nodes:
  for node in mat.node_tree.nodes:
   if node.type=='VALTORGB':
    a,b=node.color_ramp.elements[0].color,node.color_ramp.elements[-1].color
    return tuple(max(.009,min(.98,(a[i]+b[i])*.54)) for i in range(3))
  bs=mat.node_tree.nodes.get('Principled BSDF')
  if bs:return tuple(bs.inputs['Base Color'].default_value[:3])
 return tuple(mat.diffuse_color[:3])
def door_group(ob):
 if zone!='hall':return 'static'
 if ob.get('moving_door'):return ob['moving_door']
 if not ob.name.startswith(('Walnut door leaf','Door raised panel','Door inset','Door brass knob','Door plaque','Open book relief','Compass relief','Compass arms','Envelope relief','Envelope lines')):return 'static'
 for name,sign,y in active:
  if sign*ob.location.x>2 and abs(ob.location.y-y)<.65:return name
 return 'static'
pivots={n:Vector((sgn*2.5,y+.595,0)) for n,sgn,y in active}
# Limit bevel tessellation for tiny details but retain curved furniture and shaped objects.
for ob in scene.objects:
 if ob.type=='MESH':
  for m in list(ob.modifiers):
   if m.type=='BEVEL':
    if m.width<.005 or ob.name.startswith(('Book','Individual oak board','Oak floorboard','Honed limestone field','Gilt spine line')):ob.modifiers.remove(m)
    else:m.segments=1
   elif m.type=='WEIGHTED_NORMAL':ob.modifiers.remove(m)
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
source=[]
verts=[];faces=[]
lights=[]
for ob in list(scene.objects):
 if ob.type=='LIGHT':
  d=ob.data
  lights.append((ob.location.copy(),tuple(d.color),float(d.energy),ob.rotation_euler.to_matrix()@Vector((0,0,-1)),d.type))
 if ob.type!='MESH':continue
 ev=ob.evaluated_get(deps);me=ev.to_mesh()
 if not len(me.vertices):ev.to_mesh_clear();continue
 me.calc_loop_triangles()
 mw=ob.matrix_world;nm=mw.to_3x3().inverted_safe().transposed()
 pv=[mw@v.co for v in me.vertices]
 offset=len(verts);verts.extend(pv)
 for tri in me.loop_triangles:faces.append(tuple(offset+i for i in tri.vertices))
 group=door_group(ob)
 for tri in me.loop_triangles:
  poly=me.polygons[tri.polygon_index]
  mat=(me.materials[poly.material_index] if len(me.materials) and poly.material_index<len(me.materials) else None)
  if mat is None:continue
  nn=[]
  for li in tri.loops:
   n=nm@me.corner_normals[li].vector;n.normalize();nn.append(n)
  source.append((group,kind(mat),base(mat),mat.name,[pv[i] for i in tri.vertices],nn,(nm@poly.normal).normalized()))
 ev.to_mesh_clear()
log('Original triangles',len(source),'lights',len(lights))
bvh=BVHTree.FromPolygons(verts,faces,all_triangles=True)
# Stable, soft illumination baked in linear RGB. Six hemisphere samples provide
# contact shadows; actual Blender light positions, colors and occluders produce local falloff.
cache={}
def shade(p,n):
 key=(round(p.x,3),round(p.y,3),round(p.z,3),round(n.x,2),round(n.y,2),round(n.z,2))
 if key in cache:return cache[key]
 origin=p+n*.014
 up=Vector((0,0,1)) if abs(n.z)<.8 else Vector((0,1,0))
 tangent=n.cross(up).normalized();bitangent=n.cross(tangent).normalized()
 occl=0.0
 for i in range(7):
  if i==0:ray=n
  else:
   a=i*math.tau/6;ray=(n*.65+(tangent*math.cos(a)+bitangent*math.sin(a))*.76).normalized()
  hit,_,_,dist=bvh.ray_cast(origin,ray,1.35)
  if hit is not None:occl+=max(0,1-dist/1.35)
 ao=1-.46*(occl/7)
 # A little indirect bounced light, stronger in upward-facing areas.
 amb=(.74+.12*max(0,n.z)) * ao
 c=[amb*.99,amb*.98,amb*.95]
 ranked=sorted(lights,key=lambda l: l[2]/(1+(l[0]-p).length_squared),reverse=True)[:5]
 for lp,lc,energy,ld,lt in ranked:
  delta=lp-origin;dist=delta.length
  if dist<.08:continue
  ray=delta/dist;lam=max(0,n.dot(ray))
  if lam<.035:continue
  orient=max(.15,(-ray).dot(ld)) if lt=='AREA' else 1
  power=(energy/(90*(1+dist*dist)))*lam*orient
  if power<.022:continue
  hit,_,_,dd=bvh.ray_cast(origin,ray,max(.01,dist-.22))
  visible=.18 if hit is not None else 1
  power=min(.8,power*visible)*ao
  for i in range(3):c[i]+=power*lc[i]
 val=tuple(min(1.8,max(.29,x)) for x in c);cache[key]=val
 return val
# Subdivide only broad faces, giving illumination smooth spatial gradients without
# tessellating the small books, filing labels, handles and detailed decorations.
buffers=defaultdict(lambda:{'v':[],'f':[],'uv':[],'c':[],'n':[],'idx':{}})
def project(p,fn,k):
 ax=max(range(3),key=lambda i:abs(fn[i]))
 if ax==2:u,v=p.x,p.y
 elif ax==1:u,v=p.x,p.z
 else:u,v=p.y,p.z
 if k=='woodV':return (u*1.6,v*.45)
 if k=='woodH':return (u*.45,v*1.6)
 return (u*.75,v*.75)
def emit(tri,norm,group,k,col,matname,fn):
 b=buffers[group,k];pivot=pivots[group] if group!='static' else Vector()
 indices=[]
 for p,n in zip(tri,norm):
  uv=project(p,fn,k)
  lighting=shade(p,n)
  if 'lampshade' in matname.lower() or 'frosted' in matname.lower():lighting=(1.15,1.10,1.02)
  color=tuple(min(.98,max(.004,col[i]*lighting[i])) for i in range(3))+(1.,)
  rel=p-pivot
  key=tuple(round(x,5) for x in rel)+tuple(round(x,4) for x in n)+tuple(round(x,4) for x in uv)+tuple(round(x,4) for x in color[:3])
  ix=b['idx'].get(key)
  if ix is None:
   ix=len(b['v']);b['idx'][key]=ix;b['v'].append(tuple(rel));b['uv'].append(uv);b['c'].append(color);b['n'].append(tuple(n))
  indices.append(ix)
 b['f'].append(tuple(indices))
def subdiv(tri,norm,args,depth=0):
 pairs=[(0,1),(1,2),(2,0)]
 a,b=max(pairs,key=lambda ab:(tri[ab[0]]-tri[ab[1]]).length_squared)
 threshold=.72 if zone=='hall' else .66
 if depth<10 and (tri[a]-tri[b]).length_squared>threshold**2:
  c=3-a-b;mid=(tri[a]+tri[b])*.5;mn=(norm[a]+norm[b]).normalized()
  subdiv([tri[a],mid,tri[c]],[norm[a],mn,norm[c]],args,depth+1)
  subdiv([mid,tri[b],tri[c]],[mn,norm[b],norm[c]],args,depth+1)
 else:emit(tri,norm,*args)
for i,(group,k,col,mn,tri,ns,fn) in enumerate(source):
 subdiv(tri,ns,(group,k,col,mn,fn))
 if i and i%40000==0:log('Baking',i,'/',len(source))
log('Bake vertices',sum(len(b['v']) for b in buffers.values()),'triangles',sum(len(b['f']) for b in buffers.values()),'time',round(time.time()-start,1))
# Replace source scene with merged optimized meshes. Store world-space UVs for subtle
# material grain and glTF vertex colours for baked light. Door groups have precise hinges.
for o in list(scene.objects):bpy.data.objects.remove(o,do_unlink=True)
root=bpy.data.collections.new('Villa '+zone);scene.collection.children.link(root)
mats={}
for _,k in buffers:
 if k in mats:continue
 mat=bpy.data.materials.new('Baked_'+k);mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(1,1,1,1);bs.inputs['Roughness'].default_value=.85
 mats[k]=mat
parents={}
for group,k in buffers:
 if group!='static' and group not in parents:
  e=bpy.data.objects.new('Door_'+group,None);root.objects.link(e);e.location=pivots[group];parents[group]=e
for (group,k),b in buffers.items():
 if not b['f']:continue
 me=bpy.data.meshes.new(zone+'_'+group+'_'+k);me.from_pydata(b['v'],[],b['f']);me.update()
 ob=bpy.data.objects.new(me.name,me);root.objects.link(ob);ob.data.materials.append(mats[k])
 if group!='static':ob.parent=parents[group]
 # Respect the original geometry normals and bake data.
 for poly in me.polygons:poly.use_smooth=True
 me.normals_split_custom_set_from_vertices(b['n'])
 uv=me.uv_layers.new(name='UVMap');uv.uv.foreach_set('vector',[v for loop in me.loops for v in b['uv'][loop.vertex_index]])
 cl=me.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT');cl.data.foreach_set('color',[v for c in b['c'] for v in c])
 me.color_attributes.active_color=cl
 # Explicitly link vertex color to base color so glTF writes COLOR_0.
 if not mats[k].node_tree.nodes.get('Baked vertex light'):
  node=mats[k].node_tree.nodes.new('ShaderNodeVertexColor');node.name='Baked vertex light';node.layer_name='Color'
  mats[k].node_tree.links.new(node.outputs['Color'],mats[k].node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
bpy.context.view_layer.update()
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(out),export_format='GLB',export_yup=True,export_materials='EXPORT',export_normals=True,export_texcoords=True,export_vertex_color='ACTIVE',export_lights=False,export_cameras=False)
log('Exported',out,os.path.getsize(out),round(time.time()-start,1))
