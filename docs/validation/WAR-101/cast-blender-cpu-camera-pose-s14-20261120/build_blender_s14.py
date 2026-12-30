#!/usr/bin/env python3
"""WAR-101 S14. Build real Blender mesh variants, render GT with Cycles CPU,
export canonical triangles + camera so independent CPU math can audit projection.
No GPU, ML, cloud, production code, or existing Blender scene modified.
"""
import bpy, math, os, sys, json, time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
OUT=sys.argv[sys.argv.index("--")+1]
os.makedirs(OUT,exist_ok=True)
start=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine="CYCLES"
sc.cycles.device='CPU'
sc.cycles.samples=8
sc.cycles.use_denoising=False
sc.render.threads_mode='FIXED'
sc.render.threads=2
sc.render.resolution_x=640
sc.render.resolution_y=480
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.film_transparent=False
sc.view_settings.view_transform='Standard'
sc.view_settings.look='Medium High Contrast' if False else 'Medium High Contrast'
# color management should not be used for exact mask classification:
sc.view_settings.look='Medium High Contrast'
sc.view_settings.view_transform='Standard'
sc.view_settings.exposure=0
sc.view_settings.gamma=1
try:sc.view_settings.view_settings
except:pass
world=bpy.data.worlds.new('Background-white')
sc.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(1,1,1,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=1.0

def emission(name,color):
 m=bpy.data.materials.new(name);m.use_nodes=True
 nt=m.node_tree;nt.nodes.clear()
 o=nt.nodes.new('ShaderNodeOutputMaterial')
 e=nt.nodes.new('ShaderNodeEmission')
 e.inputs['Color'].default_value=(*color,1)
 e.inputs['Strength'].default_value=1.0
 nt.links.new(e.outputs[0],o.inputs['Surface'])
 return m
CHAIR=emission('CHAIR_GT_RED',(1,0.07,0.06))
OCC=emission('OCCLUDER_BLUE',(0.05,0.17,1))
FLOOR=emission('FLOOR_LIGHT',(0.96,0.96,0.96))
def make_cube(name,center,size,mat,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center)
 ob=bpy.context.object;ob.name=name;ob.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel>0:
  m=ob.modifiers.new('RoundedEdges','BEVEL');m.width=bevel;m.segments=2
  mod=ob.modifiers.new('Normals','WEIGHTED_NORMAL')
 ob.data.materials.append(mat)
 return ob
def make_rod(name,center,radius,depth,mat,vertices=10):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth, location=center)
 ob=bpy.context.object;ob.name=name
 ob.data.materials.append(mat)
 return ob
def parent(obj,root):
 obj.parent=root
 return obj
ROOTS={};PIECES={}
for kind in ('slats','panel','low'):
 root=bpy.data.objects.new('ChairRoot_'+kind,None)
 sc.collection.objects.link(root)
 parts=[]
 def add(ob):parts.append(parent(ob,root))
 add(make_cube(kind+'_seat',(0,0,0.57),(.86,.73,.095),CHAIR,.025))
 for x in (-.35,.35):
  for y in (-.28,.28): add(make_rod(kind+'_leg_%+.2f_%+.2f'%(x,y),(x,y,.27),.048,.54,CHAIR,10))
 for x in (-.35,.35):add(make_rod(kind+'_rear_upright_%+.2f'%x,(x,.315,.985),.048,.88,CHAIR,12))
 if kind=='slats':
  for z in (.89,1.37): add(make_cube(kind+'_cross_%.2f'%z,(0,.315,z),(.82,.07,.06),CHAIR,.013))
  for x in (-.17,.06,.21):
   add(make_rod(kind+'_spindle_%+.2f'%x,(x,.315,1.15),.030,.45,CHAIR,10))
 elif kind=='panel':
  add(make_cube(kind+'_back_panel',(0,.315,1.12),(.81,.065,.47),CHAIR,.025))
 elif kind=='low':
  add(make_cube(kind+'_back_rail',(0,.315,1.16),(.79,.09,.11),CHAIR,.018))
 ROOTS[kind]=root;PIECES[kind]=parts
 root.location=(-.32,.32,0.0)
 root.rotation_euler[2]=math.radians(25.0)
 root.scale=(1,1,1)
 root.hide_render=(kind!='slats')
 for ob in parts: ob.hide_render=(kind!='slats')  # Blender render visibility must be explicit per Mesh

floor=make_cube('Ground_support_floor',(0,0,-.055),(12,12,.10),FLOOR,.0)
table_parts=[
 make_cube('Foreground_tabletop',(.42,-.43,.83),(1.14,.70,.10),OCC,.017),
 make_rod('Foreground_front_leg_left',(-.035,-.71,.405),.038,.81,OCC,10),
 make_rod('Foreground_front_leg_right',(.88,-.71,.405),.038,.81,OCC,10)]
for ob in table_parts:ob.hide_render=False

cam_data=bpy.data.cameras.new('Camera_K_gt')
cam=bpy.data.objects.new('Camera_K_gt',cam_data)
sc.collection.objects.link(cam);sc.camera=cam
CAM_EYE=Vector((0,-4.5,2.08))
CAM_LOOK=Vector((-.09,.22,.76))
cam.location=CAM_EYE
direction=CAM_LOOK-CAM_EYE
cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
cam_data.type='PERSP';cam_data.sensor_fit='HORIZONTAL'
cam_data.sensor_width=36
fov=58.0
fx=(sc.render.resolution_x/2)/math.tan(math.radians(fov)/2)
cam_data.lens=fx*cam_data.sensor_width/sc.render.resolution_x
cam_data.shift_x=0;cam_data.shift_y=0
sc.camera=cam
bpy.context.view_layer.update()

def mesh_canonical(kind):
 root=ROOTS[kind];invroot=root.matrix_world.inverted()
 dg=bpy.context.evaluated_depsgraph_get()
 v_all=[];f_all=[];names=[]
 for obj in PIECES[kind]:
  eobj=obj.evaluated_get(dg)
  mesh=eobj.to_mesh()
  mesh.calc_loop_triangles()
  mat=invroot@obj.matrix_world
  offset=len(v_all)
  v_all += [list(mat@v.co) for v in mesh.vertices]
  f_all += [[offset+i for i in tri.vertices] for tri in mesh.loop_triangles]
  names.append(dict(name=obj.name,vertices=len(mesh.vertices),triangles=len(mesh.loop_triangles)))
  eobj.to_mesh_clear()
 return dict(vertices=v_all,triangles=f_all,parts=names)
for kind in ('slats','panel','low'):
 p=os.path.join(OUT,'mesh_'+kind+'.json')
 with open(p,'w') as f:json.dump(mesh_canonical(kind),f)

W,H=sc.render.resolution_x,sc.render.resolution_y
cvpts=[]
for p in [(-.32,.32,.57),(-.09,.2,1.30),(.15,.35,.78),(0,0,0.0)]:
 w=Vector(p)
 uv=world_to_camera_view(sc,cam,w)
 cvpts.append(dict(world=list(w),blender_u=float(uv.x*W),blender_v=float((1-uv.y)*H)))
out=dict(blender=bpy.app.version_string,render_engine='CYCLES_CPU',
 camera=dict(W=W,H=H,Kpx=[[fx,0,W/2],[0,fx,H/2],[0,0,1]],fov_x_deg=fov,
               lens_mm=cam_data.lens,sensor_width_mm=cam_data.sensor_width,
               sensor_fit=cam_data.sensor_fit,shift_x=0,shift_y=0,
               matrix_world=[list(row) for row in cam.matrix_world],near=cam_data.clip_start,
               coords='Blender X right,Y depth,Z up; camera local -Z forward,+Y up; image v down',
               point_projection=cvpts),
 chair_pose_gt=dict(x=-.32,y=.32,z=0,yaw_deg=25.,scale=1.0),
 root_names=list(ROOTS),compositor='Emission material: red chair, blue table; white background',
 target_masks='red-coded pixels from independent Blender CPU Cycles PNG, threshold by RGB',
 limitations=['synthetic physically modeled Blender meshes not photos',
              'sRGB output anti-aliasing thresholds needed',
              'single image absolute scale ambiguous',
              'ground truth only by scene construction'])
def render(name,occ,alternative_cam=False,shape='slats',yaw=25.):
 for p in table_parts:p.hide_render=not occ
 for kind,root in ROOTS.items():
  active=(kind==shape)
  root.hide_render=not active
  root.rotation_euler[2]=math.radians(yaw)
  for obj in PIECES[kind]:obj.hide_render=not active
 if alternative_cam:
  cam.location=Vector((2.7,-5.7,2.7))
  cam.rotation_euler=(CAM_LOOK-cam.location).to_track_quat('-Z','Y').to_euler()
 else:
  cam.location=CAM_EYE
  cam.rotation_euler=(CAM_LOOK-cam.location).to_track_quat('-Z','Y').to_euler()
 bpy.context.view_layer.update()
 camera_matrix=[list(row) for row in cam.matrix_world]
 sc.render.filepath=os.path.join(OUT,name+'.png')
 t=time.monotonic()
 bpy.ops.render.render(write_still=True)
 out.setdefault('renders',[]).append(dict(name=name,occluded=occ,alternate_camera=alternative_cam,
                                           shape=shape,yaw_deg=yaw,camera_matrix_world=camera_matrix,
                                           wall_seconds=round(time.monotonic()-t,3)))
 print('W101_S14_RENDER',name,out['renders'][-1]['wall_seconds'],flush=True)
render('ref_occluded_blender_cycles_cpu',True)
render('ref_clear_blender_cycles_cpu',False)
render('ref_side_blender_cycles_cpu',True,True)
render('ref_negative_yaw_blender_cycles_cpu',True,yaw=-35.)
render('ref_panel_gt_blender_cycles_cpu',True,shape='panel')
# restore original camera as saved in the .blend
cam.location=CAM_EYE
cam.rotation_euler=(CAM_LOOK-CAM_EYE).to_track_quat('-Z','Y').to_euler()
for p in table_parts:p.hide_render=False
for kind,root in ROOTS.items():
 root.rotation_euler[2]=math.radians(25.)
 root.hide_render=(kind!='slats')
 for obj in PIECES[kind]:obj.hide_render=(kind!='slats')
bpy.context.view_layer.update()
sc.render.filepath=os.path.join(OUT,'ref_occluded_blender_cycles_cpu.png')
blend=os.path.join(OUT,'S14_camera_mesh_gt.blend')
bpy.ops.wm.save_as_mainfile(filepath=blend)
out['blend']=os.path.basename(blend)
out['wall_total_seconds']=round(time.monotonic()-start,3)
with open(os.path.join(OUT,'blender_manifest.json'),'w') as f:json.dump(out,f,indent=2)
print('W101_S14_SUCCESS',json.dumps(dict(total=out['wall_total_seconds'],renders=out['renders'],
    triangles={k:len(mesh_canonical(k)['triangles']) for k in ROOTS})),flush=True)
