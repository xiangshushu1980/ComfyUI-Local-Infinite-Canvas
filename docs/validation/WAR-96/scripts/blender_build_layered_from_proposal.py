"""WAR-96 reusable RESEARCH-ONLY Blender construction engine for a frozen scene-proposal.
Runs inside an isolated Blender MCP pool, never modifies production code or external scenes.
Scene object metric poses are explicitly Agent assumptions, not recovered DA3 meters.
The injected global EXP_ROOT is the validated absolute directory for one experiment.
"""
import bpy, json, hashlib, math, datetime, time
from pathlib import Path
from mathutils import Vector
R=Path(EXP_ROOT)
P=R/'scene-proposal-v1-support-corrected.json'
OBS=R/'semantic-observations.json'
IMG=R/'qwen_source.png'
DA3=R/'da3_run_01/surface.glb'
OUT=R/'blender_run'
assert R.is_dir() and all(p.exists() for p in (P,OBS,IMG,DA3))
assert not OUT.exists(), 'Output already exists: never replace frozen revisions'
cfg=json.loads(P.read_text(encoding='utf-8'));obs=json.loads(OBS.read_text(encoding='utf-8'))
seq=int(cfg['experimentNo']);assert 11<=seq<1000 and obs['experimentNo']==seq
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert cfg['sourceImageSha256']==sha(IMG)==obs['sourceSha256']
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def dump(n,data):
 p=OUT/n;assert not p.exists();p.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
def stage(data):
 with (R/'stage-events.jsonl').open('a',encoding='utf-8') as f:f.write(json.dumps(data,ensure_ascii=False)+'\n')
def material(n,col):
 rgb={'wall':(202,211,214),'floor':(225,227,225),'wood':(176,147,112),'leg':(69,75,81),
 'sofa':(127,142,154),'chair':(89,115,127),'red':(204,44,43),
 'blue':(56,110,178),'black':(35,40,44),'white':(225,222,205),'glass':(179,210,215)}
 m=bpy.data.materials.new('layered_'+n)
 m.diffuse_color=tuple(x/255 for x in rgb[n])+(1.0,)
 return m
def block(name,loc,size,m,coll,parent=None,source='A_METRIC_HYPOTHESIS'):
 mesh=bpy.data.meshes.new(name+'_mesh')
 x,y,z=(float(v)/2 for v in size)
 verts=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
 faces=[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);coll.objects.link(ob)
 ob.location=loc;ob.parent=parent;ob.data.materials.append(m)
 ob['experimentNo']=seq;ob['sourceKind']=source
 return ob
def make_chair(name,xy,yaw,coll,mats,source='O_PLUS_A',width=.48,depth=.52):
 root=bpy.data.objects.new(name,None);coll.objects.link(root)
 root.location=(float(xy[0]),float(xy[1]),0);root.rotation_euler.z=math.radians(yaw)
 root['sourceKind']=source;root['assumedHeadingDeg']=yaw
 block(name+'_seat',(0,0,.47),(width,depth,.09),mats['chair'],coll,root,source)
 block(name+'_back',(0,-depth/2-.03,.79),(width,.08,.54),mats['chair'],coll,root,source)
 for x in (-width/2+.075,width/2-.075):
  for y in (-depth/2+.075,depth/2-.075):
   block(name+'_leg_'+str(round(x,2))+'_'+str(round(y,2)),
    (x,y,.22),(.045,.045,.43),mats['leg'],coll,root,source)
 return root
def camera(name,loc,target,coll,top=False,detail=False):
 c=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,c);coll.objects.link(o)
 o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if top or detail:c.type='ORTHO';c.ortho_scale=7.3 if top else 2.6
 else:c.lens=30
 return o
def matrix(ob):
 bpy.context.view_layer.update()
 return [[round(float(v),7) for v in row] for row in ob.matrix_world]
def run():
 start=now();t=time.perf_counter()
 assert set(bpy.data.objects.keys()) <= {'Cube','Camera','Light'},'Blender pool must be fresh'
 for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
 OUT.mkdir()
 sc=bpy.context.scene;sc['experimentNo']=seq
 sc['metricRecoveredFromImageOrDa3']=False
 sc['sourceImageSha256']=sha(IMG);sc['sourceDepthGlbSha256']=sha(DA3)
 sc['sourceProposalSha256']=sha(P)
 sc['evidenceStatus']='STUDY_ONLY_NOT_USER_APPROVED'
 gray=bpy.data.collections.new(str(seq)+'_EDITABLE_AGENT_METRIC_HYPOTHESES');sc.collection.children.link(gray)
 depths=bpy.data.collections.new(str(seq)+'_ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED');sc.collection.children.link(depths)
 cams=bpy.data.collections.new(str(seq)+'_CAMERAS');sc.collection.children.link(cams)
 mats={n:material(n,n) for n in ['wall','floor','wood','leg','sofa','chair','red','blue','black','white','glass']}
 w,h,z=[float(x) for x in cfg['roomDimensionsAssumed']]
 block('floor',(0,0,-.04),(w,h,.08),mats['floor'],gray)
 block('north_wall',(0,h/2-.045,z/2),(w,.09,z),mats['wall'],gray)
 block('west_wall',(-w/2+.045,0,z/2),(.09,h,z),mats['wall'],gray)
 door=cfg['door'];cy=float(door['centerYAssumed']);dw=float(door['clearWidthAssumed']);dh=2.06
 for name,y1,y2 in [('east_wall_south',-h/2,cy-dw/2),('east_wall_north',cy+dw/2,h/2)]:
  block(name,(w/2-.045,(y1+y2)/2,z/2),(.09,y2-y1,z),mats['wall'],gray)
 block('east_door_lintel',(w/2-.045,cy,(z+dh)/2),(.09,dw,z-dh),mats['wall'],gray)
 if door['stateObserved']=='closed':
  block('closed_door',(w/2-.08,cy,dh/2),(.055,dw-.02,dh),mats['wood'],gray)
 tab=cfg['table'];tw,td,th=[float(x) for x in tab['sizeAssumed']]
 tx,ty=[float(x) for x in tab['centerAssumed']]
 block(tab['id']+'_top',(tx,ty,th-.023),(tw,td,.046),mats['wood'],gray,
       source='O_TABLE_ID_PLUS_A_DIMENSIONS')
 for dx in (-tw/2+.13,tw/2-.13):
  for dy in (-td/2+.11,td/2-.11):
   block(tab['id']+'_leg_'+str(round(dx,2))+'_'+str(round(dy,2)),
    (tx+dx,ty+dy,(th-.046)/2),(.065,.065,th-.046),mats['leg'],gray)
 # All furniture positions from frozen semantic scene proposal, never copy previous scene.
 for data in cfg['furniture']:
  kind=data['type'];x,y=[float(v) for v in data['centerAssumed']]
  sx,sy,sz=[float(v) for v in data['sizeAssumed']]
  if kind=='sofa':
   root=bpy.data.objects.new(data['id'],None);gray.objects.link(root);root.location=(x,y,0)
   root['sourceKind']=data['sourceKind']
   block(data['id']+'_seat',(0,0,.36),(sx,sy,.34),mats['sofa'],gray,root)
   block(data['id']+'_back',(0,sy/2-.13,.67),(sx,.26,.44),mats['sofa'],gray,root)
   for sign in (-1,1):
    block(data['id']+'_arm_'+str(sign),(sign*(sx/2-.1),0,.48),(.2,sy,.41),mats['sofa'],gray,root)
  elif kind=='chair':
   make_chair(data['id'],(x,y),float(data.get('headingDegAssumed',0)),gray,mats,data['sourceKind'],
              width=max(.45,sx*.68),depth=max(.5,sy*.68))
  else:raise ValueError(kind)
 for data in cfg['chairs']:
  make_chair(data['id'],data['centerAssumed'],float(data['headingDegAssumed']),gray,mats,data['sourceKind'])
 props={}
 for data in cfg['props']:
  name=data['id'];loc=data['initialPoseAssumed'];sx,sy,sz=[float(x) for x in data['sizeAssumed']]
  if data['shape']=='box':
   ob=block(name,loc,(sx,sy,sz),mats[data['color']],gray,source=data['sourceKind'])
  elif data['shape']=='cylinder':
   bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=sx/2,depth=sz,location=loc)
   ob=bpy.context.object;ob.name=name
   for c in list(ob.users_collection):c.objects.unlink(ob)
   gray.objects.link(ob);ob.data.materials.append(mats[data['color']])
   if data.get('orientation')=='horizontalY' or name=='fork':ob.rotation_euler.x=math.pi/2
  else:raise ValueError(data['shape'])
  ob['semanticId']=name;ob['sourceKind']=data['sourceKind']
  ob['observedRelation']=data['observedRelation'];ob['poseMetricAssumed']=True
  ob['isEditableIndependentObject']=True;ob['narrativeCritical']=bool(data['narrativeCritical'])
  props[name]=ob
 # Actual DA3 GLB is not registered into room meter coordinates.
 bpy.ops.import_scene.gltf(filepath=str(DA3))
 imported=[o for o in bpy.context.selected_objects if o.type=='MESH']
 assert imported
 for o in imported:
  for c in list(o.users_collection):c.objects.unlink(o)
  depths.objects.link(o);o.location.x+=9
  o['sourceKind']='ACTUAL_DA3_SINGLE_IMAGE_UNREGISTERED'
  o['sourceGlbSha256']=sha(DA3)
 sc.render.engine='BLENDER_WORKBENCH'
 sc.render.resolution_x=960;sc.render.resolution_y=540
 sc.render.resolution_percentage=100
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
 sc.display.shading.light='STUDIO';sc.display.shading.color_type='MATERIAL'
 sc.display.shading.show_shadows=True;sc.display.shading.show_cavity=True
 sc.view_settings.view_transform='Standard'
 target=(tx,ty,th+.12)
 viewcams={'main':camera('main',(-2.20,-4.35,2.55),target,cams),
           'top':camera('top',(0,0,8.3),(0,0,0),cams,top=True),
           'reverse':camera('reverse',(2.25,1.92,1.85),target,cams),
           'detail':camera('detail',(-.75,-1.65,2.0),(tx,ty,th+.07),cams,detail=True)}
 def render(prefix):
  for o in imported:o.hide_render=True
  for n,c in viewcams.items():
   sc.camera=c;path=OUT/(prefix+'_'+n+'.png')
   assert not path.exists()
   sc.render.filepath=str(path);bpy.ops.render.render(write_still=True)
  for o in imported:o.hide_render=False
  sc.camera=viewcams['main']
 scene_objects=list(gray.objects)
 before={o.name:matrix(o) for o in scene_objects}
 render('initial')
 first=OUT/(str(seq)+'_initial.blend');assert not first.exists()
 bpy.ops.wm.save_as_mainfile(filepath=str(first),compress=True)
 mid=now();t1=time.perf_counter()
 evt={'experimentNo':seq,'stageId':'S4_blender_initial','status':'SUCCESS',
      'startedAtUtc':start,'endedAtUtc':mid,'wallDurationMs':round((t1-t)*1000),
      'blendSha256':sha(first),'sourceImageSha256':sha(IMG),'sourceGlbSha256':sha(DA3),
      'sourceProposalSha256':sha(P),'da3MetricRegistration':False,
      'views':{n:sha(OUT/('initial_'+n+'.png')) for n in viewcams}}
 dump('initial-audit.json',{'stage':evt,'propMatrices':{n:before[n] for n in props},
    'roomAssumedMeters':[w,h,z],'objectSourceKinds':{n:o['sourceKind'] for n,o in props.items()},
    'actualImportedDa3Meshes':len(imported),'pixelObservationFailures':obs['promptMismatch'],
    'worldMatrixSignatureForAllNodes':sha(P),'metricRecoveryClaim':False})
 stage(evt);print('WAR96_LAYERED_INITIAL',seq,sha(first),evt['wallDurationMs'],flush=True)
 # Frozen action: only one named prop changes, no other scene object matrix changes.
 start2=now();t2=time.perf_counter()
 action=cfg['action'];moving=props[action['moveId']]
 moving.location=tuple(float(x) for x in action['targetPositionAssumed'])
 moving['revisionAction']=action['story']
 after={o.name:matrix(o) for o in scene_objects}
 assert after[moving.name]!=before[moving.name],'Target did not move'
 changed=[n for n in before if before[n]!=after[n]]
 assert changed==[moving.name],f'Unexpected mesh/root motion: {changed}'
 assert all(after[n]==before[n] for n in action['stationaryIds'])
 render('moved')
 second=OUT/(str(seq)+'_moved.blend')
 assert not second.exists();bpy.ops.wm.save_as_mainfile(filepath=str(second),compress=True)
 evt2={'experimentNo':seq,'stageId':'S5_prop_moved','status':'SUCCESS',
       'startedAtUtc':start2,'endedAtUtc':now(),'wallDurationMs':round((time.perf_counter()-t2)*1000),
       'targetId':moving.name,'changedObjectIds':changed,
       'stationaryIds':action['stationaryIds'],'stationaryWorldMatricesUnchanged':True,
       'blendSha256':sha(second),'views':{n:sha(OUT/('moved_'+n+'.png')) for n in viewcams}}
 dump('prop-motion-audit.json',{'stage':evt2,
    'before':{n:before[n] for n in props},'after':{n:after[n] for n in props},
    'actualSceneObjectsChanged':changed,
    'note':'Only assumed proxy geometry changed; no claim to have recovered invisible object shape.'})
 stage(evt2);print('WAR96_LAYERED_MOVED',seq,sha(second),evt2['wallDurationMs'],flush=True)
if __name__=='__main__':run()
