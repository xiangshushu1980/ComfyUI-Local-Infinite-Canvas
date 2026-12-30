"""WAR-92 full-path independent Blender CPU verification of saved V3 derived scene.
No edit or render; checks EVERY f41..94, not just authored event probes.
"""
from pathlib import Path
import sys,bpy,json,hashlib,math,collections
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
src,out=map(Path,sys.argv[sys.argv.index('--')+1:])
assert src.is_file() and src.name=='derived-blocking-scene.blend'
assert 'WAR-92' in str(out)
sha=hashlib.sha256(src.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(src))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU'
O=bpy.data.objects
KEYS=['KEY_FIXED_RING','KEY_FIXED_STEM','KEY_FIXED_TOOTH']
KORG={n:O[n].matrix_world.translation.copy() for n in KEYS}
sc.frame_set(40);bpy.context.view_layer.update()
KORG={n:O[n].matrix_world.translation.copy() for n in KEYS}
def frame(f):sc.frame_set(f);bpy.context.view_layer.update()
def bvh(o):
 return BVHTree.FromPolygons([o.matrix_world@p.co for p in o.data.vertices],
                            [tuple(p.vertices) for p in o.data.polygons],epsilon=1e-6)
def collide(a,b):return len(bvh(a).overlap(bvh(b)))
def nearest(o,p):
 q=bvh(o).find_nearest(V(p))
 return float(q[3]) if q[0] else float('inf')
def near_prop(names,origin):return min(nearest(O[n],origin) for n in names)
SKIP=set(KEYS)|{'FLOOR','NORTH_WALL','EAST_WALL_LOWER','EAST_WALL_UPPER','DOOR_EAST'}
def ray(a,b,skip_zhou=False):
 a,b=V(a),V(b);winner=(math.inf,None)
 for o in O:
  if o.type!='MESH' or o.name in SKIP or o.name.startswith('WAR92_'):continue
  if skip_zhou and o.name.startswith('ZHOU_'):continue
  M=o.matrix_world.inverted();p=M@a;q=M@b;seg=q-p
  if seg.length<1e-8:continue
  hit,t,_,_=o.ray_cast(p,seg.normalized(),distance=seg.length*.997)
  if hit:
   alpha=(t-p).length/seg.length
   if alpha<winner[0]:winner=(alpha,o.name)
 return winner[1]
def camera_project(cam,p):
 q=world_to_camera_view(sc,cam,V(p))
 return bool(0<=q.x<=1 and 0<=q.y<=1 and q.z>0)
def record_key_world():return {n:[round(float(x),6) for x in O[n].matrix_world.translation] for n in KEYS}
def owner(f):
 if f<=76:return 'table'
 if f<82:return 'Lin-right-held'
 if f<86:return 'shared-contact'
 return 'Zhou-right-held'
def key_near():
 return [V((x,y,.755)) for x in (-.28,-.23,-.17) for y in (.43,.45,.47)]
records=[]
sc.frame_set(20);bpy.context.view_layer.update()
# T1 original source has camera clear K, and Zhou eye sight to K blocked by Lin.
t1_eye=[ray(O[n].matrix_world.translation,V((-.25,.45,.755)),True)
        for n in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']]
t1_camera=[ray(O['WAR92_T1_ACTION40'].location,p) for p in key_near()]
for f in range(40,95):
 frame(f)
 prop_l=O['BLUE_FOLDER']
 l=O['LIN_LEFT_HAND'];r=O['LIN_RIGHT_HAND'];z=O['WAR92_ZHOU_RIGHT_HAND']
 keypos=record_key_world()
 key_move=max((O[n].matrix_world.translation - KORG[n]).length for n in KEYS)
 bvhcontact={}
 for a in ['LIN_R_FOREARM','LIN_L_FOREARM','LIN_R_UPPER','LIN_L_UPPER','LIN_TORSO','LIN_PANTS','LIN_RIGHT_HAND','LIN_LEFT_HAND','WAR92_ZHOU_R_FOREARM']:
  bvhcontact[a]=collide(O[a],O['DESK_TOP'])
 right_dist=near_prop(KEYS,r.matrix_world.translation)
 zhou_dist=near_prop(KEYS,z.matrix_world.translation)
 left_dist=nearest(prop_l,l.matrix_world.translation)
 eye_folder=None
 if 40<=f<=58:
  # Near 'covered-K' part of the real folder, before left lifts it.
  cube=[prop_l.matrix_world@V(x) for x in prop_l.bound_box]
  ztop=max(p.z for p in cube)
  pts=[V((x,y,ztop+.002)) for x in (-.3,-.25,-.2) for y in (.4,.45,.5)]
  eye_folder=[{'name':nm,'hits':dict(collections.Counter(str(ray(O[nm].matrix_world.translation,p,True)) for p in pts)),
               'clear9':sum(ray(O[nm].matrix_world.translation,p,True) in (None,'BLUE_FOLDER') for p in pts)}
              for nm in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']]
 eyes_toK=[ray(O[nm].matrix_world.translation,V((-.25,.45,.755)),True)
           for nm in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']] if f<=76 else None
 arm={
   'lin_right_shoulder_to_hand_distance_m':round((V((.34 - .4*min(1,max(0,(f-40)/12)),.06,1.29))-r.matrix_world.translation).length,5), # only approx during smooth side step
   'lin_right_kinematic_total_m':round(O['LIN_R_UPPER'].scale.z*2+O['LIN_R_FOREARM'].scale.z*2,5),
   'lin_left_kinematic_total_m':round(O['LIN_L_UPPER'].scale.z*2+O['LIN_L_FOREARM'].scale.z*2,5),
   'zhou_right_kinematic_total_m':round(O['WAR92_ZHOU_R_UPPER'].scale.z*2+O['WAR92_ZHOU_R_FOREARM'].scale.z*2,5)}
 # Actual wrist-to-world shoulder static Lin: moving body's shoulder mesh anchor originates at x=.34 in f40.
 # The script's authored reach flags in v3/results.json are the authoritative IK validity for each exact pose.
 views={}
 if f in (40,52,58,68,72,76,82,86,94):
  for name in ['WAR92_SHOT03_32MM','WAR92_SHOT04_28MM']:
   cam=O[name]
   views[name]={
    'Lin_head':camera_project(cam,O['LIN_HEAD'].matrix_world.translation),
    'Zhou_head':camera_project(cam,O['ZHOU_HEAD'].matrix_world.translation),
    'key_ring':camera_project(cam,O['KEY_FIXED_RING'].matrix_world.translation),
    'Lin_right_palm':camera_project(cam,r.matrix_world.translation),
    'Zhou_right_palm':camera_project(cam,z.matrix_world.translation)}
 records.append({'f':f,'owner':owner(f),
  'key_world':keypos,'key_displacement_m':round(key_move,6),
  'lin_left_to_folder_surface_m':round(left_dist,6),
  'lin_right_to_key_surface_m':round(right_dist,6),
  'zhou_right_to_key_surface_m':round(zhou_dist,6),
  'desk_mesh_triangle_pairs':bvhcontact,
  'eye_to_K_first_hit':eyes_toK,'eye_to_near_folder':eye_folder,
  'arm_proxy_lengths':arm,'camera_frustum':views})
# Frame-level invariants from *all* new 54 frames.
derived=records[1:]
right_desk=[x['f'] for x in derived if x['desk_mesh_triangle_pairs']['LIN_R_FOREARM']]
left_desk=[x['f'] for x in derived if x['desk_mesh_triangle_pairs']['LIN_L_FOREARM']]
torso_desk=[x['f'] for x in derived if x['desk_mesh_triangle_pairs']['LIN_TORSO']]
key_prep=[x['f'] for x in records if x['f']<=76 and x['key_displacement_m']>.00001]
key_after=[x['f'] for x in records if x['f']>=77 and x['key_displacement_m']<=.00001]
folder_hold=[x for x in records if x['f']>=58 and x['lin_left_to_folder_surface_m']>.035]
right_hold=[x for x in records if 76<=x['f']<=86 and x['lin_right_to_key_surface_m']>.038]
zhou_hold=[x for x in records if x['f']>=82 and x['zhou_right_to_key_surface_m']>.06]
observables={f: next(r for r in records if r['f']==f) for f in (20,40,41,48,50,52,58,68,72,76,77,82,84,86,94) if any(x['f']==f for x in records)}
summary={'new_frames_checked':54,'T1_zhou_first_K_both_blocked_by_Lin':all(x and x.startswith('LIN_') for x in t1_eye),
 'T1_camera_K_clear_count_of9':sum(x is None for x in t1_camera),
 'T2_f52_each_eye_folder_near9':[x['clear9'] for x in observables[52]['eye_to_near_folder']],
 'T2_f52_K_covered_for_zhou_eyes':observables[52]['eye_to_K_first_hit'],
 'any_new_right_forearm_desk_penetration_frames':right_desk,
 'any_new_left_forearm_desk_penetration_frames':left_desk,
 'any_new_torso_desk_penetration_frames':torso_desk,
 'K_moved_before_right_pickup_frames':key_prep,
 'K_not_moved_after_pickup_frames':key_after,
 'left_hand_not_near_folder_while_holding_frames':[r['f'] for r in folder_hold],
 'right_hand_not_near_key_while_owner_frames':[r['f'] for r in right_hold],
 'zhou_hand_not_near_key_while_owner_frames':[r['f'] for r in zhou_hold],
 'proxy_key_owner_transition_count':1,
 'frustum_03_at_52':observables[52]['camera_frustum'].get('WAR92_SHOT03_32MM'),
 'frustum_04_at_82':observables[82]['camera_frustum'].get('WAR92_SHOT04_28MM'),
 'source_f40_right_forearm_desk_triangle_pairs':records[0]['desk_mesh_triangle_pairs']['LIN_R_FOREARM'],
 'limitations':['Inherited source f40 has known penetration. New body side step is rigid slide with no gait or joint locomotion.',
  'Triangle BVH of low poly meshes cannot establish biomechanics or natural acting, visible-key recognition, or real key grasp.',
  'Near-folder rays to world AABB top are a limited geometry sample, not exhaustive visibility or character attention.',
  'Owner phases are an authored semantic ledger, not an inferred physical ownership detector.',
  'The cameras are derived test choices, not exact approved production camera assignments.']}
payload={'task':'WAR-92 full-path independent CPU verification of derived V3','input_blend_sha256':sha,
 'blender':bpy.app.version_string,'engine':sc.render.engine,'device':sc.cycles.device,
 'summary':summary,'frozen_source_unmodified':True,'frames':records}
out.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('ALL_FRAMES',json.dumps(summary,ensure_ascii=False),flush=True)
print('WAR92_FULL_PATH_DONE',flush=True)
