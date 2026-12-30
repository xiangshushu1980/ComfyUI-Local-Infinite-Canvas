# WAR-116 Studio11 no-GPU orbit test; run with original WAR105 .blend loaded read-only.
# The only .blend written is an independent WAR116 copy.
import bpy, math, json, time, traceback
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p8-dolly-viewport-20261122")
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
    # Level eye-height, editable AutoCam dolly path toward dining area
    for frame,coords in [(1,(4.82,0.10,1.55)),(36,(4.68,0.00,1.55)),(71,(4.54,-0.10,1.55)),(106,(4.40,-0.20,1.55)),(141,(4.26,-0.30,1.55))]:
        loc=Vector(coords)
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
    path_length=(Vector(baked_samples[0]["loc"])-Vector(baked_samples[-1]["loc"])).length
    assert 0.65<path_length<0.9,path_length
    step("baked_camera",{"name":baked.name,"max_pos_deviation":max_dev,"dolly_move":path_length})
    # Export a complete per-frame native-camera trajectory for later Agent/H3 reuse.
    all_frames=matrix_sample(baked,list(range(1,142)))
    trajectory=OUT/"studio11_dolly_141f_camera.json"
    trajectory.write_text(json.dumps({"description":"AutoCam 2.1.1 baked native camera, no renders", "scene":source_path,"camera":baked.name,"target":list(target),"fps":24,"frame_start":1,"frame_end":141,"frames":all_frames},indent=2),encoding="utf-8")
    output=OUT/"WAR116_P8_Studio11_AutoCamDolly_ViewPlayable_141f.blend"
    assert str(output).lower()!=source_path.lower()
    bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
    REPORT["new_blend"]=str(output)
    REPORT["baked_camera"]=baked.name
    REPORT["baked_sample"]=baked_samples
    REPORT["dolly_move"]=path_length
    REPORT["full_trajectory"]=str(trajectory)
    REPORT["visual_status"]="UNVERIFIED_NO_GPU; pointcloud has no Blender mesh collision surface"
    S.frame_set(1)
    S.render.engine="BLENDER_EEVEE"
    S.eevee.taa_render_samples=16
    S.render.resolution_x=1920
    S.render.resolution_y=1080
    S.render.fps=24
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                area.spaces.active.region_3d.view_perspective="CAMERA"
    bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
    step("saved", {"output":str(output),"source_unchanged":True,"elapsed_sec":round(time.perf_counter()-start,2)})
except Exception:
    REPORT["failure"]=traceback.format_exc()
    print("WAR116_STUDIO_FAILURE",REPORT["failure"],flush=True)
    raise
finally:
    (OUT/"studio11_dolly_report.json").write_text(json.dumps(REPORT,ensure_ascii=False,indent=2),encoding="utf-8")
