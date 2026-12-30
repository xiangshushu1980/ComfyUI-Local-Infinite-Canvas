# WAR-116 Studio11 no-GPU orbit test; run with original WAR105 .blend loaded read-only.
# The only .blend written is an independent WAR116 copy.
import bpy, math, json, time, traceback
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p3-orbit45-shift-aim-20261122")
OUT.mkdir(parents=True,exist_ok=True)
REPORT={"blender":bpy.app.version_string,"source":bpy.data.filepath,"actions":[]}
start=time.perf_counter()
def step(n,details=None):
    REPORT["actions"].append({"step":n,"elapsed_sec":round(time.perf_counter()-start,2),"details":details})
    print("WAR116_STUDIO",n,json.dumps(details,ensure_ascii=False) if details is not None else "",flush=True)
def matrix_sample(cam,fs):
    data=[]
    for f in fs:
        bpy.context.scene.frame_set(f)
        o=cam.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m=o.matrix_world.copy()
        data.append({"frame":f,"time_sec":round((f-1)/bpy.context.scene.render.fps,5),"loc":[float(x) for x in m.translation],"quat":[float(q) for q in m.to_quaternion()],"lens_mm":float(cam.data.lens),"fov_x_rad":float(cam.data.angle_x)})
    return data
try:
    S=bpy.context.scene
    source_path=bpy.data.filepath
    assert "WAR105_Studio11_StrongTruckDolly_6s.blend" in source_path,source_path
    pointclouds=[x for x in S.objects if x.type=="POINTCLOUD"]
    assert len(pointclouds)==1,[(x.name,x.type) for x in S.objects]
    assert any(o.name=="Studio11_Gaussian_5M" for o in pointclouds)
    assert bpy.context.preferences.addons.get("bl_ext.blender_org.autocam")
    old_cam=S.camera
    old_cam_name=old_cam.name
    old_samples=matrix_sample(old_cam,[1,71,141])
    REPORT["source_camera"]=old_samples
    REPORT["original_pointcloud"]=pointclouds[0].name
    REPORT["point_count"]=len(pointclouds[0].data.points)
    step("source_loaded",{"scene":S.name,"points":REPORT["point_count"],"original_cam":old_cam_name,"fps":S.render.fps,"frames":S.frame_end})
    assert REPORT["point_count"]>=4999000, "Source 5M point cloud incomplete"
    # Independent director camera using original scene landmarks, no source asset change.
    S.frame_start=1
    S.frame_end=141
    target=Vector((2.60,-1.32,1.47))
    radius=2.20
    z=1.55
    c=bpy.data.cameras.new("WAR116_P2_Studio11_Orbit45_Source_Data")
    c.lens=22.0
    src=bpy.data.objects.new("WAR116_P2_Studio11_Orbit45_Source",c)
    S.collection.objects.link(src)
    src.rotation_mode="QUATERNION"
    # 75-degree room orbit: start +50, end -25, center angle +12.5
    for frame, angle in [(1,50.0),(36,38.75),(71,27.5),(106,16.25),(141,5.0)]:
        a=math.radians(angle)
        loc=Vector((target.x+radius*math.cos(a),target.y+radius*math.sin(a),z))
        src.location=loc
        src.rotation_quaternion=(target-loc).to_track_quat("-Z","Y")
        src.keyframe_insert(data_path="location",frame=frame)
        src.keyframe_insert(data_path="rotation_quaternion",frame=frame)
    bpy.ops.object.select_all(action='DESELECT')
    src.select_set(True)
    bpy.context.view_layer.objects.active=src
    S.frame_set(1)
    res=bpy.ops.autocam.camera_to_curve(frame_mode="CUSTOM",frame_start=1,frame_end=141,frame_step=2,tolerance=0.02,spline_type="BEZIER")
    assert res=={'FINISHED'},res
    curve=bpy.context.view_layer.objects.active
    assert curve.type=="CURVE"
    res=bpy.ops.autocam.build_camera_rig()
    assert res=={'FINISHED'},res
    rigcam=curve.autocam.rigcam
    assert rigcam is not None
    aim=bpy.data.objects["AutoCam_Rig01_Aim"]
    aim.location=target
    aim.keyframe_insert(data_path="location",frame=1)
    aim.keyframe_insert(data_path="location",frame=71)
    aim.location=target+Vector((0.0,0.65,0.0))
    aim.keyframe_insert(data_path="location",frame=141)
    S.frame_set(1)
    midpoints=[1,36,71,106,141]
    rig_samples=matrix_sample(rigcam,midpoints)
    step("autocam_rig",{"curve":curve.name,"rigcam":rigcam.name,"frames":141,"path_bezier_pts":sum(len(sp.bezier_points) for sp in curve.data.splines if sp.type=="BEZIER"),"sample":rig_samples})
    bpy.ops.object.select_all(action="DESELECT")
    curve.select_set(True)
    bpy.context.view_layer.objects.active=curve
    bake=S.autocam_bake
    bake.range_mode="SCENE"
    bake.step=1
    bake.replace_scene_camera=True
    bake.dof_mode="KEYFRAMES"
    res=bpy.ops.autocam.bake_autocam()
    assert res=={'FINISHED'},res
    baked=S.camera
    assert baked!=rigcam
    assert baked.animation_data and baked.animation_data.action
    assert not any(con.type in ("COPY_TRANSFORMS","FOLLOW_PATH") for con in baked.constraints)
    baked_samples=matrix_sample(baked,midpoints)
    max_dev=max((Vector(a["loc"])-Vector(b["loc"])).length for a,b in zip(rig_samples,baked_samples))
    assert max_dev<0.005,max_dev
    angles=[]
    for s in baked_samples:
        x=s["loc"][0]-target.x
        y=s["loc"][1]-target.y
        angles.append(math.degrees(math.atan2(y,x)))
    actual_orbit=abs(angles[-1]-angles[0])
    assert 43<actual_orbit<47,actual_orbit
    step("baked_camera",{"name":baked.name,"max_pos_deviation":max_dev,"arc_deg":actual_orbit,"sample_angles":angles,"max_aim_mismatch_not_visually_checked":True})
    # Export a complete per-frame native-camera trajectory for later Agent/H3 reuse.
    all_frames=matrix_sample(baked,list(range(1,142)))
    trajectory=OUT/"studio11_orbit45_shift_camera.json"
    trajectory.write_text(json.dumps({"description":"AutoCam 2.1.1 baked native camera, no renders", "scene":source_path,"camera":baked.name,"target":list(target),"fps":24,"frame_start":1,"frame_end":141,"frames":all_frames},indent=2),encoding="utf-8")
    output=OUT/"WAR116_P3_Studio11_AutoCamOrbit45_ShiftAim_141f.blend"
    assert str(output).lower()!=source_path.lower()
    bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
    REPORT["new_blend"]=str(output)
    REPORT["baked_camera"]=baked.name
    REPORT["baked_sample"]=baked_samples
    REPORT["arc_deg"]=actual_orbit
    REPORT["full_trajectory"]=str(trajectory)
    REPORT["visual_status"]="UNVERIFIED_NO_GPU; pointcloud has no Blender mesh collision surface"
    step("saved",{"output":str(output),"source_unchanged":True,"elapsed_sec":round(time.perf_counter()-start,2)})
except Exception:
    REPORT["failure"]=traceback.format_exc()
    print("WAR116_STUDIO_FAILURE",REPORT["failure"],flush=True)
    raise
finally:
    (OUT/"studio11_orbit45_shift_report.json").write_text(json.dumps(REPORT,ensure_ascii=False,indent=2),encoding="utf-8")
