"""WAR-96 015 positive controls to ensure mesh BVH collision/occlusion is not inert.
Runs in isolated Blender MCP on saved 015 .blend. Never alters the saved blend.
Global POS_ROOT from host runner.
"""
import bpy,json,datetime,hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=Path(POS_ROOT);O=D/'blender_run';blend=O/'15_blocking_camera.blend'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert blend.exists()
bpy.ops.wm.open_mainfile(filepath=str(blend))
sc=bpy.context.scene
assert sc.get('blockingReviewExperimentNo')==15
deps=bpy.context.evaluated_depsgraph_get()
def get_bvh(obj):
    ob=obj.evaluated_get(deps);m=ob.to_mesh()
    try:
        v=[ob.matrix_world@x.co for x in m.vertices]
        f=[tuple(poly.vertices) for poly in m.polygons]
        if not v or not f:return None
        return BVHTree.FromPolygons(v,f,all_triangles=False,epsilon=.00001)
    finally:ob.to_mesh_clear()
actor=bpy.data.objects['015_StandingBody']
obs={}
for o in bpy.data.objects:
    if o.type!='MESH' or o==actor or o.name in ('floor','015_CameraClearance'):continue
    if any('DA3_VISIBLE_ONLY_UNREGISTERED' in c.name for c in o.users_collection):continue
    if o.matrix_world.translation.x>6:continue
    b=get_bvh(o)
    if b:obs[o.name]=b
tests=[
 ('forced_table_overlap',(0,0,0),'dining_table_top',True),
 ('forced_chair_overlap',(1.25,-.43,0),'chair_right_near',True),
 ('forced_wall_overlap',(2.6,0,0),'east_wall_south',True),
 ('clear_door_center',(2.10,1.15,0),None,False)
]
items=[]
for name,loc,expected,should_hit in tests:
 actor.location=loc
 bpy.context.view_layer.update()
 body=get_bvh(actor)
 hit=[n for n,b in obs.items() if body.overlap(b)]
 okay=(expected is None and not hit) if not should_hit else any(n.startswith(expected) for n in hit)
 items.append({'name':name,'pose':loc,'expectedObstacle':expected,'detectedObstacles':hit,'pass':okay})
origin=Vector((0,3.0,1.6))
target=bpy.data.objects['napkin'].matrix_world.translation.copy()
line=target-origin
blocking=[]
for name,b in obs.items():
 if name=='napkin':continue
 point,normal,index,distance=b.ray_cast(origin,line.normalized(),line.length-.01)
 if point is not None:blocking.append({'object':name,'distance':round(distance,4)})
ray_ok=any(x['object'].startswith('north_wall') for x in blocking)
status='POSITIVE_CONTROLS_PASS' if all(x['pass'] for x in items) and ray_ok else 'POSITIVE_CONTROLS_FAIL'
out={'experimentNo':15,'timestampUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'status':status,'sourceBlendSha256':sha(blend),
 'meshOverlapPositiveAndNegativeControls':items,
 'blockedLineOfSightControl':{'cameraAssumed':[0,3.0,1.6],'targetObject':'napkin',
 'expectedBlocker':'north_wall','detectedBlockers':blocking,'pass':ray_ok},
 'limitations':['This verifies BVH triangle intersections on deliberately overlapping proxies only',
 'These tests do not replace continuous dynamics or real performer rig validation']}
targetfile=O/'positive-control-audit.json'
assert not targetfile.exists()
targetfile.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
with (D/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':15,'stageId':'S6_positive_controls','timestampUtc':out['timestampUtc'],
 'status':status,'outputSha256':sha(targetfile)})+'\n')
print('WAR96_015_POSITIVE',status,[(x['name'],x['pass']) for x in items],ray_ok,flush=True)
