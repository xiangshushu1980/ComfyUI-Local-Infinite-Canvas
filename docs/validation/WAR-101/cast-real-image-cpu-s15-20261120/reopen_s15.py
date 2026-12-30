#!/usr/bin/env python3
"""S15 independent 2nd Blender process: reopen edited candidate source scene,
validate packed reference and exclusive candidate visibility. No rendering.
"""
from pathlib import Path
import bpy,json,sys,math,time
p=Path(sys.argv[sys.argv.index('--')+1]);start=time.monotonic()
bpy.ops.wm.open_mainfile(filepath=str(p))
sc=bpy.context.scene
parts={}
for key in ('S9_original_proxy','slats','panel','low'):
 root=bpy.data.objects.get('PoseRoot_'+key)
 assert root is not None
 objs=[x for x in bpy.data.objects if x.parent==root and x.type=='MESH']
 parts[key]=dict(mesh_count=len(objs),visible=sum(not o.hide_render for o in objs),
    render_hidden=bool(root.hide_render),mesh_triangles=sum(len(x.data.polygons) for x in objs))
 assert len(objs)==(8 if key in ('panel','low') else 12)
 assert root.hide_render==(key!='slats')
 assert all(o.hide_render==(key!='slats') for o in objs)
assert sc.camera.name=='CAM_DA3_estimated_source'
assert sc.render.engine=='CYCLES' and sc.cycles.device=='CPU'
assert sc.render.resolution_x==1024 and sc.render.resolution_y==576
assert any(im.name.endswith('qwen_source.png') and bool(im.packed_file) for im in bpy.data.images)
fx=sc.camera.data.lens/sc.camera.data.sensor_width*1024
assert abs(fx-718.2027166604291)<.001
r=dict(status='REOPEN_PASS',blender=bpy.app.version_string,source=p.name,
  mesh_candidates=parts,default_visible='slats',
  camera_name=sc.camera.name,fx_px=fx,
  K_status='DA3-estimated not calibrated true camera',
  cycles_device=sc.cycles.device,elapsed_seconds=round(time.monotonic()-start,3),
  source_image_packed=True)
(p.parent/'reopen_result.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
print('S15_REOPEN_PASS',json.dumps(r),flush=True)
