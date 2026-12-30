"""WAR-95 stage B -- one scoped Shot02 camera proposal, invoked via Blender MCP.
All paths are derived from this script; never modifies baseline or any frozen source.
"""
import bpy, json, hashlib
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parents[1]
RUN=P/"run1"
spec=json.loads((RUN/"scene-spec.json").read_text(encoding="utf8"))
patch=spec["proposedPatch"]
base=RUN/"baseline.blend"
cand=RUN/"candidate.blend"
assert base.is_file() and not cand.exists(), "candidate already exists; do not overwrite"
base_hash=hashlib.sha256(base.read_bytes()).hexdigest()
assert patch["baseRevision"]=="baseline-v0"
assert patch["targetId"]=="camera:shot02"
assert set(patch["allowedProperties"])=={"location","rotation_euler"}
# Explicit input fingerprint written by the background builder.
assert json.loads((RUN/"build-result.json").read_text(encoding="utf8"))["sourceSha256"] == hashlib.sha256((RUN/"scene-spec.json").read_bytes()).hexdigest()
# Open the independent baseline only in the leased/isolated MCP Blender process.
bpy.ops.wm.open_mainfile(filepath=str(base))
sc=bpy.context.scene
assert sc.get("clab_scene_id")==spec["sceneId"]
assert sc.get("clab_input_sha256")==hashlib.sha256((RUN/"scene-spec.json").read_bytes()).hexdigest()
assert sc.render.engine=="CYCLES" and sc.cycles.device=="CPU"
objs={o["clab_id"]:o for o in sc.objects if "clab_id" in o}
assert len(objs)==len(sc.objects)==len(set(objs))
camera=objs["camera:shot02"]
other=objs["camera:shot03"]
assert camera.type=="CAMERA" and other.type=="CAMERA"
assert not camera.animation_data and not other.animation_data
sc.frame_set(20);bpy.context.view_layer.update()
old_pos=camera.location.copy()
old_rot=camera.rotation_euler.copy()
old_lens=camera.data.lens
other_mat=other.matrix_world.copy()
other_lens=other.data.lens
# No random distance: interpret "left" as local camera -X, in meters.
left_world=camera.matrix_world.to_quaternion() @ Vector((-1,0,0))
amount=abs(float(patch["localCameraXDeltaMeters"]))
assert 0<amount<=0.25 and patch["localCameraXDeltaMeters"]<0
camera.location=old_pos+left_world*amount
aim=Vector(camera["clab_aim"])
camera.rotation_euler=(aim-camera.location).to_track_quat("-Z","Y").to_euler()
bpy.context.view_layer.update()
assert camera.data.lens==old_lens
assert list(other.matrix_world)==list(other_mat) and other.data.lens==other_lens
assert (camera.location-old_pos).length>0.20
sc.camera=camera
bpy.ops.wm.save_as_mainfile(filepath=str(cand),check_existing=False)
out={"commandId":patch["commandId"],"status":"MCP_PATCH_SAVED","sourceCase":spec["sourceCase"],
     "baseHash":base_hash,"candidate":str(cand),"allowedChangedId":"camera:shot02",
     "deltaLocalCameraX":patch["localCameraXDeltaMeters"],
     "deltaWorldXYZ":[round(float(x),7) for x in camera.location-old_pos],
     "oldPosition":[round(float(x),7) for x in old_pos],
     "newPosition":[round(float(x),7) for x in camera.location],
     "oldEuler":[round(float(x),7) for x in old_rot],
     "newEuler":[round(float(x),7) for x in camera.rotation_euler],
     "otherCameraUnaffected":True,"sceneSaved":True,
     "notFormalApproval":True}
(RUN/"mcp-patch-result.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("WAR95_MCP_PATCH_SAVED",patch["commandId"],out["deltaWorldXYZ"],str(cand),flush=True)
