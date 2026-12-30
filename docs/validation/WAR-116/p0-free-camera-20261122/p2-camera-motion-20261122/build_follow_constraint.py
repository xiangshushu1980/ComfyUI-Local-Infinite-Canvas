import bpy,json,time,math,traceback
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p6-follow-constraint-20261122")
OUT.mkdir(parents=True,exist_ok=True)
S=bpy.context.scene
R={"source":bpy.data.filepath,"frameRange":[1,141],"status":"START"}
try:
 assert "WAR116_P4_Studio11_CameraMovementSuite" in bpy.data.filepath
 assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
 target=bpy.data.objects.new("WAR116_P6_TargetAnimated",None)
 S.collection.objects.link(target)
 for f,y in [(1,-1.15),(71,-0.75),(141,-0.25)]:
  target.location=(2.6,y,1.50)
  target.keyframe_insert(data_path="location",frame=f)
 cam_data=bpy.data.cameras.new("WAR116_P6_FollowLive_Data");cam_data.lens=22.0
 cam=bpy.data.objects.new("WAR116_P6_FollowLive",cam_data);S.collection.objects.link(cam)
 cam.location=(1.65,0.65,0.22)
 follow=cam.constraints.new("CHILD_OF");follow.name="FollowTargetOffset";follow.target=target
 track=cam.constraints.new("TRACK_TO");track.name="TrackToTarget";track.target=target;track.track_axis="TRACK_NEGATIVE_Z";track.up_axis="UP_Y"
 S.frame_set(1); bpy.context.view_layer.update()
 poses=[]
 for f in range(1,142):
  S.frame_set(f);bpy.context.view_layer.update()
  mat=cam.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
  poses.append({"frame":f,"loc":[float(v) for v in mat.translation],"quat":[float(q) for q in mat.to_quaternion()]})
 baked=bpy.data.objects.new("WAR116_P6_Follow_Baked",cam_data.copy());S.collection.objects.link(baked)
 baked.rotation_mode="QUATERNION"
 for item in poses:
  baked.location=item["loc"];baked.rotation_quaternion=item["quat"]
  baked.keyframe_insert(data_path="location",frame=item["frame"])
  baked.keyframe_insert(data_path="rotation_quaternion",frame=item["frame"])
 deviations=[]
 for item in poses:
  f=item["frame"];S.frame_set(f)
  mat=baked.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
  deviations.append((Vector(item["loc"])-mat.translation).length)
 R.update({"status":"PASS","target":target.name,"live":cam.name,"baked":baked.name,"constraints":[c.type for c in cam.constraints],
 "maxBakeLocationError":max(deviations),"samplePose":[poses[i-1] for i in (1,71,141)]})
 assert max(deviations)<0.00001
 assert len(baked.constraints)==0
 S.camera=baked
 output=OUT/"WAR116_P6_Studio11_FollowConstraint_Baked_141f.blend"
 bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
 R["output"]=str(output)
 print("P6_FOLLOW_PASS",json.dumps({"frames":len(poses),"maxError":max(deviations),"constraints":R["constraints"]}),flush=True)
except Exception:
 R["status"]="FAILED";R["error"]=traceback.format_exc();print(R["error"],flush=True);raise
finally:
 (OUT/"follow-report.json").write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
