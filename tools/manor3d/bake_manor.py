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
