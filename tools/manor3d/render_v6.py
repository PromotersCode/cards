import bpy,sys,os
out=sys.argv[sys.argv.index('--')+1];mode=sys.argv[sys.argv.index('--')+2]
os.makedirs(out,exist_ok=True);s=bpy.context.scene;s.render.resolution_x=768;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False
cams=[('CAM_Landing','landing-v6')] if mode=='upper' else [('CAM_Stairs2','stairs2'),('CAM_Landing2','landing2'),('CAM_Stars','observatory'),('CAM_Relic','relicroom'),('CAM_Mechanism','workshop')]
for cam,n in cams:
 s.camera=bpy.data.objects[cam];s.render.filepath=os.path.join(out,n+'.png');bpy.ops.render.render(write_still=True);print('Rendered',n,flush=True)
