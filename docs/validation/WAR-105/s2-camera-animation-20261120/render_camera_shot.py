"""WAR-105 S2 | 7-second Blender native 3DGS clean-plate shot.
Reuses existing Blender 5.3 .blend, adds actual editable animation to camera and look target.
Actor and proxy geometry are retained but HIDDEN in rendered clean plate.
Source scene and original WAR-105 S0 files are not modified.
"""
import bpy, os, json, time, traceback, hashlib, math
from mathutils import Vector
from pathlib import Path

EVIDENCE = Path(__file__).resolve().parent
OUTPUT = Path(r"I:\BlenderAssets\Incoming\WAR105-s2-camera-animation-20261120")
FRAMES=OUTPUT / "frames"
OUTPUT.mkdir(parents=True, exist_ok=True)
FRAMES.mkdir(parents=True, exist_ok=True)
SHOT_ID="WAR105_S2_SHOT01_YARD_PUSH"
START=1
MID=84
END=168
FPS=24
CAM_POS={
  START:(2.05,-2.05,1.72),
  MID:(1.65,-1.88,1.68),
  END:(1.25,-1.73,1.62),
}
AIM_POS={
  START:(-3.05,1.45,0.15),
  MID:(-2.95,1.45,0.11),
  END:(-2.85,1.45,0.10),
}
report={"shotId":SHOT_ID,"startUnix":time.time(),"version":bpy.app.version_string,
        "frames":END,"fps":FPS,"durationSeconds":END/FPS,
        "resolution":[960,540],"cameraKeyframes":CAM_POS,"aimKeyframes":AIM_POS,
        "source":"I:\\BlenderAssets\\Incoming\\WAR105-gaussian-hybrid-yard-20261120\\WAR105_S0_projection_selected_proxy.blend",
        "renderStatus":"PENDING"}
try:
    scene=bpy.context.scene
    clouds=[o for o in bpy.data.objects if o.type=='POINTCLOUD']
    assert len(clouds)==1 and len(clouds[0].data.points)==1801850
    gs=clouds[0]
    gs.hide_render=False
    scene.render.engine='BLENDER_EEVEE'
    scene.render.resolution_x=960
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    scene.frame_start=START
    scene.frame_end=END
    scene.render.fps=FPS
    scene.render.fps_base=1.0
    scene.render.film_transparent=False
    # Preserve existing proxy/actor as guidance only, not visible in clean plate.
    reference_meshes=[]
    for obj in list(scene.objects):
        if obj.name.startswith('ACTOR_') or obj.name.startswith('PROXY_'):
            obj.hide_render=True
            reference_meshes.append(obj.name)
    report['referenceMeshesHidden']=reference_meshes
    report['gaussianCount']=len(gs.data.points)
    camdat=bpy.data.cameras.new("CAMERA_WAR105_S2_28mm")
    camdat.type='PERSP'
    camdat.lens=28
    camdat.sensor_width=36
    camera=bpy.data.objects.new("SHOT01_CAMERA_ANIMATED",camdat)
    scene.collection.objects.link(camera)
    look=bpy.data.objects.new("SHOT01_LOOK_AT_ANIMATED",None)
    scene.collection.objects.link(look)
    look.empty_display_type="SPHERE"
    look.empty_display_size=0.25
    camera["shotId"]=SHOT_ID
    camera["sceneSource"]="WAR105 S0 native Gaussian blend"
    camera["cameraMotion"]="Dolly forward + slight reframing; fixed focal length"
    camera["noRigCollisionProof"]=True
    camera["frameRate"]=FPS
    camera["durationSec"]=END/FPS
    track=camera.constraints.new(type='TRACK_TO')
    track.name="TRACK_SHOT_LOOK_AT"
    track.target=look
    track.track_axis='TRACK_NEGATIVE_Z'
    track.up_axis='UP_Y'
    for key in (START,MID,END):
        camera.location=CAM_POS[key]
        camera.keyframe_insert(data_path="location",frame=key,group="Camera Path")
        look.location=AIM_POS[key]
        look.keyframe_insert(data_path="location",frame=key,group="Look-at Path")
    # Blender 5.3 uses layered Actions: action.fcurves is removed.
    # Standard keyframe_insert creates Bezier interpolation, and retains
    # editable native keyframes for camera/target without legacy API access.
    report['interpolation'] = 'Blender native default Bezier for layered action'
    scene.camera=camera
    for frame,label in [(START,"OPEN"),(MID,"MID"),(END,"END")]:
        mark=scene.timeline_markers.new("SHOT01_"+label,frame=frame)
        mark.camera=camera
    # Write camera trajectory in scene coordinates for later video-reference and H3 control research.
    trajectory=[]
    for frame in range(START,END+1):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        dep=bpy.context.evaluated_depsgraph_get()
        evaluated=camera.evaluated_get(dep)
        mat=evaluated.matrix_world
        trajectory.append({"frame":frame,"tSeconds":round((frame-START)/FPS,6),
                           "xyz":[round(float(v),7) for v in mat.translation],
                           "rotationQuaternionWXYZ":[round(float(v),8) for v in mat.to_quaternion()],
                           "lookAtXYZ":[round(float(v),7) for v in look.location],
                           "lensMm":float(camdat.lens),
                           "sensorWidthMm":float(camdat.sensor_width)})
    trajpath=EVIDENCE/"camera_trajectory.json"
    trajpath.write_text(json.dumps({"shotId":SHOT_ID,"fps":FPS,"frames":trajectory,
                                    "provenance":"actual Blender 5.3 evaluated camera matrix per frame"},
                                   ensure_ascii=False,indent=2),encoding="utf-8")
    report["trajPath"]=str(trajpath)
    report["startCamera"]=trajectory[0]
    report["middleCamera"]=trajectory[len(trajectory)//2]
    report["endCamera"]=trajectory[-1]
    path=OUTPUT / "WAR105_S2_shot01_animated_camera.blend"
    scene.frame_set(START)
    scene.render.filepath=str(FRAMES / "shot01_")
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    report["blendPath"]=str(path)
    report["blendBytes"]=path.stat().st_size
    report["renderStartedUnix"]=time.time()
    print("SHOT01_SETUP_OK",json.dumps({"frames":END,"fps":FPS,"blend":str(path),"hiddenMeshes":reference_meshes},ensure_ascii=False),flush=True)
    bpy.ops.render.render(animation=True)
    report["renderEndedUnix"]=time.time()
    count=len(list(FRAMES.glob("shot01_*.png")))
    assert count==END, f"Expected {END} frames, got {count}"
    report["renderFramesCount"]=count
    report["renderElapsedSec"]=round(report["renderEndedUnix"]-report["renderStartedUnix"],3)
    report["totalElapsedSec"]=round(time.time()-report["startUnix"],3)
    report["renderStatus"]="PASS"
    print("SHOT01_RENDER_COMPLETE",report["renderElapsedSec"],"frames",count,flush=True)
except Exception:
    report["renderStatus"]="FAIL"
    report["error"]=traceback.format_exc()
    traceback.print_exc()
finally:
    (EVIDENCE/"render_report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
if report["renderStatus"]!="PASS":
    raise SystemExit(2)
