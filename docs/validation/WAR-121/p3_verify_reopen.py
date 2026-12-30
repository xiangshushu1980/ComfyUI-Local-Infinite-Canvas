import bpy,json,math,hashlib,time
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
report=json.loads((OUT/"p3_blender_report_follow.json").read_text())
qa=json.loads((OUT/"p3_follow_true_mesh_view_qa.json").read_text())
S=bpy.context.scene
assert bpy.app.version[:2]==(5,3),bpy.app.version_string
assert S.frame_start==1 and S.frame_end==169 and S.render.fps==24
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
a=bpy.data.objects["P3_KinematicPerson_Capsule"]
c=bpy.data.objects["P3_Studio11_AutoCam_Baked"]
assert S.camera==c
assert a.rigid_body.collision_shape=="CAPSULE" and a.rigid_body.kinematic and a.rigid_body.type=="ACTIVE"
assert a.animation_data and a.animation_data.action
assert c.animation_data and c.animation_data.action
assert qa["actorOverlapFrameCount"]==qa["cameraOcclusionFrameCount"]==qa["targetOutsideFovFrameCount"]==0
assert qa["cameraActorUnder0p55mFrames"]==0
checks=[];maxdelta=0.
for fr in (1,18,35,60,85,110,135,169):
 S.frame_set(fr)
 deps=bpy.context.evaluated_depsgraph_get()
 pa=a.evaluated_get(deps).matrix_world.translation
 pc=c.evaluated_get(deps).matrix_world.translation
 oldpa=Vector(report['actorPaths'][fr-1]);oldpc=Vector(report['cameraPaths'][fr-1])
 delta=max((pa-oldpa).length,(pc-oldpc).length);maxdelta=max(maxdelta,delta)
 checks.append({"frame":fr,"actor":[round(float(v),4) for v in pa],"camera":[round(float(v),4) for v in pc],"maxReopenPosDeltaM":delta})
assert maxdelta<0.0005,maxdelta
animobjects=[o.name for o in bpy.data.objects if o.name.startswith('P3_')]
active=[o.name for o in bpy.data.objects if o.rigid_body and o.rigid_body.enabled]
old_disabled=[o.name for o in bpy.data.objects if o.rigid_body and not o.rigid_body.enabled]
assert all(name in animobjects for name in ('P3_Studio11_AutoCam_Baked','P3_KinematicPerson_Capsule'))
assert len(old_disabled)==10
assert len(active)==8,(len(active),active)
assert abs(report["camera"]["maxRigToBakedPositionDeltaM"])<1e-8
record={
 "status":"REOPEN_CHECK_PASS","file":bpy.data.filepath,"blender":bpy.app.version_string,
 "frameRange":[S.frame_start,S.frame_end],"fps":S.render.fps,"sourceSplatCount":5000000,
 "activeRigidBodyCount":len(active),"activeRigidBodies":active,"retainedDisabledBaselines":len(old_disabled),
 "actorRigidBodyKinematicCapsule":True,"autoCamBaked":c.name,
 "autoCamCurve":report["camera"]["autoCamCurve"],
 "rigBakePosDeviationM":report["camera"]["maxRigToBakedPositionDeltaM"],
 "meshIntersectionsFilteredFloor":qa["actorOverlapFrameCount"],
 "cameraActorUnder0p55mFrames":qa["cameraActorUnder0p55mFrames"],
 "cameraOccludedFrames":qa["cameraOcclusionFrameCount"],
 "outsideFovFrames":qa["targetOutsideFovFrameCount"],
 "samples":checks,"maxReopenPositionDeltaM":maxdelta
}
(OUT/"p3_final_reopen_receipt.json").write_text(json.dumps(record,indent=2))
print("P3_FINAL_REOPEN_PASS",json.dumps({k:v for k,v in record.items() if k!="samples"})[:4000],flush=True)
