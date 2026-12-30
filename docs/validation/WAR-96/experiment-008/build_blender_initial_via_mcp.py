"""008 Blender via ISOLATED existing MCP pool: initial editable layout + actual DA3 visible GLB.
The chair yaw baseline deliberately uses naive +Y orientation; NOT an observed CV agent error.
"""
import bpy,json,hashlib,math,datetime
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'blender_initial_run_01'
SOURCE=ROOT/'request-frozen.json'
PROPOSAL=ROOT/'agent-scene-proposal-v0.json'
DA3=ROOT/'da3_b_run_01/surface.glb'
ROI=ROOT/'da3-b-roi-glb-analysis.json'
assert not OUT.exists()
assert all(x.exists() for x in (SOURCE,PROPOSAL,DA3,ROI))
OUT.mkdir()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def freeze(name,obj):
 p=OUT/name
 assert not p.exists()
 p.write_text(json.dumps(obj,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
def material(name,c):
 m=bpy.data.materials.new(name)
 rgb=tuple(float(x)/255 for x in c)
 m.diffuse_color=(*rgb,1.)
 return m
def box(name,loc,size,color,coll,parent=None):
 mesh=bpy.data.meshes.new(name+'_mesh')
 sx,sy,sz=[v/2 for v in size]
 verts=[(-sx,-sy,-sz),(sx,-sy,-sz),(sx,sy,-sz),(-sx,sy,-sz),(-sx,-sy,sz),(sx,-sy,sz),(sx,sy,sz),(-sx,sy,sz)]
 faces=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);coll.objects.link(ob)
 ob.parent=parent
 ob.location=loc
 ob.data.materials.append(color)
 ob['war96ExperimentNo']=8
 ob['source']='FROZEN_SCENE_PROPOSAL_NOT_DA3'
 return ob
def camera(name,location,target,coll,ortho=False,scale=7.5,lens=28):
 cam=bpy.data.cameras.new(name)
 o=bpy.data.objects.new(name,cam);coll.objects.link(o)
 o.location=location;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if ortho:cam.type='ORTHO';cam.ortho_scale=scale
 else:cam.type='PERSP';cam.lens=lens
 return o
def bounds(o):
 return [[round(min((o.matrix_world@Vector(v))[i] for v in o.bound_box),5) for i in range(3)],
         [round(max((o.matrix_world@Vector(v))[i] for v in o.bound_box),5) for i in range(3)]]
def run():
 scene=bpy.context.scene
 assert len(bpy.data.objects)<=3 and set(bpy.data.objects.keys())<={'Cube','Camera','Light'},'MCP pool not clean; prevent modifying another scene'
 for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
 req=json.loads(SOURCE.read_text())
 proposal=json.loads(PROPOSAL.read_text())
 R=req['scene'];room=R['room_assumed_m']
 scene['experimentNo']=8;scene['evidenceStatus']='STUDY_ONLY_NOT_APPROVED'
 scene['sourcePromptSha256']=hashlib.sha256(req['prompt'].encode()).hexdigest()
 scene['qwenImageSha256']=sha(ROOT/'qwen_b_run_01/output-00.png')
 scene['da3GlbSha256']=sha(DA3)
 scene['sourceProposalSha256']=sha(PROPOSAL)
 scene['scaleBoundary']='scene dimensions assumed; DA3 units not meters'
 gray=bpy.data.collections.new('008_EDITABLE_AGENT_SCENE_PROPOSAL');scene.collection.children.link(gray)
 da3=bpy.data.collections.new('008_DA3_VISIBLE_UNREGISTERED_REFERENCE');scene.collection.children.link(da3)
 cams=bpy.data.collections.new('008_REVIEW_CAMERAS');scene.collection.children.link(cams)
 mats={k:material(k,v) for k,v in {'wall':(198,208,215),'floor':(224,230,227),'table':(167,131,94),'tableleg':(86,91,99),'chair':(56,100,136),'chairleg':(64,70,74),'mug':(200,43,45),'pen':(30,34,40),'doorframe':(99,132,124)}.items()}
 grayobjects=[]
 def b(*args,**kwargs):
  o=box(*args,**kwargs);grayobjects.append(o);return o
 w,h,ceiling=room
 b('floor',(0,0,-.04),(w,h,.08),mats['floor'],gray)
 b('north_wall',(0,h/2-.045,ceiling/2),(w,.09,ceiling),mats['wall'],gray)
 b('west_wall',(-w/2+.045,0,ceiling/2),(.09,h,ceiling),mats['wall'],gray)
 y0=R['east_door']['center_y'];clear=R['east_door']['clear_width_m'];height=R['east_door']['height_m']
 left,right=y0-clear/2,y0+clear/2
 # East wall segments with genuine empty passage, no solid door polygon.
 for name,ymin,ymax in [('east_wall_north',right,h/2),('east_wall_south',-h/2,left)]:
  b(name,(w/2-.045,(ymin+ymax)/2,ceiling/2),(.09,ymax-ymin,ceiling),mats['wall'],gray)
 b('east_door_lintel',(w/2-.045,y0,(ceiling+height)/2),(.09,clear,ceiling-height),mats['doorframe'],gray)
 tb=R['table'];tw,td,th=tb['size']
 b('central_table_top',(0,0,th+.018),(tw,td,.036),mats['table'],gray)
 for dx in (-tw/2+.17,tw/2-.17):
  for dy in (-td/2+.15,td/2-.15):
   b('table_leg_'+str(round(dx,2))+'_'+str(round(dy,2)),(dx,dy,th/2),(.09,.09,th),mats['tableleg'],gray)
 # All default +Y chair yaw, an explicit naive initial orientation for semantic correction experiment.
 anchors={}
 for ch in R['chairs']:
  x,y,_=ch['center']; name=ch['id']
  ob=bpy.data.objects.new(name,None);gray.objects.link(ob);ob.location=(x,y,0)
  ob['war96_id']=name;ob['functionTargetHeading']=ch['faces'];ob['initialNaiveYawDegrees']=0
  anchors[name]=ob
  b(name+'_seat',(0,0,.46),(.48,.48,.07),mats['chair'],gray,parent=ob)
  b(name+'_backrest',(0,-.265,.715),(.48,.08,.49),mats['chair'],gray,parent=ob)
  for lx in (-.18,.18):
   for ly in (-.18,.18):
    b(name+'_leg_'+str(lx)+'_'+str(ly),(lx,ly,.215),(.04,.04,.43),mats['chairleg'],gray,parent=ob)
  ob.rotation_euler.z=0
 # A red mug / pen are proxy objects from script requirements, NOT DA3 instance meshes.
 bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.065, depth=.115, location=(.55,.14,th+.075))
 mug=bpy.context.object;mug.name='red_mug';mug.data.materials.append(mats['mug'])
 for c in list(mug.users_collection):c.objects.unlink(mug)
 gray.objects.link(mug);mug['war96_id']='red_mug';mug['source']='FROZEN_PROPS_NOT_DA3';grayobjects.append(mug)
 bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.009, depth=.27, location=(-.4,-.15,th+.032),rotation=(0,math.pi/2,.25))
 pen=bpy.context.object;pen.name='pen';pen.data.materials.append(mats['pen'])
 for c in list(pen.users_collection):c.objects.unlink(pen)
 gray.objects.link(pen);pen['war96_id']='pen';pen['source']='FROZEN_PROPS_NOT_DA3';grayobjects.append(pen)
 # Import actual DA3 glb, translate to separate world area, WITHOUT claiming metric registration.
 bpy.ops.import_scene.gltf(filepath=str(DA3))
 imported=[o for o in bpy.context.selected_objects if o.type=='MESH']
 assert imported,'DA3 GLB contains no mesh'
 roi=json.loads(ROI.read_text())
 floor=Vector(roi['rois']['floor_central']['plane']['normal'])
 east=Vector(roi['rois']['east_wall']['plane']['normal'])
 ez=(-floor).normalized();ex0=(-east).normalized()
 ey=ez.cross(ex0).normalized();ex=ey.cross(ez).normalized()
 rot=Matrix(((ex.x,ex.y,ex.z),(ey.x,ey.y,ey.z),(ez.x,ez.y,ez.z))).to_4x4()
 anchor=Vector(roi['rois']['floor_central']['median_position_da3_units'])
 xf=Matrix.Translation(Vector((8.0,0,0)))@rot@Matrix.Scale(5.0,4)@Matrix.Translation(-anchor)
 native=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
 for o in imported:
  for c in list(o.users_collection):c.objects.unlink(o)
  da3.objects.link(o);o.matrix_world=xf@native
  o['sourceGlbSha256']=sha(DA3);o['metricRegistrationValidated']=False
 scene.render.engine='BLENDER_WORKBENCH'
 scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
 scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
 scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
 scene.view_settings.view_transform='Standard'
 cameras={
 'graybox_main':camera('008_main_SW',(-2.3,-4.8,2.4),(0,0,1),cams),
 'graybox_reverse':camera('008_reverse_NE',(2.05,1.38,1.65),(-.1,-.2,.65),cams,lens=24),
 'graybox_top':camera('008_top',(0,0,8.2),(0,0,0),cams,True,7.4),
 'da3_front':camera('008_DA3_front',(7.9,-5.3,2.6),(8,0,1.0),cams),
 'da3_reverse':camera('008_DA3_reverse',(8.8,3.9,2.9),(8,0,1.0),cams),
 'da3_top':camera('008_DA3_top',(8,0,8.3),(8,0,0),cams,True,8.0)
 }
 bpy.context.view_layer.update()
 artifacts=[]
 for name,cam in cameras.items():
  for o in grayobjects:o.hide_render=name.startswith('da3')
  for o in imported:o.hide_render=name.startswith('graybox')
  scene.camera=cam;f=OUT/(name+'.png');assert not f.exists()
  scene.render.filepath=str(f);bpy.ops.render.render(write_still=True)
  artifacts.append({'name':name,'path':f.name,'sha256':sha(f),'bytes':f.stat().st_size})
 for o in grayobjects+imported:o.hide_render=False
 scene.camera=cameras['graybox_main']
 blend=OUT/'008_blender_initial.blend';assert not blend.exists()
 bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
 bpy.context.view_layer.update()
 wrong={'chair_w':-90,'chair_e':90,'chair_n':180,'chair_s':0}
 nonchairs={o.name:tuple(round(x,6) for row in o.matrix_world for x in row) for o in grayobjects if not o.name.startswith('chair_')}
 audit={'status':'INITIAL_EDITABLE_GRAYBOX_AND_DA3_REFERENCE','blendSha256':sha(blend),'proposalSha256':sha(PROPOSAL),
 'defaultChairHeadingDeg':0,'targetYawDeg':wrong,'failedFunctionalChairDirections':[k for k,a in wrong.items() if a!=0],
 'roomDimensionsAssumedM':room,'sourceGlbSha256':sha(DA3),'oneSharedEditableGrayboxScene':True,
 'da3InSeparateUnregisteredCollection':True,'da3MeshVertices':sum(len(o.data.vertices) for o in imported),
 'da3MeshFaces':sum(len(o.data.polygons) for o in imported),'visibleOnly':True,
 'grayboxObjects':len(grayobjects),'redMugCount':len([o for o in grayobjects if o.name=='red_mug']),
 'penCount':len([o for o in grayobjects if o.name=='pen']),'doorwayOpen':True,
 'nonChairWorldMatrixSignature':hashlib.sha256(json.dumps(nonchairs,sort_keys=True).encode()).hexdigest(),
 'renders':artifacts,'unapproved':True,'baselineNotice':'Chair direction failure is deliberate generic placeholder baseline, NOT AI image reading error',
 'limits':['No metric DA3/Blender registration','No complete hidden DA3 surfaces','No Blender physics/mesh collision proof','No user approval']}
 freeze('scene-audit.json',audit)
 print('008_INITIAL_BLENDER_OK',json.dumps({'blendSha256':audit['blendSha256'],'chairsWrong':audit['failedFunctionalChairDirections'],'da3Vertices':audit['da3MeshVertices'],'renders':len(artifacts)},ensure_ascii=False))
if __name__=='__main__':run()
