import bpy,sys,os,math
from mathutils import Vector
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=src)
s=bpy.context.scene
def mat(prefix):
 return next(m for m in bpy.data.materials if m.name.startswith(prefix))
def box(n,xyz,d,m,bev=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bev:
  b=o.modifiers.new('Soft edges','BEVEL');b.width=bev;b.segments=2
 return o
ivory=mat('Lime plaster');cream=mat('Cream stone');walnut=mat('Walnut horizontal');blue=mat('Frosted luminous')
# Open the panorama wall and retain its side windows. Central real portal in the north wall.
for o in list(s.objects):
 if o.name.startswith(('Gallery north wall','North daylight panorama','Gallery glazed mullion','Gallery glazed rail','Gallery north raised wainscot','Gallery wainscot inset','Gallery north dado crown')):bpy.data.objects.remove(o,do_unlink=True)
for sign in [-1,1]:
 x=sign*2.99
 box('North portal masonry',(x,25.76,5.08),(3.22,.24,3.76),ivory)
 box('North wing window',(sign*2.8,25.60,5.42),(2.10,.045,1.92),blue)
 for dx in [-1.1,0,1.1]:box('Window mullion',(sign*2.8+dx,25.52,5.42),(.10,.15,2.02),walnut,.01)
 for z in [4.42,5.42,6.42]:box('Window transom',(sign*2.8,25.52,z),(2.25,.15,.10),walnut,.01)
 for j in range(2):box('North dado carved panel',(sign*(2.1+j*1.45),25.53,3.72),(1.29,.16,.92),walnut,.012)
 box('North dado rail',(x,25.49,4.18),(3.20,.16,.12),walnut,.012)
 box('Stair doorway jamb',(sign*1.29,25.76,4.48),(.24,.40,2.56),cream,.02)
box('Stair doorway lintel',(0,25.76,6.65),(2.78,.4,.70),ivory)
box('Stair doorway carved cornice',(0,25.62,5.93),(2.84,.40,.18),cream,.03)
# Clear original gallery edge and bridge the first riser.
box('Connecting threshold',(0,25.72,3.14),(2.55,.65,.12),cream,.012)
s.camera=bpy.data.objects.get('CAM_Landing');s.camera.location=(0,21,4.87);s.camera.rotation_euler=(Vector((0,26.8,4.9))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.lens=19
bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
