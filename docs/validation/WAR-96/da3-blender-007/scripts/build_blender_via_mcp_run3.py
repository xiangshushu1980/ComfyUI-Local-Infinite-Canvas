"""WAR-96 007 isolated Blender MCP: X1 frozen JSON proxy + X2 DA3 visible mesh in one editable .blend.
The two spatial frames are purposefully NOT registered metrically. No production asset changes.
"""
import bpy, json, hashlib, math
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'blender_run_03'
X1=ROOT.parent/'consistency-x1/run3_cpu_fused_r2/reference-layout.json'
GLB=ROOT/'native_run_01/surface.glb'
ANAL=ROOT/'roi-glb-analysis.json'
OUT.mkdir(exist_ok=False)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def freeze(name,obj):
 p=OUT/name
 assert not p.exists()
 p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf8')
def mat(name, rgb):
 m=bpy.data.materials.new(name)
 m.diffuse_color=(*[c/255 for c in rgb],1)
 m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 if shader:
  shader.inputs['Base Color'].default_value=m.diffuse_color
  shader.inputs['Roughness'].default_value=0.95
 return m
def add_box(item,num,collection,cache):
 name=item['id']
 if name=='visitor_chair':name=f'visitor_chair_part{num}'
 a=Vector(item['box_min']);b=Vector(item['box_max'])
 mid=(a+b)/2;dims=b-a
 mesh=bpy.data.meshes.new(name+'_mesh')
 v=[(a[0],a[1],a[2]),(b[0],a[1],a[2]),(b[0],b[1],a[2]),(a[0],b[1],a[2]),
    (a[0],a[1],b[2]),(b[0],a[1],b[2]),(b[0],b[1],b[2]),(a[0],b[1],b[2])]
 f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh.from_pydata(v,[],f);mesh.update()
 ob=bpy.data.objects.new(name,mesh)
 collection.objects.link(ob)
 ob['experimentNo']=7;ob['war96_id']=item['id']
 ob['provenance']='X1_SCRIPT_FUSED_LAYOUT_NOT_DA3' if name.startswith('room') or name in ('east_door','key_K') else item.get('provenance','provisional')
 key=tuple(item['color'])
 if key not in cache:cache[key]=mat('proxy_'+str(key),key)
 ob.data.materials.append(cache[key])
 return ob
def add_camera(name,loc,target,collection,ortho=False,scale=6.5):
 data=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,data)
 collection.objects.link(ob)
 ob.location=loc
 ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
 data.type='ORTHO' if ortho else 'PERSP'
 if ortho:data.ortho_scale=scale
 else:data.lens=28
 return ob
def bounds(o):
 return [[round(min((o.matrix_world@Vector(c))[i] for c in o.bound_box),5) for i in range(3)],
         [round(max((o.matrix_world@Vector(c))[i] for c in o.bound_box),5) for i in range(3)]]
def run():
 assert GLB.exists() and X1.exists() and ANAL.exists()
 assert len(bpy.data.objects)<=3 and set(bpy.data.objects.keys())<={'Cube','Camera','Light'},'MCP instance is not clean: refuse mutation'
 for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
 scene=bpy.context.scene
 scene['experimentNo']=7
 scene['source_image_sha256']='f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5'
 scene['da3_glb_sha256']=sha(GLB)
 scene['layout_json_sha256']=sha(X1)
 scene['spatial_registration']='NOT_VALIDATED, DA3 scale illustrative only'
 grey=bpy.data.collections.new('007_X1_frozen_heuristic_graybox');scene.collection.children.link(grey)
 da3=bpy.data.collections.new('007_DA3_X2_visible_surface_reference');scene.collection.children.link(da3)
 cams=bpy.data.collections.new('007_review_cameras');scene.collection.children.link(cams)
 layout=json.loads(X1.read_text(encoding='utf8'));an=json.loads(ANAL.read_text(encoding='utf8'))
 cache={}
 grayobjects=[]
 for i,item in enumerate(layout['objects']):
  o=add_box(item,i,grey,cache);grayobjects.append(o)
 assert len([o for o in grayobjects if o['war96_id']=='key_K'])==1
 # Import actual DA3 textured 2.5D GLB; no synthetic or remeshed DA3 data.
 bpy.ops.import_scene.gltf(filepath=str(GLB))
 imported=[o for o in bpy.context.selected_objects if o.type=='MESH']
 if not imported:raise RuntimeError('No actual GLB mesh imported')
 # Align only an illustrative reference frame using estimated visible-plane normals.
 # DO NOT use this transform as camera calibration or as a metric registration.
 floor=Vector(an['rois']['floor_central']['plane']['normal'])
 east=Vector(an['rois']['east_wall']['plane']['normal'])
 ez=(-floor).normalized()
 ex0=(-east).normalized()
 ey=ez.cross(ex0).normalized()
 ex=ey.cross(ez).normalized()
 rot=Matrix(((ex.x,ex.y,ex.z),(ey.x,ey.y,ey.z),(ez.x,ez.y,ez.z))).to_4x4()
 anchor=Vector(an['rois']['floor_central']['median_position_da3_units'])
 offset=Vector((8.0,0.0,0.0))
 preview_scale=5.0 # visual normalization ONLY, not measured meters
 transform=Matrix.Translation(offset)@rot@Matrix.Scale(preview_scale,4)@Matrix.Translation(-anchor)
 for o in imported:
  for coll in list(o.users_collection):coll.objects.unlink(o)
  da3.objects.link(o)
  # glTF importer stores geometry with Y-up -> Blender Z-up conversion already applied to vertex buffers.
  # Undo that local conversion before applying DA3 image-plane frame normalization.
  gltf_blender_to_native=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
  o.matrix_world=transform@gltf_blender_to_native
  o['war96_id']='DA3_visible_mesh'
  o['evidence_sha256']=sha(GLB)
  o['metric_scale_validated']=False
  o['preview_scale_per_da3_unit']=preview_scale
  o['camera_calibration_validated']=False
 scene.render.engine='BLENDER_WORKBENCH'
 scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG'
 scene.render.image_settings.color_mode='RGBA'
 scene.render.film_transparent=False
 scene.display.shading.light='STUDIO'
 scene.display.shading.color_type='MATERIAL'
 scene.display.shading.show_shadows=True
 scene.display.shading.show_cavity=True
 scene.display.shading.cavity_type='BOTH'
 scene.view_settings.view_transform='Standard'
 scene.render.image_settings.color_mode='RGB'
 cameras={
  'graybox_main':add_camera('007_graybox_main',(-1.3,-4.9,2.4),(-0.2,0.8,1.05),cams),
  'graybox_reverse':add_camera('007_graybox_reverse',(1.9,1.05,1.8),(-0.5,1.35,0.8),cams),
  'graybox_top':add_camera('007_graybox_top',(0,0,9),(0,0,0),cams,True,8.0),
  'da3_front':add_camera('007_DA3_front',(8,-5.8,2.55),(8,0,1),cams),
  'da3_reverse':add_camera('007_DA3_reverse',(9.2,3.8,2.6),(8,0,0.85),cams),
  'da3_top':add_camera('007_DA3_top',(8,0,8.5),(8,0,0),cams,True,8.0)
 }
 bpy.context.view_layer.update()
 def rrender(name,cam,which):
  for obj in grayobjects:obj.hide_render=which!='graybox'
  for obj in imported:obj.hide_render=which!='da3'
  scene.camera=cam
  dst=OUT/(name+'.png');assert not dst.exists()
  scene.render.filepath=str(dst);bpy.ops.render.render(write_still=True)
  return {'file':dst.name,'sha256':sha(dst),'bytes':dst.stat().st_size}
 # save all visible in .blend for toggling, render controlled separate visibility
 artifacts=[]
 for name,cam in cameras.items():artifacts.append(rrender(name,cam,'graybox' if name.startswith('graybox') else 'da3'))
 for o in grayobjects+imported:o.hide_render=False
 scene.camera=cameras['graybox_main']
 dest=OUT/'blender_scene_007.blend'
 assert not dest.exists()
 bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
 bpy.context.view_layer.update()
 byid={o['war96_id']:o for o in grayobjects}
 top=bounds(byid['north_table'])[1][2]
 audit={
  'one_blender_scene':scene.name,'editable_proxy_objects':len(grayobjects),
  'da3_glb_meshes':len(imported),
  'graybox_ids':list(byid.keys()),
  'key_count':len([o for o in grayobjects if o['war96_id']=='key_K']),
  'layout_coordinates':'X east, Y north, Z up; inherited X1 agent hypotheses',
  'table_bbox_m_assumed':bounds(byid['north_table']),
  'east_door_bbox_m_assumed':bounds(byid['east_door']),
  'paper_bbox_m_assumed':bounds(byid['documents']),
  'folder_bbox_m_assumed':bounds(byid['blue_folder']),
  'key_bbox_m_assumed':bounds(byid['key_K']),
  'support_bottom_minus_table_top_m_assumed':{k:round(bounds(byid[k])[0][2]-top,5) for k in ('documents','blue_folder','key_K')},
  'da3_reference':{'source':str(GLB),'sha256':sha(GLB),'native_units':'unknown','preview_scale':preview_scale,
   'translation_world_x':8,'orientation_method':'two DA3 visible plane normals, user-visible preview not calibrated',
   'registered_to_graybox':False,'glb_mesh_bbox_after_preview':bounds(imported[0]),'glb_vertex_count':sum(len(o.data.vertices) for o in imported),
   'glb_faces_count':sum(len(o.data.polygons) for o in imported)},
  'renders':artifacts,'blend_file':{'path':dest.name,'sha256':sha(dest),'bytes':dest.stat().st_size},
  'outstanding':['No exact DA3->metric room correspondence','No GLB hidden wall/door depth',
   'No model-authored isolated key_K mesh','No independently validated camera re-projection',
   'Proxy positions are frozen X1 script assumptions, not recovered by DA3']
 }
 freeze('scene-audit.json',audit)
 print('WAR96_007_BLENDER_OK',json.dumps({'blend_sha256':audit['blend_file']['sha256'],'graybox_objects':len(grayobjects),
    'DA3_vertices':audit['da3_reference']['glb_vertex_count'],'key_count':audit['key_count'],
    'support':audit['support_bottom_minus_table_top_m_assumed'],'renders':len(artifacts)}))
if __name__=='__main__':run()
