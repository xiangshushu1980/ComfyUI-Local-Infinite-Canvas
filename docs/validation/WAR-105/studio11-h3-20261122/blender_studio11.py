"""WAR-105 Studio 11: isolated native Blender 5.3 3DGS camera preflight/full render.
Outputs ONLY to I:/BlenderAssets/Incoming/WAR105-studio11-h3-20261122.
"""
import bpy,math,json,sys,time,traceback
from pathlib import Path
from mathutils import Vector
MODE=(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'preflight')
assert MODE in ('preflight','preflight2','preflight3','shotcheck','full'),MODE
SOURCE=Path(r'I:\BlenderAssets\Incoming\WAR105-studio11-h3-20261122\source\scene.ply')
OUT=Path(r'I:\BlenderAssets\Incoming\WAR105-studio11-h3-20261122')
PRE=OUT/('shotcheck' if MODE=='shotcheck' else ('preflight3' if MODE=='preflight3' else ('preflight2' if MODE=='preflight2' else 'preflight')));FRAMES=OUT/'frames'
for p in (OUT,PRE):p.mkdir(parents=True,exist_ok=True)
# Position/aim: new Blender Z-up after rotating original Y-up PLY.
# x -4.35..6.70, y -3.20..3.07, z ~0..3.33.
VIEWS={
 'A_lounge':((2.4,-1.95,1.52),(-0.6,0.4,1.42),26),
 'B_lounge_reverse':((-0.2,2.0,1.50),(2.1,-0.7,1.45),26),
 'C_room_cross':((-2.1,-1.60,1.54),(2.5,0.7,1.42),26),
 'D_side_view':((3.5,0.5,1.50),(-1.3,-0.3,1.42),28),
 'E_middle':((0.6,-0.9,1.55),(3.2,0.4,1.45),30),
 'F_entrance':((5.2,-1.25,1.55),(1.3,0.85,1.46),26),
 'G_mid_reverse':((-0.9,0.4,1.52),(3.0,-0.7,1.42),28),
}
VIEWS2={}
for angle in range(0,360,45):
 rad=math.radians(angle)
 VIEWS2[f'OPEN_{angle:03d}']=((4.4,-0.1,1.55),(4.4+2.3*math.cos(rad),-0.1+2.3*math.sin(rad),1.48),22)
for angle in range(0,360,90):
 rad=math.radians(angle)
 VIEWS2[f'LEFT_{angle:03d}']=((-1.65,0.7,1.53),(-1.65+2.3*math.cos(rad),0.7+2.3*math.sin(rad),1.43),23)
if MODE=='preflight3':
 VIEWS2={name:((xyz[0],-xyz[1],xyz[2]),(look[0],-look[1],look[2]),lens) for name,(xyz,look,lens) in VIEWS2.items()}
R={'status':'PENDING','mode':MODE,'source':str(SOURCE),'version':bpy.app.version_string,'views':{k:{'xyz':a,'target':b,'lens':c} for k,(a,b,c) in VIEWS.items()},'samples':[]}
def record():
 (OUT/('render_'+MODE+'_report.json')).write_text(json.dumps(R,indent=2,ensure_ascii=False))
try:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 t=time.perf_counter()
 bpy.ops.wm.ply_import(filepath=str(SOURCE),import_attributes=True)
 pts=[o for o in bpy.context.scene.objects if o.type=='POINTCLOUD']
 assert len(pts)==1
 cloud=pts[0];assert len(cloud.data.points)==5000000
 R['importSeconds']=round(time.perf_counter()-t,2)
 R['pointCount']=len(cloud.data.points)
 R['attributes']=[a.name for a in cloud.data.attributes]
 cloud.name='Studio11_Gaussian_5M'
 cloud.rotation_euler=(-math.pi/2,0,0)  # Studio 11 source Y-down, correct floor below furniture
 cloud.location.z=0.0
 mat=bpy.data.materials.new('Gaussian_Radiance_Emission');mat.use_nodes=True
 n=mat.node_tree.nodes;n.clear()
 out=n.new('ShaderNodeOutputMaterial')
 em=n.new('ShaderNodeEmission')
 attr=n.new('ShaderNodeAttribute');attr.attribute_name='radiance'
 mat.node_tree.links.new(attr.outputs['Color'],em.inputs['Color'])
 mat.node_tree.links.new(em.outputs['Emission'],out.inputs['Surface'])
 cloud.data.materials.append(mat)
 sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE'
 sc.render.resolution_x=960 if MODE=='full' else 720
 sc.render.resolution_y=540 if MODE=='full' else 405
 sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
 sc.render.fps=24;sc.frame_start=1;sc.frame_end=141
 sc.view_settings.view_transform='Standard'
 world=bpy.data.worlds.new('Studio11_Muted_Background');world.color=(0.06,0.06,0.06);sc.world=world
 bpy.ops.object.camera_add();cam=bpy.context.object;cam.name='Studio11_DirectorCamera';sc.camera=cam
 cam.data.sensor_width=36.0
 def pose(xyz,look,lens):
  cam.location=xyz
  cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.lens=lens
 if MODE in ('preflight','preflight2','preflight3'):
  for name,(xyz,look,lens) in (VIEWS2 if MODE in ('preflight2','preflight3') else VIEWS).items():
   pose(xyz,look,lens);sc.frame_set(1)
   path=PRE/(name+'.png');sc.render.filepath=str(path)
   t=time.perf_counter();bpy.ops.render.render(write_still=True)
   elapsed=time.perf_counter()-t
   R['samples'].append({'name':name,'path':str(path),'elapsedSeconds':round(elapsed,2),'bytes':path.stat().st_size})
   print('STUDIO11_FRAME',name,round(elapsed,2),'s',flush=True)
 else:
  keyframes=[
   (1,(4.55,0.20,1.55),(2.85,-1.42,1.47)),
   (71,(4.34,0.10,1.53),(2.69,-1.44,1.47)),
   (141,(4.08,-0.08,1.50),(2.47,-1.51,1.47)),
  ]
  for f,xyz,look in keyframes:
   pose(xyz,look,22)
   cam.keyframe_insert(data_path='location',frame=f)
   cam.keyframe_insert(data_path='rotation_euler',frame=f)
  R['trajectoryKeyframes']=keyframes
  blend=OUT/'WAR105_Studio11_Dolly_6s.blend'
  bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
  R['blend']=str(blend)
  FRAMES.mkdir(parents=True,exist_ok=True)
  if MODE=='shotcheck':
   for frame in (1,71,141):
    sc.frame_set(frame)
    sc.render.filepath=str(PRE/('frame_%04d.png'%frame))
    t=time.perf_counter();bpy.ops.render.render(write_still=True)
    R['samples'].append({'frame':frame,'elapsedSeconds':round(time.perf_counter()-t,2),'path':sc.render.filepath})
  else:
   sc.render.filepath=str(FRAMES/'frame_')
   t=time.perf_counter();bpy.ops.render.render(animation=True)
   R['renderSeconds']=round(time.perf_counter()-t,2)
   R['renderedFrameCount']=len(list(FRAMES.glob('frame_*.png')))
   assert R['renderedFrameCount']==141,R['renderedFrameCount']
 R['status']='PASS'
except Exception:
 R['status']='FAIL';R['error']=traceback.format_exc();traceback.print_exc()
finally:
 record();print('STUDIO11_DONE',MODE,R['status'],flush=True)
if R['status']!='PASS':sys.exit(2)
