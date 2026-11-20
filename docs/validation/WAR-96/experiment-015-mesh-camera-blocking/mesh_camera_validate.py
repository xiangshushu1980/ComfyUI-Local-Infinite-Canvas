"""WAR-96 015 isolated Blender MCP experiment.
Real Blender mesh-vs-mesh intersections, procedural humanoid envelope and camera ray tests.
All dimensions are Agent assumptions; this is NOT actual character rig or calibrated 3D.
Injected globals: EXP_ROOT and SOURCE_BLEND, Windows paths on the Blender host.
"""
import bpy, bmesh, json, math, time, datetime, hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view

D=Path(EXP_ROOT)
PLAN=json.loads((D/'blocking-camera-plan.json').read_text(encoding='utf-8'))
SOURCE=Path(SOURCE_BLEND)
OUT=D/'blender_run'
assert PLAN['experimentNo']==15 and SOURCE.exists()
sha=lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
utc=lambda: datetime.datetime.now(datetime.timezone.utc).isoformat()
assert sha(SOURCE)==PLAN['sourceBlenderSha256']
assert not (OUT/'15_blocking_camera.blend').exists()
started=utc();t0=time.perf_counter()
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
sc=bpy.context.scene
assert sc.get('experimentNo')==14, 'source .blend not experiment 014'
sc['blockingReviewExperimentNo']=15
sc['blockingEvidence']='PROCEDURAL_HUMANOID_MESH_NOT_TRUE_CHARACTER_RIG'
sc['sourceSceneSha256']=sha(SOURCE)
coll=bpy.data.collections.new('WAR96_015_ACTOR_MESH_AND_CAMERAS')
sc.collection.children.link(coll)
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()

def ellipsoid_mesh(name,parts):
    bm=bmesh.new()
    for _label,center,rad in parts:
        created=bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=1)
        for v in created['verts']:
            v.co.x=center[0]+v.co.x*rad[0]
            v.co.y=center[1]+v.co.y*rad[1]
            v.co.z=center[2]+v.co.z*rad[2]
    mesh=bpy.data.meshes.new(name+'_mesh')
    bm.to_mesh(mesh);bm.free();mesh.update()
    return mesh

# A deliberately conservative but non-rigged walking envelope, not a character asset.
parts=[
 ('head',(0,0,1.60),(.12,.12,.16)),
 ('torso',(0,0,1.28),(.25,.17,.32)),
 ('pelvis',(0,0,.92),(.23,.18,.17)),
 ('left_arm',(-.31,0,1.18),(.095,.12,.32)),
 ('right_arm',(.31,0,1.18),(.095,.12,.32)),
 ('left_leg',(-.115,0,.48),(.105,.13,.43)),
 ('right_leg',(.115,0,.48),(.105,.13,.43)),
 ('left_foot',(-.115,-.09,.10),(.105,.19,.095)),
 ('right_foot',(.115,-.09,.10),(.105,.19,.095)),
]
mesh=ellipsoid_mesh('015_StandingBody',parts)
actor=bpy.data.objects.new('015_StandingBody',mesh);coll.objects.link(actor)
actor['sourceKind']='A_ASSUMED_PERSON_BODY_SHAPE_AND_HEIGHT'
actor['actualHumanoidRig']=False
actor['blockingReviewExperimentNo']=15
mat=bpy.data.materials.new('015_actor_blue');mat.diffuse_color=(.22,.46,.82,1)
actor.data.materials.append(mat)
# Camera clearance mesh is also actual triangles, not only 2D path radius.
camera_mesh=ellipsoid_mesh('015_CameraClearance',[('sphere',(0,0,0),(.13,.13,.13))])
camera_proxy=bpy.data.objects.new('015_CameraClearance',camera_mesh);coll.objects.link(camera_proxy)
camera_proxy.hide_render=True

def world_bvh(ob):
    evaluated=ob.evaluated_get(deps)
    evmesh=evaluated.to_mesh()
    try:
        vertices=[evaluated.matrix_world @ v.co for v in evmesh.vertices]
        faces=[tuple(poly.vertices) for poly in evmesh.polygons]
        if not vertices or not faces:return None
        bvh=BVHTree.FromPolygons(vertices,faces,all_triangles=False,epsilon=0.00001)
        mins=tuple(min(v[i] for v in vertices) for i in range(3))
        maxs=tuple(max(v[i] for v in vertices) for i in range(3))
        return (bvh,mins,maxs)
    finally:evaluated.to_mesh_clear()

# Exclude imported unregistered DA3 GLB far from the graybox.
obstacles={}
for ob in bpy.data.objects:
    if ob.type!='MESH' or ob is actor or ob is camera_proxy or ob.name=='floor':continue
    if any('DA3_VISIBLE_ONLY_UNREGISTERED' in c.name for c in ob.users_collection):continue
    if ob.matrix_world.translation.x>6:continue
    v=world_bvh(ob)
    if v:obstacles[ob.name]=v
assert len(obstacles)>=15, len(obstacles)

def mesh_hits(obj,ignored=()):
    this=world_bvh(obj)
    if this is None:return []
    bvh,lo,hi=this;hits=[]
    for name,(other,a,b) in obstacles.items():
        if name in ignored:continue
        if any(hi[i]<a[i] or b[i]<lo[i] for i in range(3)):continue
        overlap=bvh.overlap(other)
        if overlap:hits.append({'objectId':name,'intersections':len(overlap)})
    return hits

def sample_polyline(points,step):
    for segment,(start,end) in enumerate(zip(points,points[1:])):
        distance=math.dist(start,end);count=max(1,math.ceil(distance/step))
        for k in range(count+1):
            f=k/count
            yield {'segment':segment,'fraction':round(f,6),
              'position':[round(start[i]*(1-f)+end[i]*f,5) for i in range(len(start))]}

route=PLAN['routeXYAssumed'];sample_step=float(PLAN['routeSampleStepAssumedM'])
person_checks=[]
for s in sample_polyline(route,sample_step):
    actor.location=(s['position'][0],s['position'][1],0)
    bpy.context.view_layer.update()
    hits=mesh_hits(actor)
    if hits:person_checks.append({'sample':s,'hits':hits})
actor.location=(*route[-1],0)
bpy.context.view_layer.update()
final_person_hits=mesh_hits(actor)
# camera-dolly track is distinct from the moving actor, tested as a separate shot.
cam_route=[[2.38,1.15,1.65],[2.10,1.15,1.65],[2.10,-1.35,1.65],[1.70,-1.45,1.65]]
camera_checks=[]
for s in sample_polyline(cam_route,sample_step):
    camera_proxy.location=s['position']
    bpy.context.view_layer.update()
    hits=mesh_hits(camera_proxy)
    if hits:camera_checks.append({'sample':s,'hits':hits})

# A mesh-ray occlusion check for actual composed table props, rather than 2D AABB.
napkin=bpy.data.objects.get(PLAN['targetObjectId'])
assert napkin and napkin.type=='MESH'
napkin_center=napkin.matrix_world.translation.copy()
scale_bounds=[napkin.matrix_world@Vector(corner) for corner in napkin.bound_box]
x_min=min(v.x for v in scale_bounds);x_max=max(v.x for v in scale_bounds)
y_min=min(v.y for v in scale_bounds);y_max=max(v.y for v in scale_bounds)
z_top=max(v.z for v in scale_bounds)+0.004
target_points=[Vector((x_min+(x_max-x_min)*u,y_min+(y_max-y_min)*v,z_top))
               for u in (.20,.50,.80) for v in (.20,.50,.80)]
camera_candidates=PLAN['cameraCandidatePositionsAssumed']
results=[];created=[]
sc.render.resolution_x=960;sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.engine='BLENDER_WORKBENCH'
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.display.shading.color_type='MATERIAL'
for i,position in enumerate(camera_candidates):
    cdata=bpy.data.cameras.new('015_shot_%02d'%(i+1))
    cam=bpy.data.objects.new(cdata.name,cdata);coll.objects.link(cam)
    cam.location=tuple(position);cam.rotation_euler=(napkin_center-Vector(position)).to_track_quat('-Z','Y').to_euler()
    cdata.lens=35;sc.camera=cam
    camera_proxy.location=position
    bpy.context.view_layer.update()
    camera_hits=mesh_hits(camera_proxy)
    visible=0;ray_blockers={};frame_samples=0
    for target in target_points:
        projection=world_to_camera_view(sc,cam,target)
        in_frame=projection.z>0 and 0<=projection.x<=1 and 0<=projection.y<=1
        if not in_frame:continue
        frame_samples+=1
        line=target-Vector(position);maxdistance=line.length;direction=line.normalized()
        nearest=None
        for name,(bvh,_,_) in obstacles.items():
            if name==napkin.name:continue
            _hit,_normal,_index,distance=bvh.ray_cast(Vector(position),direction,maxdistance-0.009)
            if _hit is not None and (nearest is None or distance<nearest[1]):nearest=(name,distance)
        if nearest is None:visible+=1
        else:ray_blockers[nearest[0]]=ray_blockers.get(nearest[0],0)+1
    results.append({'shot':i+1,'positionAssumed':position,
      'inFrameNapkinSamples':frame_samples,'visibleNapkinSamples':visible,
      'rayBlockerCounts':ray_blockers,'cameraMeshCollisions':camera_hits,
      'lensMm':35,'actualRaysCast':frame_samples})
    created.append(cam)
# Store scenes and two actual rendered observations. Scene geometry retained.
camera_proxy.hide_viewport=True
for index in (0,len(created)-1):
    sc.camera=created[index]
    path=OUT/('15_camera_%02d.png'%(index+1));assert not path.exists()
    sc.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
sc.camera=created[-1]
bpy.context.view_layer.update()
outblend=OUT/'15_blocking_camera.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(outblend),compress=True)
finished=utc()
person_samples=sum(1 for _ in sample_polyline(route,sample_step))
camera_samples=sum(1 for _ in sample_polyline(cam_route,sample_step))
data={
 'experimentNo':15,'sourceExperimentNo':14,'startedAtUtc':started,'endedAtUtc':finished,
 'wallDurationMs':round((time.perf_counter()-t0)*1000),
 'sourceBlendSha256':sha(SOURCE),'newBlendSha256':sha(outblend),
 'personMeshType':'PROCEDURAL_DISCONNECTED_ELLIPSOID_PARTS','actualCharacterMeshOrRig':False,
 'absoluteMetricValidated':False,'obstacleMeshCount':len(obstacles),
 'personTrajectory':route,'personSampleCount':person_samples,
 'personIntersectingSampleCount':len(person_checks),'personHitDetails':person_checks[:35],
 'personHitDetailsTruncated':len(person_checks)>35,'finalPersonHits':final_person_hits,
 'cameraDollyTrajectory':cam_route,'cameraSampleCount':camera_samples,
 'cameraIntersectingSampleCount':len(camera_checks),'cameraHitDetails':camera_checks[:35],
 'cameraHitDetailsTruncated':len(camera_checks)>35,
 'cameraShotAudits':results,
 'geometricLimitations':['Anatomical proxy geometry, NOT real actor imported rig or animated gait',
  'All world dimensions are assumed, not DA3-to-meters registered',
  'Discrete <=0.05m samples rather than continuous collision solver',
  'BVH surface intersections; full-containment and dynamic contact not verified',
  'Obstacle-only camera clearances; camera and actor not simulated together',
  'Single center-focused 35mm camera, no professional director approval',
  'South side is open in graybox for camera access, not proven as real architectural wall'],
 'imageSourceMismatchStillOpen':['014 fourth chair is C+A not observed in Qwen pixels'],
 'canvasPublication':'DEFERRED_WAR98_NO_CANVAS_MUTATION'
}
data['status']='MESH_CLEARANCE_SAMPLE_PASS' if not person_checks and not camera_checks else 'MESH_CLEARANCE_SAMPLE_FAIL'
(OUT/'mesh-camera-audit.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
with (D/'stage-events.jsonl').open('a',encoding='utf-8') as f:
 f.write(json.dumps({'experimentNo':15,'stageId':'S6_mesh_camera','status':data['status'],
 'startedAtUtc':started,'endedAtUtc':finished,'wallDurationMs':data['wallDurationMs'],
 'outputSha256':sha(OUT/'mesh-camera-audit.json'),'blendSha256':sha(outblend)},ensure_ascii=False)+'\n')
print('WAR96_015_MESH_CAMERA',data['status'],'PERSON',len(person_checks),'/',person_samples,
 'CAMERA',len(camera_checks),'/',camera_samples,'SHOTS',[(x['shot'],x['visibleNapkinSamples']) for x in results],flush=True)
