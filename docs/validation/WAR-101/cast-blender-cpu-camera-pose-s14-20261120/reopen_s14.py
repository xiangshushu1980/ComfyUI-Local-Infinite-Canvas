#!/usr/bin/env python3
"""Isolated Blender second-process S14 .blend reopen and CPU/renderability audit."""
import bpy, json, sys, math, os, time
from pathlib import Path
blend=sys.argv[sys.argv.index("--")+1]
assert os.path.isfile(blend),blend
t=time.monotonic()
bpy.ops.wm.open_mainfile(filepath=blend)
sc=bpy.context.scene
roots={name:bpy.data.objects.get('ChairRoot_'+name) for name in ('slats','panel','low')}
assert all(roots.values())
parts={name:[o for o in bpy.data.objects if o.parent==roots[name] and o.type=='MESH'] for name in roots}
assert len(parts['slats'])==12 and len(parts['panel'])==8 and len(parts['low'])==8, {k:len(v) for k,v in parts.items()}
assert sc.render.engine=='CYCLES' and sc.cycles.device=='CPU'
assert len([x for x in parts['slats'] if not x.hide_render])==12
assert all(x.hide_render for name in ('panel','low') for x in parts[name])
assert abs(roots['slats'].location.x+.32)<1e-4
assert abs(roots['slats'].location.y-.32)<1e-4
assert abs(math.degrees(roots['slats'].rotation_euler.z)-25)<1e-4
assert sc.camera.name=='Camera_K_gt'
W=sc.render.resolution_x;H=sc.render.resolution_y
fov=2*math.degrees(math.atan((W/2)/(sc.camera.data.lens/sc.camera.data.sensor_width*W)))
assert abs(fov-58.)<1e-4
data=dict(status='REOPEN_PASS',blender=bpy.app.version_string,camera=sc.camera.name,
  engine=sc.render.engine,cycles_device=sc.cycles.device,
  fov_x_deg=fov,resolution=[W,H],mesh_parts={k:len(v) for k,v in parts.items()},
  visible_mesh_children={k:sum(not obj.hide_render for obj in v) for k,v in parts.items()},
  original_pose=dict(location=list(roots['slats'].location),rotation_rad=list(roots['slats'].rotation_euler)),
  elapsed_sec=round(time.monotonic()-t,3),
  notes='saved .blend reopened in a fresh Blender process; no GPU/device selection and no rendering done in reopen')
p=Path(blend).with_name('reopen-audit.json')
p.write_text(json.dumps(data,indent=2)+'\n')
print('S14_REOPEN_PASS',json.dumps(data),flush=True)
