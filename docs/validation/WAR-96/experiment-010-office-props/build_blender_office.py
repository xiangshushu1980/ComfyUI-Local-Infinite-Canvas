"""WAR-96 010 office: Blender MCP own workspace, layout based on observed image, metric hypotheses labeled.
Four individually editable props laptop, smartphone, pen, file_folder; move only smartphone.
"""
import bpy,json,hashlib,math,datetime,time
from pathlib import Path
from mathutils import Vector
R=Path(__file__).resolve().parent;OUT=R/'blender_run'
SRC=R/'qwen_source.png';DA3=R/'da3_run_01/surface.glb'
assert SRC.exists() and DA3.exists() and not OUT.exists()
OUT.mkdir()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def dump(n,obj):
 p=OUT/n;assert not p.exists();p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def mat(n,rgb):
 m=bpy.data.materials.new(n);m.diffuse_color=tuple(v/255 for v in rgb)+(1,);return m
def cuboid(n,center,sz,m,coll,parent=None):
 mesh=bpy.data.meshes.new(n+'_mesh')
 x,y,z=[v/2 for v in sz]
 verts=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
 faces=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new(n,mesh);coll.objects.link(ob);ob.location=center;ob.parent=parent;ob.data.materials.append(m)
 ob['sourceClass']='Agent_ASSUMED_METER_XY_FROM_QWEN_IMAGE_AND_PROMPT';ob['experimentSequenceNo']=10
 return ob
def cam(n,loc,target,coll,ortho=False,scale=7.3):
 c=bpy.data.cameras.new(n);o=bpy.data.objects.new(n,c);coll.objects.link(o)
 o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if ortho:c.type='ORTHO';c.ortho_scale=scale
 else:c.lens=28
 return o
def sig(o):
 bpy.context.view_layer.update()
 return [[round(float(v),7) for v in row] for row in o.matrix_world]
def run():
 start=utc();t=time.perf_counter()
 assert set(bpy.data.objects.keys()) <= {'Cube','Camera','Light'},'MCP Blender not fresh'
 for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
 scene=bpy.context.scene
 scene['task']='WAR-96-010'
 scene['sourceImageSha256']=sha(SRC);scene['sourceDa3Sha256']=sha(DA3)
 scene['metricRecoveredFromImageOrDa3']=False
 scene['doorInSource']='CLOSED'
 gray=bpy.data.collections.new('010_AGENT_EDITABLE_GRAYBOX');scene.collection.children.link(gray)
 deep=bpy.data.collections.new('010_ACTUAL_DA3_VISIBLE_UNREGISTERED');scene.collection.children.link(deep)
 cams=bpy.data.collections.new('010_REVIEW_CAMERAS');scene.collection.children.link(cams)
 c={'wall':(212,218,220),'floor':(225,230,230),'wood':(189,160,122),
 'metal':(75,81,89),'chair':(47,76,92),'cabinet':(157,165,176),'laptop':(37,40,47),
 'phone':(25,25,29),'pen':(23,30,35),'file':(44,102,205),'door':(166,171,167)}
 M={k:mat('010_'+k,v) for k,v in c.items()}
 W,H,Z=5.4,4.6,2.78
 cuboid('floor',(0,0,-.04),(W,H,.08),M['floor'],gray)
 cuboid('north_wall',(0,H/2-.045,Z/2),(W,.09,Z),M['wall'],gray)
 cuboid('west_wall',(-W/2+.045,0,Z/2),(.09,H,Z),M['wall'],gray)
 # Source image has a closed right-wall door; Blender visibly models panel, not an opened portal.
 door_y=1.0;clear=.88;dheight=2.10
 low=door_y-clear/2;high=door_y+clear/2
 for name,a,b in [('east_wall_south',-H/2,low),('east_wall_north',high,H/2)]:
  cuboid(name,(W/2-.045,(a+b)/2,Z/2),(.09,b-a,Z),M['wall'],gray)
 cuboid('east_wall_lintel',(W/2-.045,door_y,(dheight+Z)/2),(.09,clear,Z-dheight),M['wall'],gray)
 panel=cuboid('closed_door_panel',(W/2-.10,door_y,dheight/2),(.055,clear-.05,dheight),M['door'],gray)
 panel['observedClosedDoor']=True;panel['source']='QWEN_PICTURE_DIRECT_DOOR_STATE'
 # Desk and tall-ish filing cabinet: both editable and aligned by photo-derived relationships, not metric recovery.
 desk=cuboid('office_desk_top',(-.55,.52,.79),(2.20,1.06,.055),M['wood'],gray)
 for x in (-1.48,.38):
  for y in (.13,.91):cuboid('desk_leg_%.2f_%.2f'%(x,y),(x,y,.385),(.09,.08,.77),M['metal'],gray)
 cabinet=cuboid('file_cabinet',(1.0,.87,.55),(.67,.58,1.10),M['cabinet'],gray)
 for h in (.29,.56,.83):
  cuboid('cabinet_handle_%.2f'%h,(1.0,.565,h),(.34,.045,.018),M['metal'],gray)
 # One chair to front-right; backrest outward, seat faces desk laptop (north).
 chair=bpy.data.objects.new('desk_chair',None);gray.objects.link(chair);chair.location=(.45,-.78,0)
 chair['facesLaptop']=True;chair['source']='QWEN_VISIBLE_RELATION_METRIC_ASSUMED'
 cuboid('chair_seat',(0,0,.49),(.55,.53,.10),M['chair'],gray,chair)
 cuboid('chair_backrest',(0,-.28,.94),(.55,.09,.72),M['chair'],gray,chair)
 cuboid('chair_column',(0,0,.27),(.12,.12,.49),M['metal'],gray,chair)
 for y in (-.22,.22):
  cuboid('chair_foot_%s'%y,(0,y,.04),(.45,.05,.07),M['metal'],gray,chair)
 # Four independent semantic props. Every real-world coordinate is an assumed placement.
 props={}
 laptop=bpy.data.objects.new('laptop',None);gray.objects.link(laptop);laptop.location=(-.50,.70,.83)
 laptop['semanticRole']='laptop';laptop['independentEditorObject']=True
 cuboid('laptop_base',(0,0,0),(.49,.33,.03),M['laptop'],gray,laptop)
 cuboid('laptop_screen',(0,.16,.17),(.49,.025,.34),M['laptop'],gray,laptop)
 props['laptop']=laptop
 phone=cuboid('smartphone',(.16,.23,.837),(.16,.27,.018),M['phone'],gray)
 phone['semanticRole']='smartphone';phone['independentEditorObject']=True;props['smartphone']=phone
 bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.008,depth=.225,location=(-.27,.22,.833),rotation=(0,math.pi/2,.15))
 pen=bpy.context.object;pen.name='pen'
 for group in list(pen.users_collection):group.objects.unlink(pen)
 gray.objects.link(pen);pen.data.materials.append(M['pen']);pen['semanticRole']='pen';pen['independentEditorObject']=True
 props['pen']=pen
 file=cuboid('file_folder',(-1.20,.52,.826),(.38,.33,.013),M['file'],gray)
 file['semanticRole']='file_folder';file['independentEditorObject']=True
 props['file_folder']=file
 for n,obj in props.items():obj['sourceClass']='QWEN_VISUAL_SEMANTIC_PLUS_AGENT_METRIC_HYPOTHESIS'
 # Actual DA3 visible-only, no invented metric alignment or converted object IDs.
 bpy.ops.import_scene.gltf(filepath=str(DA3))
 imported=[o for o in bpy.context.selected_objects if o.type=='MESH']
 assert imported
 for o in imported:
  for col in list(o.users_collection):col.objects.unlink(o)
  deep.objects.link(o);o.location.x+=8
  o['sourceClass']='ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED'
 scene.render.engine='BLENDER_WORKBENCH'
 scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
 scene.display.shading.color_type='MATERIAL';scene.display.shading.light='STUDIO'
 scene.display.shading.show_cavity=True;scene.display.shading.show_shadows=True
 scene.view_settings.view_transform='Standard'
 cameras={'main':cam('010_main_SW',(-2.2,-3.7,2.65),(-.35,.55,.8),cams),
  'top':cam('010_top',(0,0,8),(0,0,0),cams,True,7.2),
  'reverse':cam('010_reverse_NE',(1.65,1.6,2.05),(-.60,.4,.83),cams)}
 # Extra desk closeup for tracking small prop visibility.
 detail=cam('010_detail',(-.90,-1.35,2.0),(-.56,.56,.80),cams,True,2.4)
 def render(prefix):
  for o in imported:o.hide_render=True
  for name,camobj in {**cameras,'detail':detail}.items():
   scene.camera=camobj
   dest=OUT/(prefix+'_'+name+'.png');assert not dest.exists()
   scene.render.filepath=str(dest);bpy.ops.render.render(write_still=True)
  for o in imported:o.hide_render=False
  scene.camera=cameras['main']
 before={n:sig(ob) for n,ob in props.items()}
 render('initial')
 ini=OUT/'010_initial.blend';bpy.ops.wm.save_as_mainfile(filepath=str(ini),compress=True)
 mid=utc();initms=round((time.perf_counter()-t)*1000)
 stage={'experimentNo':10,'stageId':'03_blender_office_initial',
 'startedAtUtc':start,'endedAtUtc':mid,'wallDurationMs':initms,'status':'SUCCESS',
 'blendSha256':sha(ini),'sourceQwenSha256':sha(SRC),'sourceGlbSha256':sha(DA3),
 'renderSha256':{n:sha(OUT/('initial_'+n+'.png')) for n in [*cameras,'detail']},
 'editableSemanticProps':list(props),'metricScaleRecovered':False}
 dump('initial-audit.json',{'stage':stage,'worldTransforms':before,'cabinetAndDoorAssumed':'metric and location unverified',
 'imageDoorMismatch':'Generated door is closed, while prompt requested open'})
 with (R/'stage-events.jsonl').open('a') as f:f.write(json.dumps(stage,ensure_ascii=False)+'\n')
 print('010_OFFICE_INITIAL',ini.name,sha(ini),initms,flush=True)
 t2=time.perf_counter();start2=utc()
 phone.location.x=.27;phone.location.y=.72;phone['state']='moved'
 after={n:sig(ob) for n,ob in props.items()}
 assert before['smartphone']!=after['smartphone']
 assert all(before[n]==after[n] for n in ('laptop','pen','file_folder'))
 render('moved')
 final=OUT/'010_smartphone_moved.blend'
 bpy.ops.wm.save_as_mainfile(filepath=str(final),compress=True)
 ev={'experimentNo':10,'stageId':'04_office_phone_move','startedAtUtc':start2,'endedAtUtc':utc(),
 'wallDurationMs':round((time.perf_counter()-t2)*1000),'status':'SUCCESS',
 'revisionId':'010-phone-move-01','blendSha256':sha(final),
 'phoneDeltaXY':[.11,.49],'laptopPenFolderWorldTransformsUnchanged':True,
 'renderSha256':{n:sha(OUT/('moved_'+n+'.png')) for n in [*cameras,'detail']}}
 dump('prop-motion-audit.json',{'stage':ev,'before':before,'after':after})
 with (R/'stage-events.jsonl').open('a') as f:f.write(json.dumps(ev,ensure_ascii=False)+'\n')
 print('010_OFFICE_PHONE_MOVED',sha(final),ev['wallDurationMs'],flush=True)
if __name__=='__main__':run()
