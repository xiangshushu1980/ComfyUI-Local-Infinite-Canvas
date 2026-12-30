#!/usr/bin/env python3
"""S15: export only existing saved S14 Blender CPU scene occluder triangles as evidence."""
import bpy,json,sys,os
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
p=Path(args[0]);outdir=Path(args[1])
bpy.ops.wm.open_mainfile(filepath=str(p))
dg=bpy.context.evaluated_depsgraph_get()
v=[];t=[];parts=[]
for obj in bpy.data.objects:
 if obj.type!='MESH' or not obj.name.startswith('Foreground_'):continue
 evaluation=obj.evaluated_get(dg);mesh=evaluation.to_mesh();mesh.calc_loop_triangles()
 start=len(v);m=obj.matrix_world
 v.extend([list(m@vert.co) for vert in mesh.vertices])
 t.extend([[start+i for i in tri.vertices] for tri in mesh.loop_triangles])
 parts.append(dict(name=obj.name,vertices=len(mesh.vertices),triangles=len(mesh.loop_triangles)))
 evaluation.to_mesh_clear()
assert len(parts)==3 and len(t)>24
out=dict(vertices=v,triangles=t,parts=parts,source_blend=p.name,
 disclaimer='Existing S14 Blender CPU geometry; only foreground table parts; no inference')
(outdir/'table_occluder_mesh.json').write_text(json.dumps(out,indent=2)+'\n')
print('TABLE_OCCLUDER_EXPORTED',json.dumps({'parts':parts,'vertices':len(v),'triangles':len(t)}))
