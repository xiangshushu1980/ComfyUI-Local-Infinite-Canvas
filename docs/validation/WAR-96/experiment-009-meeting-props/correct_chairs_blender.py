"""WAR-96 009: correct image-to-layout chair mapping from 4 compass sides to 2+2 rows.
Preserve old render and .blend snapshots as failed semantic-layout candidate.
"""
import bpy,json,datetime,time,hashlib,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
O=ROOT/'blender_run'
assert (O/'009_initial.blend').exists()
assert not (O/'009_chairs_corrected.blend').exists()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sig(o):
 bpy.context.view_layer.update()
 return [[round(float(v),7) for v in row] for row in o.matrix_world]
def savejson(name,obj):
 p=O/name;assert not p.exists()
 p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def run():
 start=utc();t=time.perf_counter()
 assert set(bpy.data.objects.keys()) <= {'Cube','Camera','Light'}
 bpy.ops.wm.open_mainfile(filepath=str(O/'009_initial.blend'))
 scene=bpy.context.scene
 assert scene['task']=='WAR-96-009'
 root_chairs={n:bpy.data.objects[n] for n in ['chair_w','chair_e','chair_n','chair_s']}
 mug=bpy.data.objects['red_mug'];pen=bpy.data.objects['pen']
 assert all(c.type=='EMPTY' for c in root_chairs.values())
 pen_before=sig(pen);mug_before=sig(mug)
 scene['sceneRevision']='009-corrected-2rows-of-2'
 chair_map=[
  ('chair_w','chair_nw',-.57,1.16,180),
  ('chair_e','chair_ne',.57,1.16,180),
  ('chair_n','chair_sw',-.57,-1.18,0),
  ('chair_s','chair_se',.57,-1.18,0)]
 change=[]
 for old,new,x,y,yaw in chair_map:
  ob=root_chairs[old]
  for c in list(ob.children):
   if c.name.startswith(old+'_'):c.name=new+c.name[len(old):]
  ob.name=new;ob.location=(x,y,0);ob.rotation_euler.z=math.radians(yaw)
  ob['headingDegrees']=yaw;ob['layoutRevision']='009-corrected-2rows-of-2'
  change.append({'oldId':old,'newId':new,'xy':[x,y],'headingDeg':yaw,
   'basis':'Qwen visible 2 far + 2 near chairs; world XY metric hypothetical'})
 bpy.context.view_layer.update()
 assert sig(pen)==pen_before and sig(mug)==mug_before,'Chair correction must not move props'
 cams={'main':bpy.data.objects['009_main_SW'],
  'top':bpy.data.objects['009_top'],
  'reverse':bpy.data.objects['009_reverse_NE']}
 deep=bpy.data.collections['009_DA3_ACTUAL_VISIBLE_SURFACE_UNREGISTERED']
 def render(prefix):
  for ob in deep.objects:ob.hide_render=True
  for label,cam in cams.items():
   scene.camera=cam
   p=O/(prefix+'_'+label+'.png');assert not p.exists()
   scene.render.filepath=str(p);bpy.ops.render.render(write_still=True)
  for ob in deep.objects:ob.hide_render=False
  scene.camera=cams['main']
 render('corrected')
 p=O/'009_chairs_corrected.blend';bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)
 mid=utc();msec=round((time.perf_counter()-t)*1000)
 correction={'experimentNo':9,'stageId':'03b_correct_chair_layout',
  'startedAtUtc':start,'endedAtUtc':mid,'wallDurationMs':msec,'status':'SUCCESS',
  'revisionId':'009-corrected-2rows-of-2','previousCandidateFailure':'v1 reused compass four-side layout; Qwen image visibly two chairs far/two near',
  'sourceEvidence':'qwen_source.png','chairChange':change,'penUnchanged':True,'mugUnchanged':True,
  'newBlendSha256':sha(p),'renderSha256':{v:sha(O/('corrected_'+v+'.png')) for v in cams}}
 savejson('chair-correction-audit.json',correction)
 with (ROOT/'stage-events.jsonl').open('a') as f:f.write(json.dumps(correction,ensure_ascii=False)+'\n')
 print('009_CHAIRS_CORRECTED',msec,sha(p),flush=True)
 # Test prop movement from corrected baseline, never overwrite older v1.
 start2=utc();t2=time.perf_counter()
 before={'red_mug':sig(mug),'pen':sig(pen),'mugXY':[float(mug.location.x),float(mug.location.y)]}
 mug.location.x=.50;mug.location.y=.24;mug['state']='moved_after_chair_semantic_correction'
 bpy.context.view_layer.update()
 after={'red_mug':sig(mug),'pen':sig(pen),'mugXY':[float(mug.location.x),float(mug.location.y)]}
 assert before['red_mug']!=after['red_mug'] and before['pen']==after['pen']
 render('corrected_moved')
 final=O/'009_chairs_corrected_mug_moved.blend'
 bpy.ops.wm.save_as_mainfile(filepath=str(final),compress=True)
 final_evt={'experimentNo':9,'stageId':'04b_corrected_prop_move','startedAtUtc':start2,'endedAtUtc':utc(),
 'wallDurationMs':round((time.perf_counter()-t2)*1000),'status':'SUCCESS',
 'revisionId':'009-corrected-mug-moved','previousRevisionId':'009-corrected-2rows-of-2',
 'mugDeltaXY':[round(after['mugXY'][i]-before['mugXY'][i],4) for i in range(2)],
 'penSameWorldMatrix':True,'roomAndChairStateUnchangedFromCorrected':True,
 'newBlendSha256':sha(final),'renderSha256':{v:sha(O/('corrected_moved_'+v+'.png')) for v in cams}}
 savejson('corrected-prop-motion-audit.json',{'event':final_evt,'before':before,'after':after})
 with (ROOT/'stage-events.jsonl').open('a') as f:f.write(json.dumps(final_evt,ensure_ascii=False)+'\n')
 print('009_CORRECTED_MUG_MOVED',final_evt['wallDurationMs'],sha(final),flush=True)
if __name__=='__main__':run()
