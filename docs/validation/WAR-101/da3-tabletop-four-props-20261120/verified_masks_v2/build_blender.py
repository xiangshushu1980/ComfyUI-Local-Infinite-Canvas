"""WAR101 S10: four simple table props with A image-only heights vs B DA3 derived height.
Blender 5.2.3 CPU render, immutable outputs, no inference, camera identical in A/B.
"""
import bpy,json,math,hashlib,time
from pathlib import Path
import numpy as np
from mathutils import Vector
H=Path(__file__).resolve().parent
J=json.loads((H/"compare-result.json").read_text())
assert J["status"]=="A_B_TABLETOP_PROXY_PARAMETERS_DONE"
t0=time.perf_counter()
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name=="Collection" and not c.objects:bpy.data.collections.remove(c)
def coll(name):
 c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
cscene=coll("00_CAMERAS_TABLE_REFERENCE")
cA=coll("01_A_2D_TABLE_PLANE");cB=coll("02_B_2D_PLUS_DA3_HEIGHT")
frame=J["frame"];basis=np.asarray(frame["rowBasis"],float);origin=np.asarray(frame["origin"],float)
def transform(q):
 p=np.asarray(q)@basis+origin
 return tuple(map(float,(p[0],-p[2],p[1])))
def rgbmat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);return m
palette={
 "napkin":(.79,.19,.22),
 "plate":(.98,.92,.69),
 "fork":(.65,.69,.72),
 "cup":(.38,.78,.95)}
materials={n:rgbmat(n+"_material",rgb) for n,rgb in palette.items()}
# each item has local table center, relative XY dimensions, yaw; use same exact geometry except height.
def object_mesh(name,local_vertices,faces,co,mat):
 mesh=bpy.data.meshes.new(name+"_mesh")
 mesh.from_pydata([transform(p) for p in local_vertices],[],faces)
 mesh.update()
 ob=bpy.data.objects.new(name,mesh);co.objects.link(ob)
 mesh.materials.append(mat)
 return ob
def lift_vertices(name,p,kind):
 x,y=p["centerTableXY"];yaw=p["yawRad"];dim=p["dimensionsXYTableRelative"];h=p["heightDA3Relative"]
 c,s=math.cos(yaw),math.sin(yaw)
 def f(U):
    a=np.asarray(U,float);xx=a[:,0]*c-a[:,1]*s+x;yy=a[:,0]*s+a[:,1]*c+y
    return np.column_stack((xx,yy,a[:,2]))
 w,l=dim
 if name=="cup":
    # thin open cylinder: side quads, top rim open, base disc; stable under original camera and side.
    radius=max(.006,float(w/2));NN=40
    low=[[radius*math.cos(2*math.pi*i/NN),radius*math.sin(2*math.pi*i/NN),.001] for i in range(NN)]
    upper=[[radius*math.cos(2*math.pi*i/NN),radius*math.sin(2*math.pi*i/NN),h] for i in range(NN)]
    face=[(i,(i+1)%NN,(i+1)%NN+NN,i+NN) for i in range(NN)]
    face.append(tuple(range(NN-1,-1,-1))) # bottom
    return f(low+upper),face
 if name=="plate":
    NN=40
    low=[[0,0,.0001]];rings=[]
    for frac,lev in ((.75,.003),(.98,h),(.96,max(.001,h*.85))):
        rings.extend([[w/2*frac*math.cos(2*math.pi*i/NN),
                       l/2*frac*math.sin(2*math.pi*i/NN),lev] for i in range(NN)])
    faces=[]
    for i in range(NN):faces.append((0,1+i,1+(i+1)%NN))
    for j in range(2):
      start=1+j*NN;en=start+NN
      for i in range(NN):faces.append((start+i,start+(i+1)%NN,en+(i+1)%NN,en+i))
    return f(low+rings),faces
 if name=="napkin":
    w*=.95;l*=.9
    uu=[[-w/2,-l/2,0],[w/2,-l/2,0],[w/2,l/2,0],[-w/2,l/2,0],
        [-w/2,-l/2,h],[w/2,-l/2,h],[w/2,l/2,h],[-w/2,l/2,h]]
    faces=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return f(uu),faces
 if name=="fork":
    # long narrow flat utensil approximation: handle, tine head, no shape inference.
    u=[[-w*.48,-l*.1,.0001],[w*.3,-l*.1,.0001],
       [w*.3,l*.1,.0001],[-w*.48,l*.1,.0001],
       [w*.3,-l*.34,.0001],[w*.48,-l*.34,.0001],
       [w*.48,l*.34,.0001],[w*.3,l*.34,.0001]]
    p=f(u)
    return p,[(0,1,2,3),(4,5,6,7)]
 raise ValueError(name)
variants={}
for mode,col in (("A_2D_on_table",cA),("B_plus_DA3",cB)):
 variants[mode]=[]
 for obj,row in J["objects"].items():
    param=row["poses"][mode]
    points,faces=lift_vertices(obj,param,mode)
    ob=object_mesh(mode+"_"+obj,points,faces,col,materials[obj])
    ob["sourceMethod"]=mode
    ob["object"] = obj
    ob["DA3MetricCalibration"]=False
    variants[mode].append(ob)
# tabletop reference from 2D source corner back-projection using fitted tabletop plane
fx,fy,cx,cy=718.20271666,719.297542956,512.500971,288.50174
normal=basis[2]
poly_pix=np.array([(194,284),(512,180),(798,259),(488,449)],float)
def pix_to_table(u,v):
 r=np.array([(u-cx)/fx,-(v-cy)/fy,-1.])
 q=(normal@origin)/(normal@r)*r
 return np.r_[((q-origin)@basis.T)[:2],-.002]
tcoords=[pix_to_table(*p) for p in poly_pix]
table=object_mesh("TABLE_PLANE_2D_PROJECTED",tcoords,[(0,1,2,3)],cscene,rgbmat("table top subtle",(.26,.30,.34)))
# cameras: original model self-project camera and deterministic shared oblique camera
camera_data=bpy.data.cameras.new("DA3_SELF_CAMERA_NOT_METRIC")
camera=bpy.data.objects.new("CAM_DA3_ORIGINAL",camera_data)
cscene.objects.link(camera);camera.rotation_euler=(math.pi/2,0,0)
camera_data.type="PERSP";camera_data.sensor_fit="HORIZONTAL";camera_data.sensor_width=36
camera_data.lens=36*fx/1024
camera_data.shift_x=(512-cx)/1024;camera_data.shift_y=(cy-288)/1024
camera_data.clip_start=.005;camera_data.clip_end=100
pts=np.asarray([v.co[:] for ob in variants["B_plus_DA3"] for v in ob.data.vertices])
focus=Vector(np.mean(pts,axis=0).tolist())
span=max(np.ptp(pts,axis=0));span=max(span,.2)
cam_data=bpy.data.cameras.new("side_orthographic")
cam=bpy.data.objects.new("CAM_SIDE_SHARED",cam_data);cscene.objects.link(cam)
look=Vector((1.5,-1.55,1.2)).normalized()
cam.location=focus+look*span*2.4
cam.rotation_euler=(focus-cam.location).to_track_quat("-Z","Y").to_euler()
cam_data.type="ORTHO";cam_data.ortho_scale=span*1.6
scene=bpy.context.scene;scene.render.engine="BLENDER_WORKBENCH"
scene.display.shading.light="STUDIO";scene.display.shading.color_type="MATERIAL"
scene.display.shading.show_cavity=True
scene.render.resolution_percentage=100;scene.render.image_settings.file_format="PNG"
def render(mode,view):
 for var,objects in variants.items():
    for ob in objects:
      show=var==mode;ob.hide_set(not show);ob.hide_render=not show
 scene.camera=camera if view=="source" else cam
 scene.render.resolution_x=1024 if view=="source" else 900
 scene.render.resolution_y=576 if view=="source" else 750
 scene.render.filepath=str(H/(mode+"_"+view+".png"))
 assert not Path(scene.render.filepath).exists()
 bpy.context.view_layer.update()
 bpy.ops.render.render(write_still=True)
 return {"file":Path(scene.render.filepath).name,
         "sha256":hashlib.sha256(Path(scene.render.filepath).read_bytes()).hexdigest()}
renders={}
for mode in variants:
 for view in ("source","side"):
    renders[mode+"_"+view]=render(mode,view)
# Save B as default, reference camera, original A remains editable.
for var,objects in variants.items():
 for ob in objects:ob.hide_set(var!="B_plus_DA3");ob.hide_render=var!="B_plus_DA3"
scene.camera=camera;scene.render.resolution_x=1024;scene.render.resolution_y=576;scene.render.filepath=""
scene["WAR101_SCOPE"]="Four tabletop simple proxies. A 2D mask on DA3 table plane, B adds DA3 visible-surface height p90. Not GT."
out=H/"WAR101_S10_four_props_AB.blend";assert not out.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
result={"status":"BLENDER_FOUR_PROPS_PASS","blenderVersion":bpy.app.version_string,
        "objects":["napkin","plate","fork","cup"],"meshesA":len(variants["A_2D_on_table"]),
        "meshesB":len(variants["B_plus_DA3"]),"cameras":[camera.name,cam.name],
        "images":renders,"blendSHA256":hashlib.sha256(out.read_bytes()).hexdigest(),
        "seconds":round(time.perf_counter()-t0,3)}
o=H/"blender-result.json";assert not o.exists();o.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("WAR101_S10_BLENDER_PASS",json.dumps(result,ensure_ascii=False))
