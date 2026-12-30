import bpy,json,math,time
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
T0=time.perf_counter()
O=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
rpt=json.loads((O/"p3_blender_report_follow.json").read_text())
mesh=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
actor=bpy.data.objects["P3_KinematicPerson_Capsule"]
cam=bpy.data.objects["P3_Studio11_AutoCam_Baked"]

S=bpy.context.scene
vworld=[mesh.matrix_world@v.co for v in mesh.data.vertices]
# Exclude z<0.45m faces, keeping original rough mesh high obstacles and wall surfaces.
# We must not mistake floor contacts for lateral obstruction.
faces=[tuple(p.vertices) for p in mesh.data.polygons if max(vworld[i].z for i in p.vertices)>.45]
meshr=BVHTree.FromPolygons(vworld,faces,all_triangles=False,epsilon=1e-6)
print("BVH_WORLD",len(vworld),len(faces),"kept of",len(mesh.data.polygons),flush=True)
actfaces=[tuple(p.vertices) for p in actor.data.polygons]
report={"method":"world-space BVHTree polygon overlap with source 15cm P10 mesh after explicitly excluding surface polygons entirely <=z0.45m",
 "meshVertices":len(vworld),"meshFacesKept":len(faces),"actorFaces":len(actfaces),"caveats":["Original sampled 15cm mesh has limited geometry accuracy; excluding low floor also excludes low furniture legs <=0.45m","Triangle overlap does not test visually hidden objects or surfaces not reconstructed by GS","Kinematic capsule is a keyed Blender rigid body; not a dynamic Bullet collision response simulation"],"actorOverlapFrames":[],"camOcclusionFrames":[],"targetOutsideCameraFov":[]}
lensradius=float(rpt["actor"]["radius"])
assert S.frame_end==169
for frame in range(1,170):
 S.frame_set(frame)
 actor_eval=actor.evaluated_get(bpy.context.evaluated_depsgraph_get())
 verts=[actor_eval.matrix_world@v.co for v in actor.data.vertices]
 bvh=BVHTree.FromPolygons(verts,actfaces,all_triangles=False,epsilon=1e-6)
 overlaps=bvh.overlap(meshr)
 if overlaps:report['actorOverlapFrames'].append({"frame":frame,"trianglePairCount":len(overlaps)})
 c=cam.evaluated_get(bpy.context.evaluated_depsgraph_get())
 pos=c.matrix_world.translation.copy()
 target=actor_eval.matrix_world.translation.copy()
 target.z=1.45
 ray=target-pos
 length=ray.length
 view=c.matrix_world.to_quaternion()@Vector((0,0,-1))
 delta=math.degrees(view.angle(ray))
 if delta>math.degrees(cam.data.angle_x/2):
  report['targetOutsideCameraFov'].append({"frame":frame,"cameraCenterAngleDeg":round(delta,2),"horizontalFovHalfDeg":round(math.degrees(cam.data.angle_x/2),2)})
 hit=meshr.ray_cast(pos,ray.normalized(),max(0,length-.15))
 if hit[0] is not None:
  report['camOcclusionFrames'].append({"frame":frame,"meshHitPosition":[round(float(v),3) for v in hit[0]],"hitDistanceM":round(float(hit[3]),3),"targetDistanceM":round(length,3)})
sep=[math.hypot(a[0]-c[0],a[1]-c[1]) for a,c in zip(rpt["actorPaths"],rpt["cameraPaths"])]
report["minCameraActorHorizontalSeparationM"]=round(min(sep),4)
report["cameraActorUnder0p55mFrames"]=sum(d<.55 for d in sep)
report["cameraFollowTarget"]="moving actor approximate head z=1.45m"
report["actorOverlapFrameCount"]=len(report["actorOverlapFrames"])
report["cameraOcclusionFrameCount"]=len(report["camOcclusionFrames"])
report["targetOutsideFovFrameCount"]=len(report["targetOutsideCameraFov"])
report['status']="PASS_3D_MESH_INTERSECTION_FILTERED_FLOOR" if report["actorOverlapFrameCount"]==0 and report["cameraOcclusionFrameCount"]==0 and report["targetOutsideFovFrameCount"]==0 and report["cameraActorUnder0p55mFrames"]==0 else "FAIL_VISUAL_OR_GEOMETRY_CONSTRAINTS"
report['seconds']=round(time.perf_counter()-T0,3)
(O/'p3_follow_true_mesh_view_qa.json').write_text(json.dumps(report,indent=2))
print("WAR121_P3_MESH_VIEW_QA",json.dumps({k:v for k,v in report.items() if k not in ("actorOverlapFrames","camOcclusionFrames","targetOutsideCameraFov")} ),"actorExamples",report["actorOverlapFrames"][:5],"occlusionExamples",report["camOcclusionFrames"][:5],"fovExamples",report["targetOutsideCameraFov"][:5],flush=True)
