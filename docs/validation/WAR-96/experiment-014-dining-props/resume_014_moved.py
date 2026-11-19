"""WAR-96/014 moved stage: reopen prior saved .blend in a separate Blender MCP session.
All positions are C/A assumed proxies, not recovered metric truth.
"""
import bpy, json, hashlib, datetime, time
from pathlib import Path
R=Path(EXP_ROOT)
P=R/'scene-proposal-v1-support-corrected.json'
OUT=R/'blender_run'
cfg=json.loads(P.read_text(encoding='utf-8'))
seq=cfg['experimentNo']
assert seq==14
initial=OUT/'14_initial.blend'
assert initial.exists() and (OUT/'initial-audit.json').exists()
assert not (OUT/'14_moved.blend').exists()
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
start=now();t=time.perf_counter()
initial_sha=sha(initial)
bpy.ops.wm.open_mainfile(filepath=str(initial))
sc=bpy.context.scene
assert sc['experimentNo']==14
assert sc['sourceProposalSha256']==sha(P)
gray=bpy.data.collections['14_EDITABLE_AGENT_METRIC_HYPOTHESES']
depths=bpy.data.collections['14_ACTUAL_DA3_VISIBLE_ONLY_UNREGISTERED']
props={p['id']:bpy.data.objects[p['id']] for p in cfg['props']}
viewcams={n:bpy.data.objects[n] for n in ('main','top','reverse','detail')}
scene_objects=list(gray.objects)
def matrix(ob):
 bpy.context.view_layer.update()
 return [[round(float(v),7) for v in row] for row in ob.matrix_world]
before={o.name:matrix(o) for o in scene_objects}
saved=json.loads((OUT/'initial-audit.json').read_text())
assert saved['propMatrices']=={n:before[n] for n in props}
action=cfg['action'];moving=props[action['moveId']]
moving.location=tuple(float(x) for x in action['targetPositionAssumed'])
moving['revisionAction']=action['story']
after={o.name:matrix(o) for o in scene_objects}
changed=[n for n in before if before[n]!=after[n]]
assert changed==[moving.name],f'Unexpected moving objects: {changed}'
assert all(after[n]==before[n] for n in action['stationaryIds'])
for ob in depths.objects:ob.hide_render=True
sc.render.engine='BLENDER_WORKBENCH'
sc.render.resolution_x=960;sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
for n,cam in viewcams.items():
 sc.camera=cam
 path=OUT/('moved_'+n+'.png')
 assert not path.exists()
 sc.render.filepath=str(path)
 bpy.ops.render.render(write_still=True)
for ob in depths.objects:ob.hide_render=False
sc.camera=viewcams['main']
second=OUT/'14_moved.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(second),compress=True)
evt={'experimentNo':seq,'stageId':'S5_prop_moved','status':'SUCCESS',
     'startedAtUtc':start,'endedAtUtc':now(),'wallDurationMs':round((time.perf_counter()-t)*1000),
     'targetId':moving.name,'changedObjectIds':changed,'stationaryIds':action['stationaryIds'],
     'stationaryWorldMatricesUnchanged':True,'reopenedPriorSavedBlend':True,
     'initialBlendSha256':initial_sha,'blendSha256':sha(second),
     'views':{n:sha(OUT/('moved_'+n+'.png')) for n in viewcams}}
audit={'stage':evt,'before':{n:before[n] for n in props},'after':{n:after[n] for n in props},
       'actualSceneObjectsChanged':changed,
       'note':'Separate Blender MCP execution reopened saved 014_initial.blend. Agent metric hypotheses only.'}
ap=OUT/'prop-motion-audit.json';assert not ap.exists()
ap.write_text(json.dumps(audit,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
rp=OUT/'reopen-audit.json';assert not rp.exists()
rp.write_text(json.dumps({'experimentNo':seq,'reopenedBlendSha256':initial_sha,
 'reopenSceneObjectCount':len(scene_objects),'initialPropMatricesMatchSavedAudit':True,
 'metricRecovered':False,'timeUtc':now()},indent=2)+'\n',encoding='utf-8')
with (R/'stage-events.jsonl').open('a',encoding='utf-8') as f:
 f.write(json.dumps(evt,ensure_ascii=False)+'\n')
print('WAR96_014_REOPENED_AND_MOVED',seq,'changed',changed,
      'stationaryIDs',action['stationaryIds'],'sha',sha(second),flush=True)
