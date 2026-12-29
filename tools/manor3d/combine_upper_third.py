import bpy,sys,os
from mathutils import Vector
upper,third,out,render=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=upper);s=bpy.context.scene
with bpy.data.libraries.load(third,link=False) as (src,dst):dst.objects=[n for n in src.objects if not n.startswith('CAM_')]
coll=bpy.data.collections.new('Third storey | three chambers');s.collection.children.link(coll)
for ob in dst.objects:
 if ob:coll.objects.link(ob)
cam=bpy.data.objects['CAM_Landing'];cam.location=(0,19.05,4.87);cam.rotation_euler=(Vector((0,25.8,4.95))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=13.5;s.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=900;s.render.resolution_y=562;s.render.resolution_percentage=100;s.render.filepath=render;bpy.ops.render.render(write_still=True)
