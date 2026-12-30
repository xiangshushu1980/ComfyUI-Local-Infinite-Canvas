# WAR-116 P0 reproducible no-GPU Blender 5.3 test
# All output goes to dedicated WAR116 files; no changes to WAR105 source.
import bpy, json, math, time, traceback
from pathlib import Path
from mathutils import Vector
from datetime import datetime
OUT = Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
OUT.mkdir(parents=True, exist_ok=True)
t0 = time.perf_counter()
S = bpy.context.scene
S.frame_start = 1
S.frame_end = 145
S.render.fps = 24
S.render.resolution_x = 960
S.render.resolution_y = 540
S.render.engine = 'BLENDER_WORKBENCH'
REPORT = {"blender": bpy.app.version_string, "start_utc": datetime.utcnow().isoformat() + "Z", "addons": list(bpy.context.preferences.addons.keys()), "steps": {}, "output": str(OUT)}
def note(k,v):
    REPORT["steps"][k] = v
    print("WAR116", k, json.dumps(v, ensure_ascii=False), flush=True)
def checkpoint(label):
    note("elapsed_"+label, round(time.perf_counter() - t0, 3))
def sample(o, frames):
    r = {}
    for f in frames:
        S.frame_set(f)
        bpy.context.view_layer.update()
        m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
        r[str(f)] = {"loc": [round(float(v), 6) for v in m.translation], "quat": [round(float(v), 7) for v in m.to_quaternion()], "lens": round(float(o.data.lens), 5) if o.type == "CAMERA" else None}
    return r
def distance(a,b):
    return (Vector(a) - Vector(b)).length
def active(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

try:
    assert "bl_ext.blender_org.autocam" in bpy.context.preferences.addons
    assert "bl_ext.blender_org.add_camera_rigs" in bpy.context.preferences.addons
    checkpoint("load")
    # Add Camera Rigs: actually invoke rig-build operators and control animated bones
    res = bpy.ops.object.build_camera_rig(mode="DOLLY")
    assert res == {'FINISHED'}, res
    dolly_rig = bpy.context.view_layer.objects.active
    dolly_cam = S.camera
    assert dolly_rig.type == 'ARMATURE' and dolly_cam.type == 'CAMERA'
    assert all(n in dolly_rig.pose.bones for n in ('Root','Aim','Camera','Camera_Offset'))
    dolly_rig.name = "WAR116_DollyRig"
    dolly_cam.name = "WAR116_DollyCamera"
    dolly_rig.pose.bones["Camera"]["lens"] = 35.0
    for f, x, y in [(1,2.5,-1.8),(37,2.3,-0.7),(73,2.0,0.3),(109,1.5,1.0),(145,0.8,1.7)]:
        dolly_rig.location = (x,y,0.0)
        dolly_rig.keyframe_insert(data_path="location",frame=f)
        bone=dolly_rig.pose.bones["Aim"]
        bone.location=(0.3-x,0.2-y,1.5)
        bone.keyframe_insert(data_path="location",frame=f)
    dolly_sample = sample(dolly_cam,[1,37,73,109,145])
    assert distance(dolly_sample['1']['loc'],dolly_sample['145']['loc']) > 0.25
    note("add_dolly",{"operator":str(res),"rig":dolly_rig.name,"controls":list(dolly_rig.pose.bones.keys()),"first_last_move":round(distance(dolly_sample['1']['loc'],dolly_sample['145']['loc']),3),"camera_sample":dolly_sample})
    # Test free Crane rig's control axes without building our own rig
    res=bpy.ops.object.build_camera_rig(mode="CRANE")
    assert res == {'FINISHED'}, res
    crane=bpy.context.view_layer.objects.active
    crane_cam=S.camera
    assert all(n in crane.pose.bones for n in ("Crane_Height","Crane_Arm","Aim"))
    crane.name="WAR116_CraneRig"
    crane_cam.name="WAR116_CraneCamera"
    for f, rise, ext in [(1,0.0,0.0),(73,0.8,0.3),(145,1.5,0.6)]:
        crane.pose.bones["Crane_Height"].location.z=rise
        crane.pose.bones["Crane_Height"].keyframe_insert(data_path="location",frame=f)
        crane.pose.bones["Crane_Arm"].location.y=ext
        crane.pose.bones["Crane_Arm"].keyframe_insert(data_path="location",frame=f)
    crane_sample=sample(crane_cam,[1,73,145])
    note("add_crane",{"operator":str(res),"controls":list(crane.pose.bones.keys()),"camera_first_last_move":round(distance(crane_sample['1']['loc'],crane_sample['145']['loc']),3),"camera_sample":crane_sample})
    checkpoint("camera_rigs")
    # AutoCam input source: a 90 degree, 6 sec orbit facing a fixed target
    target=Vector((0.0,0.0,1.45))
    camdat=bpy.data.cameras.new("WAR116_Arc_SourceCameraData")
    cam=bpy.data.objects.new("WAR116_Arc_SourceCamera",camdat)
    S.collection.objects.link(cam)
    active(cam)
    cam.rotation_mode='QUATERNION'
    cam.data.lens=22.0
    for f,deg in [(1,-45),(37,-22.5),(73,0),(109,22.5),(145,45)]:
        a=math.radians(deg)
        p=Vector((3.0*math.cos(a), 3.0*math.sin(a), 1.6))
        cam.location=p
        cam.rotation_quaternion=(target-p).to_track_quat('-Z','Y')
        cam.keyframe_insert(data_path="location",frame=f)
        cam.keyframe_insert(data_path="rotation_quaternion",frame=f)
    S.frame_set(1)
    source_sample=sample(cam,[1,37,73,109,145])
    active(cam)
    res=bpy.ops.autocam.camera_to_curve(frame_mode='CUSTOM',frame_start=1,frame_end=145,frame_step=2,tolerance=0.02,spline_type='BEZIER')
    assert res == {'FINISHED'},res
    curve=bpy.context.view_layer.objects.active
    assert curve.type == 'CURVE'
    note("autocam_curve",{"operator":str(res),"curve":curve.name,"splines":len(curve.data.splines),"points":sum(len(sp.bezier_points) if sp.type=='BEZIER' else len(sp.points) for sp in curve.data.splines),"source":source_sample})
    res=bpy.ops.autocam.build_camera_rig()
    assert res == {'FINISHED'},res
    rigcam=curve.autocam.rigcam
    assert rigcam is not None
    aim=bpy.data.objects.get("AutoCam_Rig01_Aim")
    assert aim is not None, "AutoCam aim missing"
    aim.location=target
    bpy.context.view_layer.update()
    rig_sample=sample(rigcam,[1,37,73,109,145])
    orient=[]
    for f in (1,37,73,109,145):
        S.frame_set(f)
        evaluated=rigcam.evaluated_get(bpy.context.evaluated_depsgraph_get())
        forward=evaluated.matrix_world.to_quaternion() @ Vector((0,0,-1))
        direction=target-evaluated.matrix_world.translation
        orient.append(round(math.degrees(forward.angle(direction)),4))
    note("autocam_rig",{"operator":str(res),"curve":curve.name,"rig_camera":rigcam.name,"aim":aim.name,"max_aim_error_deg":max(orient),"world_samples":rig_sample})
    checkpoint("autocam_build")
    active(curve)
    settings=S.autocam_bake
    settings.range_mode="CURVE"
    settings.step=1
    settings.dof_mode="KEYFRAMES"
    settings.replace_scene_camera=True
    res=bpy.ops.autocam.bake_autocam()
    assert res == {'FINISHED'}, res
    baked=S.camera
    assert baked != rigcam and baked.type == "CAMERA"
    baked_samples=sample(baked,[1,37,73,109,145])
    deviations=[distance(rig_sample[str(f)]['loc'],baked_samples[str(f)]['loc']) for f in (1,37,73,109,145)]
    # Blender 5.3 has keyed Action slots, validate baked camera owns a real action
    assert baked.animation_data and baked.animation_data.action
    assert not any(c.type in {"COPY_TRANSFORMS","FOLLOW_PATH"} for c in baked.constraints)
    note("autocam_bake",{"operator":str(res),"baked":baked.name,"native_action":baked.animation_data.action.name,"max_position_error":max(deviations),"no_external_motion_constraints":True,"world_samples":baked_samples})
    checkpoint("bake")
    blend=OUT/"WAR116_P0_FreeCameraRigs_Orbit90_6s.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),check_existing=False,compress=True)
    REPORT["saved_blend"]=str(blend)
    REPORT["target"]=[*target]
    REPORT["baseline_rig_samples"]=rig_sample
    REPORT["baseline_baked_samples"]=baked_samples
    REPORT["baseline_add_dolly_samples"]=dolly_sample
    REPORT["baseline_add_crane_samples"]=crane_sample
    note("finish",{"blend":str(blend),"elapsed_sec":round(time.perf_counter()-t0,2)})
except Exception as e:
    REPORT["failure"]=traceback.format_exc()
    print("WAR116 TEST FAILED",REPORT["failure"],flush=True)
    raise
finally:
    (OUT/"p0_report.json").write_text(json.dumps(REPORT,ensure_ascii=False,indent=2),encoding="utf-8")
