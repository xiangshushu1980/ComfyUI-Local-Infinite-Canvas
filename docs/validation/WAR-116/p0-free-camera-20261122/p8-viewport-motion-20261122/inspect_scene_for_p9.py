import bpy,json
from pathlib import Path
s=bpy.context.scene
objects=[]
for o in bpy.data.objects:
 d={"name":o.name,"type":o.type,"loc":[round(float(x),3) for x in o.location],"dimensions":[round(float(x),3) for x in o.dimensions],"hide_viewport":o.hide_viewport}
 if o.type=="MESH":d["verts"]=len(o.data.vertices);d["faces"]=len(o.data.polygons)
 if o.type=="POINTCLOUD":d["points"]=len(o.data.points)
 objects.append(d)
r={"scene":s.name,"filepath":bpy.data.filepath,"objects":objects,"collections":[c.name for c in bpy.data.collections],"frame":[s.frame_start,s.frame_end],"camera":s.camera.name if s.camera else None}
p=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p9-scene-inspection-20261123.json")
p.write_text(json.dumps(r,ensure_ascii=False,indent=2))
print("P9_INSPECT",json.dumps(r,ensure_ascii=False)[:12000],flush=True)
