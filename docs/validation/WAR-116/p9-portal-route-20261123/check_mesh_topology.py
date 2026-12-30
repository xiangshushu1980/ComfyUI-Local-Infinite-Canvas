import bpy,bmesh,json
from pathlib import Path
base=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123")
o=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
bm=bmesh.new();bm.from_mesh(o.data)
counts={"vertices":len(bm.verts),"faces":len(bm.faces),"edges":len(bm.edges),"boundaryEdges":sum(e.is_boundary for e in bm.edges),"nonManifoldEdges":sum(not e.is_manifold for e in bm.edges),"wireEdges":sum(e.is_wire for e in bm.edges),"closedManifold":all(e.is_manifold for e in bm.edges)}
bm.free()
(base/"mesh_topology_report.json").write_text(json.dumps(counts,indent=2))
print("P10_TOPOLOGY",json.dumps(counts),flush=True)
