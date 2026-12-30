#!/usr/bin/env python3
"""WAR-101 S16: compile four selected alternative real object hypotheses into
one editable Blender .blend (3 chairs and 1 table). Existing CPU-only assets.
Render each in the same DA3-estimated camera and one full multi-object scene.
"""
import bpy,sys,os,json,math,time
from pathlib import Path
from mathutils import Matrix,Vector
from bpy_extras.object_utils import world_to_camera_view
OUT=Path(sys.argv[sys.argv.index('--')+1])
ROOT=OUT.parents[3]
S14=ROOT/'docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120'
S15=ROOT/'docs/validation/WAR-101/cast-real-image-cpu-s15-20261120'
SRC=ROOT/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
data=json.loads((OUT/'multi_object_result.json').read_text())
t=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU'
scene.cycles.samples=8;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=2
scene.render.resolution_x=1024;scene.render.resolution_y=576
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
B=data['relative_floor_frame']['frameBasis']
O=data['relative_floor_frame']['origin']
K=data['global_camera_K_DA3_estimate']
W,H=1024,576
fx,fy,cx,cy=[K[k] for k in ('fx','fy','cx','cy')]
def da3_to_blender(v):return Vector((v[0],-v[2],v[1]))
C=Matrix.Translation(da3_to_blender(O))
for axis in range(3):
 v=da3_to_blender(B[axis])
 for row in range(3):C[row][axis]=v[row]
def pose_mat(p):
 x,y,yaw,scale=p
 return C @ Matrix.Translation((x,y,0)) @ Matrix.Rotation(yaw,4,'Z') @ Matrix.Diagonal((scale,scale,scale,1))
def add_material(k,c):
 m=bpy.data.materials.new('ID_'+k);m.use_nodes=True;n=m.node_tree;n.nodes.clear()
 o=n.nodes.new('ShaderNodeOutputMaterial');e=n.nodes.new('ShaderNodeEmission')
 e.inputs['Color'].default_value=(*c,1.0);e.inputs['Strength'].default_value=1.
 n.links.new(e.outputs['Emission'],o.inputs['Surface'])
 return m
colors={'chair_front_left':(1,.13,.11),'chair_front_right':(.05,.9,.10),
  'chair_back_left':(.08,.17,1.),'dining_table':(.9,.72,.01)}
mats={k:add_material(k,col) for k,col in colors.items()}
def box_vertices(c,size):
 return [(c[0]+i*size[0]/2,c[1]+j*size[1]/2,c[2]+k*size[2]/2)
          for i in (-1,1) for j in (-1,1) for k in (-1,1)]
box_faces=[(0,1,3),(0,3,2),(4,5,7),(4,7,6),
   (0,1,5),(0,5,4),(2,3,7),(2,7,6),
   (0,2,6),(0,6,4),(1,3,7),(1,7,5)]
def table_prior(style):
 p=[((0,0,.67),(1.54,1.0,.07))]
 for x in (-.70,.70):
  for y in (-.42,.42):p.append(((x,y,.31),(.075,.075,.62)))
 if style=='tablecloth':p.append(((0,0,.54),(1.54,1.,.28)))
 return [dict(name='table_%02d'%i,vertices=box_vertices(*spec),triangles=box_faces)
         for i,spec in enumerate(p)]
def shape_parts(shape):
 if shape in ('bare_table','tablecloth'):return table_prior(shape)
 if shape in ('slats','panel','low'):
  m=json.loads((S14/f'mesh_{shape}.json').read_text())
  vertices=m['vertices'];tri=m['triangles']
  sizes=(.53/.86,-.52/.73,1.045/1.425)
  parts=[];v0=0;f0=0
  for q in m['parts']:
   nv=q['vertices'];nf=q['triangles']
   pieces=[(v[0]*sizes[0],v[1]*sizes[1],v[2]*sizes[2]) for v in vertices[v0:v0+nv]]
   faces=[[i-v0 for i in face] for face in tri[f0:f0+nf]]
   parts.append(dict(name=q['name'],vertices=pieces,triangles=faces))
   v0+=nv;f0+=nf
  return parts
 if shape=='S9_original_proxy':
  specs=[((0,0,.455),(.48,.48,.075))]
  for x in (-.175,.175):
   for y in (-.18,.18):specs.append(((x,y,.21),(.045,.045,.42)))
  for x in (-.225,.225):specs.append(((x,-.257,.735),(.045,.058,.56)))
  specs.extend([((0,-.258,1.01),(.53,.065,.07)),((0,-.258,.64),(.47,.044,.046))])
  for x in (-.11,0,.11):specs.append(((x,-.258,.83),(.037,.042,.33)))
  return [dict(name='S9_%02d'%i,vertices=box_vertices(c,sz),triangles=box_faces)
          for i,(c,sz) in enumerate(specs)]
 raise RuntimeError('Unknown shape')
root_collection=bpy.data.collections.new('WAR101_S16_3chairs_1table_4_DISTINCT_OBJECTS')
scene.collection.children.link(root_collection)
nodes={}
stats={}
for k,spec in data['selected'].items():
 col=bpy.data.collections.new('Object_'+k+'_shape_'+spec['shape'])
 root_collection.children.link(col)
 root=bpy.data.objects.new('Root_'+k,None);col.objects.link(root)
 root.matrix_world=pose_mat(spec['params'])
 root.empty_display_type='CUBE';root.empty_display_size=.08
 parts=shape_parts(spec['shape'])
 for i,q in enumerate(parts):
  mesh=bpy.data.meshes.new(k+'_mesh_%02d'%i)
  mesh.from_pydata(q['vertices'],[],q['triangles']);mesh.update()
  ob=bpy.data.objects.new(k+'_'+q['name'],mesh)
  col.objects.link(ob);ob.parent=root
  mesh.materials.append(mats[k])
 nodes[k]=root
 stats[k]=dict(shape=spec['shape'],parts=len(parts),
    triangles=sum(len(q['triangles']) for q in parts),
    pose=spec['params'],reference_YOLO_mask_index=data['instances'][k]['index'] if 'instances' in data else None)
assert len(nodes)==4 and sum(k.startswith('chair') for k in nodes)==3
# Camera convert S9 independent K to Blender, color-coded per-object for source.
cd=bpy.data.cameras.new('S9_DA3_K_ESTIMATED_NOT_PHOTO_GT')
camera=bpy.data.objects.new('CAM_SHARED_DA3_S16',cd);scene.collection.objects.link(camera)
scene.camera=camera
cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36.;cd.lens=36.*fx/W
scene.render.pixel_aspect_x=1
scene.render.pixel_aspect_y=fx/fy
camera.location=(0,0,0);camera.rotation_euler=(math.pi/2,0,0)
im=bpy.data.images.load(str(SRC));im.pack()
cd.show_background_images=True
b=cd.background_images.new();b.image=im;b.display_depth='BACK';b.alpha=.65
bpy.context.view_layer.update()
checks=[]
for pt in ((.1,.2,-1),(-.2,.3,-1.5),(.3,-.1,-.75)):
 p=world_to_camera_view(scene,camera,da3_to_blender(pt))
 u=p.x*W;v=(1-p.y)*H
 gu=fx*pt[0]/(-pt[2])+cx;gv=cy-fy*pt[1]/(-pt[2])
 checks.append([abs(u-gu),abs(v-gv)])
assert max(max(x) for x in checks)<1.1,checks
def render(filename,active=None,side=False):
 for key,root in nodes.items():
  invisible=(active is not None and key!=active)
  root.hide_render=invisible
  for ob in root.children:ob.hide_render=invisible
 if side:
  pos=[x.matrix_world.translation for x in nodes.values()]
  avg=sum(pos,Vector())/4
  camera.location=avg+Vector((1.9,-1.45,1.25))
  camera.rotation_euler=(avg-camera.location).to_track_quat('-Z','Y').to_euler()
  cd.lens=30.
 else:
  camera.location=(0,0,0);camera.rotation_euler=(math.pi/2,0,0);cd.lens=36.*fx/W
 bpy.context.view_layer.update()
 scene.render.filepath=str(OUT/filename)
 t0=time.monotonic();bpy.ops.render.render(write_still=True)
 return dict(file=filename,active=active,side=side,seconds=round(time.monotonic()-t0,3))
renders=[]
for k in nodes:renders.append(render('blender_isolated_'+k+'.png',active=k))
renders.append(render('blender_joint_3chairs_1table.png'))
renders.append(render('blender_joint_side_view.png',side=True))
render_state=render if False else None
# Save to default source camera and all 4 objects visible.
for root in nodes.values():
 root.hide_render=False
 for ob in root.children:ob.hide_render=False
camera.location=(0,0,0);camera.rotation_euler=(math.pi/2,0,0);cd.lens=36.*fx/W
scene.render.filepath=str(OUT/'blender_joint_3chairs_1table.png')
bpy.context.view_layer.update()
blend=str(OUT/'S16_three_chairs_one_table_editable.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
out=dict(status='S16_BLENDER_CPU_SCENE_SAVED',blender=bpy.app.version_string,
 camera='S9 DA3 self-estimated K, not GT',camera_projection_error_px=checks,
 render_engine=scene.render.engine,cycles_device=scene.cycles.device,
 selected=stats,render_records=renders,packed_source=True,
 scene_claim='3 chairs + 1 table, no fourth chair, physical relationships not validated',
 elapsed_s=round(time.monotonic()-t,2))
(OUT/'blender_build_manifest.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print('S16_BLENDER_DONE',json.dumps(dict(parts={k:v['parts'] for k,v in stats.items()},
  checks=checks,renders=len(renders),elapsed_s=out['elapsed_s']),ensure_ascii=False),flush=True)
