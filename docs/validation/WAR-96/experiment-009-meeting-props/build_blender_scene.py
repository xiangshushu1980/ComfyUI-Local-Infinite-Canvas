"""WAR-96 009 isolated Blender MCP payload. Assumed metric graybox, actual DA3 GLB reference.
Two frozen Blender states: initial and red-mug-moved. No production source edit.
"""
import bpy,json,hashlib,math,datetime,time
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'blender_run'
SOURCE=ROOT/'qwen_source.png'
DA3=ROOT/'da3_run_01/surface.glb'
OBS=ROOT/'semantic-observations.json'
assert SOURCE.exists() and DA3.exists() and OBS.exists()
assert not OUT.exists(),'Blender run already exists: do not overwrite'
OUT.mkdir()
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dump(n,v):
 p=OUT/n;assert not p.exists();p.write_text(json.dumps(v,indent=2,ensure_ascii=False,sort_keys=True)+'\n')
def mat(name,rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=tuple(v/255 for v in rgb)+(1,);return m
def box(name,loc,dim,m,collection,parent=None,category='agent_hypothesis'):
 mesh=bpy.data.meshes.new(name+'_mesh')
 sx,sy,sz=(a/2 for a in dim)
 vs=[(-sx,-sy,-sz),(sx,-sy,-sz),(sx,sy,-sz),(-sx,sy,-sz),(-sx,-sy,sz),(sx,-sy,sz),(sx,sy,sz),(-sx,sy,sz)]
 faces=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh.from_pydata(vs,[],faces);mesh.update()
 o=bpy.data.objects.new(name,mesh);collection.objects.link(o);o.parent=parent;o.location=loc;o.data.materials.append(m)
 o['sourceClass']=category;o['experimentSequenceNo']=9
 return o
def makecam(name,loc,target,coll,top=False,scale=7.0):
 c=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,c);coll.objects.link(o);o.location=loc
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if top:c.type='ORTHO';c.ortho_scale=scale
 else:c.lens=28
 return o
def run():
 tstart=time.perf_counter();start=utc()
 assert set(bpy.data.objects.keys()) <= {'Cube','Camera','Light'},'MCP pool not fresh; refuse to alter unrelated scene'
 for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
 scene=bpy.context.scene
 scene['task']='WAR-96-009';scene['sourceQwenSha256']=sha(SOURCE);scene['sourceDa3Sha256']=sha(DA3)
 scene['metricRecoveredFromDa3']=False
 scene['dimensionsOrigin']='Agent assumption checked against single Qwen image; no metric ground truth'
 gray=bpy.data.collections.new('009_EDITABLE_SEMANTIC_LAYOUT');scene.collection.children.link(gray)
 deep=bpy.data.collections.new('009_DA3_ACTUAL_VISIBLE_SURFACE_UNREGISTERED');scene.collection.children.link(deep)
 cams=bpy.data.collections.new('009_REVIEW_CAMERAS');scene.collection.children.link(cams)
 colors={'wall':(207,216,221),'floor':(222,228,226),'top':(190,157,115),'legs':(72,77,82),
 'chair':(62,102,135),'mug':(214,43,43),'pen':(28,36,48),'door':(141,169,162)}
 mats={k:mat('009_'+k,v) for k,v in colors.items()}
 W,H,Z=5.5,4.35,2.75
 tabletop_h=.76
 # Interior scale and unobserved walls are EXPLICIT metric assumptions.
 box('floor',(0,0,-.04),(W,H,.08),mats['floor'],gray)
 box('north_wall',(0,H/2-.04,Z/2),(W,.08,Z),mats['wall'],gray)
 box('west_wall',(-W/2+.04,0,Z/2),(.08,H,Z),mats['wall'],gray)
 door_y=1.13;door_w=.94;door_h=2.08
 left,right=door_y-door_w/2,door_y+door_w/2
 for name,y1,y2 in [('east_wall_south',-H/2,left),('east_wall_north',right,H/2)]:
  box(name,(W/2-.04,(y1+y2)/2,Z/2),(.08,y2-y1,Z),mats['wall'],gray)
 box('east_door_lintel',(W/2-.04,door_y,(door_h+Z)/2),(.08,door_w,Z-door_h),mats['door'],gray)
 table=box('central_table_top',(0,0,tabletop_h+.02),(2.05,1.13,.04),mats['top'],gray)
 for ix in (-.83,.83):
  for iy in (-.40,.40):box('table_leg_%s_%s'%(ix,iy),(ix,iy,tabletop_h/2),(.08,.08,tabletop_h),mats['legs'],gray)
 # Four functional chairs; heading reconciles backrests with table-facing constraint.
 chair_defs={'chair_w':((-1.54,0.0),-90),'chair_e':((1.53,0.02),90),
             'chair_n':((0.0,1.10),180),'chair_s':((0.0,-1.18),0)}
 for name,((x,y),ang) in chair_defs.items():
  parent=bpy.data.objects.new(name,None);gray.objects.link(parent)
  parent.location=(x,y,0);parent.rotation_euler.z=math.radians(ang)
  parent['sourceClass']='IMAGE_RELATION_AND_PROMPT_CONSTRAINT_METRIC_ASSUMED'
  parent['facingTowardTable']=True;parent['headingDegrees']=ang
  box(name+'_seat',(0,0,.45),(.50,.49,.075),mats['chair'],gray,parent)
  box(name+'_backrest',(0,-.285,.73),(.50,.075,.49),mats['chair'],gray,parent)
  for dx in (-.19,.19):
   for dy in (-.18,.18):
    box(name+'_leg_%s_%s'%(dx,dy),(dx,dy,.21),(.04,.04,.42),mats['legs'],gray,parent)
 # Small-prop positions are semantic placement hypotheses, NOT DA3 detection.
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.072,depth=.12,location=(-.05,.12,tabletop_h+.105))
 mug=bpy.context.object;mug.name='red_mug'
 for c in list(mug.users_collection):c.objects.unlink(mug)
 gray.objects.link(mug);mug.data.materials.append(mats['mug'])
 mug['war96SemanticId']='red_mug';mug['sourceClass']='QWEN_VISIBLE_PROP_PLUS_AGENT_ASSUMED_XY'
 mug['state']='initial';mug['isEditableIndependentObject']=True
 # Cup's handle is child, so moving the mug root moves the complete prop.
 bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,location=(.032,.12,tabletop_h+.12),major_radius=.043,minor_radius=.011)
 handle=bpy.context.object;handle.name='red_mug_handle'
 for c in list(handle.users_collection):c.objects.unlink(handle)
 gray.objects.link(handle);handle.data.materials.append(mats['mug'])
 handle.parent=mug
 from mathutils import Matrix
 bpy.context.view_layer.update()
 handle.matrix_parent_inverse=mug.matrix_world.inverted()
 handle['sourceClass']='MUG_HANDLE_CHILD_ASSUMED'
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.009,depth=.24,
  location=(-.44,-.19,tabletop_h+.045),rotation=(0,math.pi/2,.19))
 pen=bpy.context.object;pen.name='pen'
 for c in list(pen.users_collection):c.objects.unlink(pen)
 gray.objects.link(pen);pen.data.materials.append(mats['pen'])
 pen['war96SemanticId']='pen';pen['sourceClass']='QWEN_VISIBLE_PROP_PLUS_AGENT_ASSUMED_XY'
 pen['isEditableIndependentObject']=True;pen['mustRemainUnchanged']=True
 # Import TRUE DA3 visible-only GLB. Translation keeps it separate: no fake registration.
 bpy.ops.import_scene.gltf(filepath=str(DA3))
 imported=[o for o in bpy.context.selected_objects if o.type=='MESH']
 assert imported,'DA3 GLB import empty'
 for o in imported:
  for c in list(o.users_collection):c.objects.unlink(o)
  deep.objects.link(o);o.location.x+=8
  o['sourceClass']='REAL_DA3_UNREGISTERED_SINGLE_VIEW'
  o['sourceSha256']=sha(DA3)
 scene.render.engine='BLENDER_WORKBENCH'
 scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
 scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
 scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
 scene.view_settings.view_transform='Standard'
 cc={
 'main':makecam('009_main_SW',(-2.10,-4.45,2.55),(0,0,.9),cams),
 'top':makecam('009_top',(0,0,8.0),(0,0,0),cams,True,7.3),
 'reverse':makecam('009_reverse_NE',(1.65,1.72,1.72),(0,-.30,.70),cams)
 }
 def renders(prefix):
  for o in imported:o.hide_render=True
  for name,cam in cc.items():
   scene.camera=cam
   f=OUT/(prefix+'_'+name+'.png');assert not f.exists()
   scene.render.filepath=str(f);bpy.ops.render.render(write_still=True)
  for o in imported:o.hide_render=False
 def sig(o):
  bpy.context.view_layer.update()
  return [[round(float(v),8) for v in row] for row in o.matrix_world]
 # Stage 03 frozen initial.
 before={'red_mug':sig(mug),'pen':sig(pen),'mugLocation':[float(x) for x in mug.location]}
 renders('initial');scene.camera=cc['main']
 initial=OUT/'009_initial.blend';bpy.ops.wm.save_as_mainfile(filepath=str(initial),compress=True)
 tmid=time.perf_counter();mid=utc()
 stage={'experimentNo':9,'stageId':'03_blender_initial','startedAtUtc':start,'endedAtUtc':mid,
   'wallDurationMs':round((tmid-tstart)*1000),'status':'SUCCESS',
   'blendSha256':sha(initial),'renderSha256':{k:sha(OUT/('initial_'+k+'.png')) for k in cc},
   'basis':'VISIBLE_SEMANTIC_ASSUMPTIONS_WITH_DA3_RELATIVE_GUIDE',
   'actualDa3Sha256':sha(DA3),'imageSha256':sha(SOURCE),'metricCalibrated':False,
   'viewCount':3}
 dump('initial-audit.json',{'stage':stage,'beforeTransforms':before,'chairHeadingDeg':{k:v[1] for k,v in chair_defs.items()},
 'sceneMetricAssumptions':{'room':(W,H,Z),'table':(2.05,1.13,tabletop_h),'doorWidth':door_w,'doorY':door_y},
 'editableProps':['red_mug','pen'],'DA3ImportedMeshCount':len(imported),'DA3ImportedVertices':sum(len(o.data.vertices) for o in imported),
 'notes':'Image-visible props independently instantiated; no DA3 object identity; scale and positions NOT autonomously recovered'})
 with (ROOT/'stage-events.jsonl').open('a') as f:f.write(json.dumps(stage,ensure_ascii=False)+'\n')
 print('009_BLENDER_INITIAL_FROZEN',sha(initial),stage['wallDurationMs'],flush=True)
 # Stage 04: ONLY mug root moves, pen and room meshes remain byte-level coords/matrices.
 tmove=time.perf_counter();move_start=utc()
 mug.location.x=.49;mug.location.y=.22;mug['state']='moved'
 bpy.context.view_layer.update()
 after={'red_mug':sig(mug),'pen':sig(pen),'mugLocation':[float(x) for x in mug.location]}
 assert after['pen']==before['pen'],'Stationary pen transformed!'
 assert before['red_mug']!=after['red_mug'],'Mug failed to move'
 assert (mug.location.x+.0)**2>=.1
 renders('moved');scene.camera=cc['main']
 final=OUT/'009_mug_moved.blend';bpy.ops.wm.save_as_mainfile(filepath=str(final),compress=True)
 end=utc();tend=time.perf_counter()
 moved={'experimentNo':9,'stageId':'04_prop_move','startedAtUtc':move_start,'endedAtUtc':end,
   'wallDurationMs':round((tend-tmove)*1000),'status':'SUCCESS',
   'blendSha256':sha(final),'renderSha256':{k:sha(OUT/('moved_'+k+'.png')) for k in cc},
   'redMugMoved':True,'penSameWorldMatrix':True,'mugDeltaXY':[round(float(mug.location[i]-before['mugLocation'][i]),4) for i in (0,1)],
   'revisionId':'009-revision-mug-01','priorRevisionId':'009-initial-v0',
   'limits':['No visual evidence from source for moved location','Source position and new position are Agent coordinate assumptions']}
 dump('prop-motion-audit.json',{'stage':moved,'before':before,'after':after,
   'mugSource':'IMAGE_DIRECT_ID_PLUS_AGENT_POSITION','penSource':'IMAGE_DIRECT_ID_PLUS_AGENT_POSITION',
   'artifacts':['009_initial.blend','009_mug_moved.blend']})
 with (ROOT/'stage-events.jsonl').open('a') as f:f.write(json.dumps(moved,ensure_ascii=False)+'\n')
 print('009_BLENDER_MOVED_FROZEN',sha(final),moved['wallDurationMs'],flush=True)
if __name__=='__main__':run()
