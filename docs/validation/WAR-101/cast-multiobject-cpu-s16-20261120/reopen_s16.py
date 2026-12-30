#!/usr/bin/env python3
"""Second fresh Blender 5.2 CPU process reopens four-object S16 edit scene."""
import json,sys,math,time
from pathlib import Path
import bpy
start=time.monotonic()
blend=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.open_mainfile(filepath=str(blend))
scene=bpy.context.scene
assert scene.render.engine=='CYCLES' and scene.cycles.device=='CPU'
assert (scene.render.resolution_x,scene.render.resolution_y)==(1024,576)
expected={'chair_front_left':12,'chair_front_right':12,'chair_back_left':8,'dining_table':6}
actual={}
for k,n in expected.items():
 r=bpy.data.objects.get('Root_'+k);assert r is not None
 children=[o for o in bpy.data.objects if o.parent==r and o.type=='MESH']
 assert len(children)==n,(k,len(children),n)
 assert all(not o.hide_render for o in children)
 actual[k]=dict(meshes=n,triangles=sum(len(o.data.polygons) for o in children),
  rootWorld=[list(row) for row in r.matrix_world],visible=True)
assert len([o for o in bpy.data.objects if o.name.startswith('Root_')])==4
assert scene.camera.name=='CAM_SHARED_DA3_S16'
assert any(bool(im.packed_file) and im.name.endswith('qwen_source.png') for im in bpy.data.images)
K=json.loads((blend.parent/'multi_object_result.json').read_text())['global_camera_K_DA3_estimate']
fx_actual=scene.camera.data.lens/scene.camera.data.sensor_width*scene.render.resolution_x
assert abs(fx_actual-K['fx'])<.01
report=dict(status='REOPEN_PASS',BlenderVersion=bpy.app.version_string,
 engine=scene.render.engine,renderDevice=scene.cycles.device,
 rootCount=4,meshes=actual,sharedCamera=scene.camera.name,
 fxActual=fx_actual,fxDA3_Estimated=K['fx'],packedSource=True,
 seconds=round(time.monotonic()-start,3),
 caveat='Saved Blender scene is editable, but camera is DA3 estimated and mesh shapes are hypotheses')
(blend.parent/'reopen_s16_result.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('S16_REOPEN_PASS',json.dumps({k:v['meshes'] for k,v in actual.items()}),flush=True)
