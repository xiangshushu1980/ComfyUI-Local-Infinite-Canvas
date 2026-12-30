import bpy,json
from pathlib import Path
o=bpy.data.objects.get("Studio11_Gaussian_5M")
assert o and o.type=="POINTCLOUD"
d=o.data
r={"blender":bpy.app.version_string,"object":o.name,"pointCount":len(d.points),"attributes":[{"name":a.name,"data_type":a.data_type,"domain":a.domain,"length":len(a.data)} for a in d.attributes],"customProps":list(d.keys()),"objectProps":list(o.keys()),"modifiers":[{"name":m.name,"type":m.type} for m in o.modifiers],"worldMatrix":[list(row) for row in o.matrix_world],"dataBounds":[list(v) for v in o.bound_box],"file":bpy.data.filepath}
p=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p9-portal-route-20261123/studio11_attrs.json");p.write_text(json.dumps(r,indent=2))
print("ATTR_REPORT",json.dumps(r)[:6000],flush=True)
