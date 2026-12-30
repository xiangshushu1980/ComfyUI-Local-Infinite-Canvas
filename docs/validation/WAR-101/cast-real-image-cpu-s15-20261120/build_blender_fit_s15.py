#!/usr/bin/env python3
"""WAR-101 S15c: package 4 candidate poses as separate editable Blender collections.
Input: frozen Qwen YOLO mask and existing S14 complete mesh shapes; no model inference.
All outputs confined to new S15 directory.
"""
import sys,os,json,math,hashlib,time
from pathlib import Path
import bpy
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:]
OUT=Path(args[0])
ROOT=OUT.parents[3]
S14=ROOT/'docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120'
SRC=ROOT/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
DATA=json.loads((OUT/'real_image_fit_result.json').read_text())
assert hashlib.sha256(SRC.read_bytes()).hexdigest()==DATA['source_sha256']
start=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=6
sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.resolution_x=1024;sc.render.resolution_y=576
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.render.film_transparent=True
sc.view_settings.view_transform='Standard'
sc.view_settings.look='Medium High Contrast'
W,H=1024,576
B=DATA['ground_floor_frame']['frameBasis']
O=DATA['ground_floor_frame']['origin']
K=DATA['K_px'];fx,fy,cx,cy=[K[k] for k in ('fx','fy','cx','cy')]
def cv3(v):return Vector((v[0],-v[2],v[1]))
B4=Matrix.Identity(4)
for axis in range(3):
 col=cv3(B[axis])
 for row in range(3):B4[row][axis]=col[row]
C=Matrix.Translation(cv3(O))@B4
def rootmat(params):
 x,y,yaw,s=params
 return C@Matrix.Translation((x,y,0))@Matrix.Rotation(yaw,4,'Z')@Matrix.Diagonal((s,s,s,1))
# top-level collection with 4 clearly named alternative sets, not 4 real chairs.
main=bpy.data.collections.new('WAR101_S15_Single_Chair_Alternatives_NOT_4_Chairs')
sc.collection.children.link(main)
def emission(name,color):
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 tree=mat.node_tree;tree.nodes.clear()
 out=tree.nodes.new('ShaderNodeOutputMaterial')
 em=tree.nodes.new('ShaderNodeEmission')
 em.inputs['Color'].default_value=(*color,1);em.inputs['Strength'].default_value=1.0
 tree.links.new(em.outputs['Emission'],out.inputs['Surface'])
 return mat
colors={'S9_original_proxy':(.45,.45,.45),'slats':(.90,.35,.12),
        'panel':(.08,.65,.96),'low':(.58,.35,.85)}
mats={k:emission(k+'_opaque_editable_geometry',v) for k,v in colors.items()}
proposals={}
def candidate_shape(kind):
 if kind=='S9_original_proxy':
  def box(c,sz):
   return [(c[0]+a*sz[0]/2,c[1]+b*sz[1]/2,c[2]+cc*sz[2]/2)
           for a in (-1,1) for b in (-1,1) for cc in (-1,1)]
  specs=[((0,0,.455),(.48,.48,.075))]
  for x in (-.175,.175):
   for y in (-.18,.18):specs.append(((x,y,.21),(.045,.045,.42)))
  for x in (-.225,.225):specs.append(((x,-.257,.735),(.045,.058,.56)))
  specs += [((0,-.258,1.01),(.53,.065,.07)),((0,-.258,.64),(.47,.044,.046))]
  for x in (-.11,0,.11):specs.append(((x,-.258,.83),(.037,.042,.33)))
  assert len(specs)==12
  faces=[
     (0,1,3),(0,3,2),(4,5,7),(4,7,6),
     (0,1,5),(0,5,4),(2,3,7),(2,7,6),
     (0,2,6),(0,6,4),(1,3,7),(1,7,5)]
  return [dict(name='S9_box_%02d'%i,vertices=box(c,sz),faces=faces)
          for i,(c,sz) in enumerate(specs)]
 m=json.loads((S14/f'mesh_{kind}.json').read_text())
 vertices=m['vertices'];tri=m['triangles']
 scales=(.53/.86,-.52/.73,1.045/1.425)
 pos=0;fi=0;parts=[]
 for spec in m['parts']:
  n=spec['vertices'];nf=spec['triangles']
  v=[(a*scales[0],b*scales[1],c*scales[2]) for a,b,c in vertices[pos:pos+n]]
  faces=[[j-pos for j in f] for f in tri[fi:fi+nf]]
  parts.append(dict(name=spec['name'],vertices=v,faces=faces))
  pos+=n;fi+=nf
 return parts

for kind in ('S9_original_proxy','slats','panel','low'):
 f=DATA['fixed_camera_mesh_candidate_results'][kind]
 col=bpy.data.collections.new('Candidate_'+kind+'_ONE_CHAIR_VARIANT')
 main.children.link(col)
 root=bpy.data.objects.new('PoseRoot_'+kind,None)
 col.objects.link(root)
 root.empty_display_type='CUBE'
 root.empty_display_size=.06
 root.matrix_world=rootmat(f['params'])
 parts=candidate_shape(kind)
 objects=[]
 for piece in parts:
  geo=bpy.data.meshes.new(kind+'_'+piece['name'])
  geo.from_pydata(piece['vertices'],[],piece['faces']);geo.update()
  obj=bpy.data.objects.new(kind+'_'+piece['name'],geo)
  col.objects.link(obj);obj.parent=root
  obj.data.materials.append(mats[kind])
  obj.hide_render=(kind!='slats')
  objects.append(obj)
 root.hide_render=(kind!='slats')
 proposals[kind]=dict(parts=len(parts),triangles=sum(len(p['faces']) for p in parts),
    params=f['params'],mask_iou_cpu_256=f['iou'],pose_root_world=[list(row) for row in root.matrix_world],
    is_best_default=(kind=='slats'))
# camera frames: S9 DA3 estimate is not physical photographic calibration.
cdata=bpy.data.cameras.new('DA3_estimated_K_NOT_CAMERA_GT')
cam=bpy.data.objects.new('CAM_DA3_estimated_source',cdata)
sc.collection.objects.link(cam)
cam.location=(0,0,0)
cam.rotation_euler=(math.pi/2,0,0) # local camera -Z toward Blender world +Y
sc.camera=cam
cdata.type='PERSP';cdata.sensor_fit='HORIZONTAL'
cdata.sensor_width=36.0;cdata.lens=36*fx/W
sc.render.pixel_aspect_x=1;sc.render.pixel_aspect_y=fx/fy
# exact K has non-central principal point (<1px offset); omit shift in saved
# camera (record it as a mismatch to audit), don't claim exact calibrated K.
bg=bpy.data.images.load(str(SRC));bg.pack()
cdata.show_background_images=True
slot=cdata.background_images.new();slot.image=bg;slot.display_depth='BACK';slot.alpha=.65

# Force Blender depsgraph to update the new camera transform before any viewport projection audit.
bpy.context.view_layer.update()
# verify projected DA3 points vs Blender native viewport projection.
proj_errors=[]
for xyz_da3 in [[0.03,0.1,-1.0],[-.08,.15,-.7],[.20,-.14,-.8]]:
 d=Vector(xyz_da3);n=world_to_camera_view(sc,cam,cv3(d))
 u=float(n.x*W);v=float((1-n.y)*H)
 gt_u=fx*xyz_da3[0]/(-xyz_da3[2])+cx
 gt_v=cy-fy*xyz_da3[1]/(-xyz_da3[2])
 proj_errors.append([abs(u-gt_u),abs(v-gt_v)])
print('S15_BLENDER_P0_CAMERA_DELTA',proj_errors,flush=True)

def render(name,active_kind,side=False):
 for kind in proposals:
  root=bpy.data.objects['PoseRoot_'+kind]; root.hide_render=(kind!=active_kind)
  for obj in root.children:obj.hide_render=(kind!=active_kind)
 if side:
  bestroot=bpy.data.objects['PoseRoot_slats']
  target=bestroot.matrix_world.translation+Vector((0,0,.22))
  cam.location=target+Vector((1.0,-.8,.65))
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
  cdata.lens=40
 else:
  cam.location=(0,0,0);cam.rotation_euler=(math.pi/2,0,0)
  cdata.lens=36*fx/W
 bpy.context.view_layer.update()
 sc.render.filepath=str(OUT/name)
 tick=time.monotonic()
 bpy.ops.render.render(write_still=True)
 return dict(name=name,active_kind=active_kind,side=side,wall_seconds=round(time.monotonic()-tick,3))
renders=[]
for kind in ('S9_original_proxy','slats','panel','low'):
 renders.append(render('blender_source_'+kind+'.png',kind))
renders.append(render('blender_side_slats.png','slats',side=True))
# reset saved project to best candidate, matching source camera.
for kind in proposals:
 root=bpy.data.objects['PoseRoot_'+kind]
 root.hide_render=(kind!='slats')
 for obj in root.children:obj.hide_render=(kind!='slats')
cam.location=(0,0,0);cam.rotation_euler=(math.pi/2,0,0);cdata.lens=36*fx/W
sc.render.filepath=str(OUT/'blender_source_slats.png')
bpy.context.view_layer.update()
blend=str(OUT/'S15_4_candidate_poses_editable.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
report=dict(status='S15_CPU_BLENDER_CANDIDATE_SCENE_SAVED',
    source='frozen S7 1 chair, S9 ground/camera, S14 real full Mesh candidates',
    kind='4 ALTERNATIVE candidates for SINGLE chair; 3 other frozen YOLO chairs are not rebuilt',
    blender_version=bpy.app.version_string,render_engine=sc.render.engine,cycles_device=sc.cycles.device,
    source_camera='S9 DA3 estimated K, NOT true calibrated camera',
    camera_K_requested=K,principal_point_inexact=True,
    project_anchor_pixel_errors=proj_errors,
    root_pose_metadata=proposals,render_records=renders,
    source_packed_image=SRC.name,wall_seconds=round(time.monotonic()-start,3),
    limitations=['Mesh is modeled shape prior; no actual backside recovery or 3D metric GT',
       'Camera intrinsics DA3-derived and may compensate geometry',
       'Source projected mesh render and YOLO 2D masks measured separately',
       'Four candidate collections are mutually exclusive alternatives, not four real chairs'])
(OUT/'blender_fit_manifest.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('S15_BLENDER_BUILT',json.dumps(dict(render_count=len(renders),shapes={k:v['parts'] for k,v in proposals.items()},
  pixel_errors=proj_errors,wall=report['wall_seconds']),ensure_ascii=False),flush=True)
