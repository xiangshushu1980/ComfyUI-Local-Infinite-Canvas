"""WAR-101 S9 | make CLEAN editable slatted-chair proxies from S9 poses; CPU-only Blender."""
import bpy, math, json, hashlib
import numpy as np
from pathlib import Path
from mathutils import Vector
H=Path(__file__).resolve().parent
J=json.loads((H.parent/"da3-chair-yolo-spatial-pose-20261120"/"result.json").read_text())
K=json.loads((H.parent/"da3-chair-da3-anchor-holdout-20261120"/"result.json").read_text())
assert J["status"]=="SINGLE_CHAIR_MASK_VS_MASK_PLUS_DA3_FIT"
profiles={
 "A_mask_only": J["fits"]["A_mask_only"]["params"],
 "B_all_DA3": J["fits"]["B_mask_plus_DA3"]["params"],
 "C_stable_two": [*K["holdoutTests"]["near_post_right"]["xyRelative"],
                  math.radians(K["holdoutTests"]["near_post_right"]["yawDeg"]),
                  K["holdoutTests"]["near_post_right"]["scaleRelativePerAssumedMeter"]],
 "D_yaw_ambiguous": [*K["holdoutTests"]["near_post_left"]["xyRelative"],
                     math.radians(K["holdoutTests"]["near_post_left"]["yawDeg"]),
                     K["holdoutTests"]["near_post_left"]["scaleRelativePerAssumedMeter"]]
}
original=J["floorPlaneDA3"]
N=np.asarray(original["normal"],float)
O=np.asarray(original["origin"],float)
B=np.asarray(original["frameBasis"],float)
def DA3(p):return np.asarray(p)@B+O
def BLEND(p):
    q=DA3(p)
    return [float(q[0]),float(-q[2]),float(q[1])]
def transform(v,p):
    x,y,yaw,s=p
    c,sn=math.cos(yaw),math.sin(yaw)
    m=np.array([[c,-sn,0],[sn,c,0],[0,0,1.]])
    return BLEND(np.asarray(v)*s@m.T+np.array([x,y,0.]))
parts=[]
def part(name,c,size):parts.append((name,np.asarray(c,float),np.asarray(size,float)))
part("SEAT",(0,0,.455),(.48,.48,.075))
for xx in (-.175,.175):
  for yy in (-.18,.18):part("LEG_"+str(xx)+"_"+str(yy),(xx,yy,.21),(.045,.045,.42))
for xx in (-.225,.225):part("BACK_POST_"+str(xx),(xx,-.257,.735),(.045,.058,.56))
part("TOP_RAIL",(0,-.258,1.01),(.53,.065,.07))
part("BOTTOM_RAIL",(0,-.258,.64),(.47,.044,.046))
for xx in (-.11,0,.11):part("SLAT_"+str(xx),(xx,-.258,.83),(.037,.042,.33))
sgn=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
               [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])
quads=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name=="Collection" and not c.objects:bpy.data.collections.remove(c)
def collection(name):
    c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
ref=collection("00_POSE_REFERENCE_AND_CAMERAS")
models={}
pools={}
for nm,co,rgba in [
    ("A_mask_only",collection("01_A_IMAGE_MASK"),(.18,.82,.90,1)),
    ("B_all_DA3",collection("02_B_THREE_DA3_ANCHORS"),(.95,.32,.66,1)),
    ("C_stable_two",collection("03_C_STABLE_TWO_DA3_ANCHORS"),(.32,.80,.38,1)),
    ("D_yaw_ambiguous",collection("04_D_ALTERNATE_YAW"),(.95,.72,.15,1))
]:
    params=profiles[nm]
    mat=bpy.data.materials.new(nm+"_material");mat.diffuse_color=rgba
    pool=[]
    for name,c,s in parts:
        vertices=[transform(v,params) for v in (c+sgn*s/2)]
        mesh=bpy.data.meshes.new(nm+"_"+name+"_mesh")
        mesh.from_pydata(vertices,[],quads);mesh.update()
        ob=bpy.data.objects.new(nm+"_"+name,mesh);co.objects.link(ob)
        mesh.materials.append(mat)
        ob["poseFit"]=nm;ob["source"]="S9 YOLO mask + S11 DA3 anchor subset; S12 alternatives"
        ob["metricCalibrated"]=False
        pool.append(ob)
    pools[nm]=pool
    models[nm]=np.array([v.co[:] for ob in pool for v in ob.data.vertices],float)
camdata=bpy.data.cameras.new("DA3_self_camera_NOT_TRUE_METRIC")
cam=bpy.data.objects.new("CAM_DA3_ORIGINAL_PROJECTED",camdata)
ref.objects.link(cam)
cam.rotation_euler=(math.pi/2,0,0)
fx,fy,cx,cy=[J["cameraDA3"][n] for n in ("fx","fy","cx","cy")]
camdata.type="PERSP";camdata.sensor_fit="HORIZONTAL";camdata.sensor_width=36
camdata.lens=36*fx/1024
camdata.shift_x=(512-cx)/1024;camdata.shift_y=(cy-288)/1024
camdata.clip_start=.01;camdata.clip_end=100
v=np.vstack(list(models.values()))
focus=Vector(np.mean(v,axis=0).tolist())
span=max(np.ptp(v,axis=0))
cam2data=bpy.data.cameras.new("SIDE_ORTHO_COMMON_CAMERA")
cam2=bpy.data.objects.new("CAM_SIDE_CLEAN_PROXY",cam2data)
ref.objects.link(cam2)
look=Vector((1.4,-1.7,1.2)).normalized()
cam2.location=focus+look*span*3
cam2.rotation_euler=(focus-cam2.location).to_track_quat("-Z","Y").to_euler()
cam2data.type="ORTHO";cam2data.ortho_scale=span*1.6
scene=bpy.context.scene
scene.render.engine="BLENDER_WORKBENCH"
scene.display.shading.color_type="MATERIAL"
scene.display.shading.light="STUDIO"
scene.display.shading.show_cavity=True
scene.render.image_settings.file_format="PNG"
scene.render.resolution_percentage=100
def render(name,view,mode):
    for nm,pool in pools.items():
      for ob in pool:
        visible=(nm==name)
        ob.hide_render=not visible; ob.hide_set(not visible)
    scene.camera=cam if view=="original" else cam2
    scene.render.resolution_x=1024 if view=="original" else 800
    scene.render.resolution_y=576 if view=="original" else 800
    bpy.context.view_layer.update()
    f=H/(name+"_"+view+"_blender.png")
    assert not f.exists()
    scene.render.filepath=str(f);bpy.ops.render.render(write_still=True)
    return f
renders={}
for nm in pools:
  for view in ("original","side"):
    f=render(nm,view,None)
    renders[nm+"_"+view]={"file":f.name,"sha256":hashlib.sha256(f.read_bytes()).hexdigest()}
# Saved artifact defaults to B visible and original camera, controls intact.
for nm,pool in pools.items():
  for ob in pool:
    ob.hide_set(nm!="C_stable_two");ob.hide_render=(nm!="C_stable_two")
scene.camera=cam;scene.render.resolution_x=1024;scene.render.resolution_y=576
scene.render.filepath=""
scene["S12_WARNING"]="Assumed complete chair geometry; S9/S11 pose candidates, not 3D ground truth."
out=H/"WAR101_S12_four_full_proxy_candidates.blend"
assert not out.exists();bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
report={"status":"BLENDER_FOUR_CLEAN_PROXY_CANDIDATES_PASS",
        "blenderVersion":bpy.app.version_string,
        "chairComponentsPerCandidate":len(parts),"meshObjects":sum(map(len,pools.values())),"candidateParams":profiles,
        "sourceCamera":"CAM_DA3_ORIGINAL_PROJECTED","sideCamera":"CAM_SIDE_CLEAN_PROXY",
        "result":renders,"blendSHA256":hashlib.sha256(out.read_bytes()).hexdigest()}
f=H/"blender-result.json";assert not f.exists()
f.write_text(json.dumps(report,indent=2)+"\n")
print("WAR101_S12_BLENDER_PASS",json.dumps(report),flush=True)

