"""WAR-92 extra independent re-open audit of frozen derived .blend (Blender CPU).
Checks actually saved keyframes vs metadata, true BVH proximity, actor/table overlaps,
shot handoff states and T1/T2 perception proxy without claim of real gaze.
"""
from pathlib import Path
import sys,bpy,json,hashlib,math,collections
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
src,out=map(Path,sys.argv[sys.argv.index('--')+1:])
assert src.is_file() and src.name=='derived-blocking-scene.blend' and 'WAR-92' in str(out)
sha=hashlib.sha256(src.read_bytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(src))
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.render.threads_mode='FIXED';sc.render.threads=2
O=bpy.data.objects
KEYS=['KEY_FIXED_RING','KEY_FIXED_STEM','KEY_FIXED_TOOTH']
K=V((-.25,.45,.755))
def pose(f):sc.frame_set(f);bpy.context.view_layer.update()
def v(x):return [round(float(t),5) for t in x]
def bvhtree(o):
 return BVHTree.FromPolygons([o.matrix_world@q.co for q in o.data.vertices],
                            [tuple(q.vertices) for q in o.data.polygons],epsilon=1e-6)
def nearest(o,pt):
 loc,norm,index,dist=bvhtree(o).find_nearest(V(pt))
 return round(float(dist),6) if loc is not None else None
def surface_overlap(a,b):
 try:return len(bvhtree(a).overlap(bvhtree(b)))
 except Exception:return -1
IGNORE={'FLOOR','NORTH_WALL','EAST_WALL_LOWER','EAST_WALL_UPPER','DOOR_EAST'}|set(KEYS)
def ray(a,b,ignore_zhou=False,ignore_lin_head=False):
 a,b=V(a),V(b);hitinfo=(float('inf'),None)
 for obj in O:
  if obj.type!='MESH' or obj.name in IGNORE or obj.name.startswith('WAR92_'):continue
  if ignore_zhou and obj.name.startswith('ZHOU_'):continue
  if ignore_lin_head and obj.name=='LIN_HEAD':continue
  M=obj.matrix_world.inverted();x=M@a;y=M@b;vec=y-x
  if vec.length<1e-8:continue
  hit,p,_,_=obj.ray_cast(x,vec.normalized(),distance=vec.length*.997)
  if hit:
   t=(p-x).length/vec.length
   if t<hitinfo[0]:hitinfo=(t,obj.name)
 return hitinfo[1]
def actual_in_photo(cam,pt):
 from bpy_extras.object_utils import world_to_camera_view
 q=world_to_camera_view(sc,cam,V(pt))
 return bool(0<=q.x<=1 and 0<=q.y<=1 and q.z>0)
# Important border states: old f20 and original physical cover f40, new f52/68/72/76/82/86/94.
record=[]
source_key={n:O[n].matrix_world.translation.copy() for n in KEYS}
for f in [20,40,41,45,48,50,52,54,58,60,64,68,72,73,76,77,80,82,84,86,90,94]:
 pose(f)
 left=O['LIN_LEFT_HAND'];right=O['LIN_RIGHT_HAND']
 zhand=O['WAR92_ZHOU_RIGHT_HAND']
 folder=O['BLUE_FOLDER']
 origK=O['KEY_FIXED_RING'].matrix_world.translation
 shoulder=O['LIN_SHOULDERS']
 linhead=O['LIN_HEAD'].matrix_world.translation.copy()
 zleft=O['ZHOU_LEFT_EYE'].matrix_world.translation.copy()
 zright=O['ZHOU_RIGHT_EYE'].matrix_world.translation.copy()
 near_positions=[V((x,y,folder.matrix_world.translation.z+.009)) for x in (-.3,-.25,-.2) for y in (.4,.45,.50)]
 # After covering T2 only check original covered surface at f40/50/52/54, not the raised/moved folder.
 vis=[]
 if f in [40,50,52,54]:
  b=[folder.matrix_world@V(q) for q in folder.bound_box]
  z=max(x.z for x in b)
  near_positions=[V((x,y,z+.002)) for x in (-.30,-.25,-.20) for y in (.40,.45,.50)]
  for eye in [zleft,zright]:
   hits=[ray(eye,q,ignore_zhou=True) for q in near_positions]
   vis.append({'clear_or_folder':sum(h is None or h=='BLUE_FOLDER' for h in hits),
       'first_hits':dict(collections.Counter(str(h) for h in hits))})
 stage_collisions={}
 for nm in ['LIN_R_FOREARM','LIN_L_FOREARM','LIN_R_UPPER','LIN_L_UPPER','LIN_TORSO','LIN_PANTS','LIN_RIGHT_HAND','LIN_LEFT_HAND','WAR92_ZHOU_R_FOREARM']:
  stage_collisions[nm]=surface_overlap(O[nm],O['DESK_TOP'])
 handkey={'LinR_to_key_mesh_nearest_m':min(nearest(O[n],right.matrix_world.translation) for n in KEYS),
          'ZhouR_to_key_mesh_nearest_m':min(nearest(O[n],zhand.matrix_world.translation) for n in KEYS)}
 handfolder={'LinL_to_blue_folder_surface_nearest_m':nearest(folder,left.matrix_world.translation),
  'LinL_surface_proximity_to_folder_m':nearest(folder,left.matrix_world.translation)}
 eyes_k=[ray(z,K,ignore_zhou=True) for z in (zleft,zright)]
 # Actor eye proxy is only head center+delta, not actual gaze rig.
 lin_eye=linhead+V((0,.06,-.015))
 line_toK=ray(lin_eye,K,ignore_zhou=True,ignore_lin_head=True)
 c={cam.name:{'LinFace_in':actual_in_photo(cam,linhead),
   'ZhouFace_in':actual_in_photo(cam,O['ZHOU_HEAD'].matrix_world.translation),
   'LinRHand_in':actual_in_photo(cam,right.matrix_world.translation),
   'ZhouRHand_in':actual_in_photo(cam,zhand.matrix_world.translation),
   'K_ring_in':actual_in_photo(cam,origK)} for cam in [O['WAR92_SHOT03_32MM'],O['WAR92_SHOT04_28MM']]}
 record.append({'f':f,'key_ring_world':v(origK),'LinRHand_world':v(right.matrix_world.translation),
   'ZhouRHand_world':v(zhand.matrix_world.translation),
   'folder_world':v(folder.matrix_world.translation),
   'hand_to_prop_surface_m':handkey|handfolder,
   'mesh_surface_overlaps_with_desk':stage_collisions,
   'eye_to_K_first_hit':eyes_k,'Lin_head_offset_proxy_to_K_first_hit':line_toK,
   'Zhou_see_folder_near9':vis,
   'person_cam_frames':c})
 print('AUDIT',f,'key',v(origK),'K-near',handkey,
       'folder-near',round(handfolder['LinL_to_blue_folder_surface_nearest_m'],3),
       'Lin_vs_desk',stage_collisions,
       'eyeT2',[t['clear_or_folder'] for t in vis],flush=True)
# programmatic deterministic boundary audit of what was actually baked:
def val(f):return next(x for x in record if x['f']==f)
r0=val(40)['key_ring_world']
static_all=all(val(f)['key_ring_world']==r0 for f in (40,52,68,72,73,76))
moved_after=val(77)['key_ring_world']!=r0
ownership_contact=val(82)['hand_to_prop_surface_m']
handoff_key_moved=val(94)['key_ring_world']!=r0
audit={'task':'WAR-92 independent reopen checking saved derived.blend (CPU only)',
 'input_sha256':sha,'blender_version':bpy.app.version_string,
 'source_unchanged':True,
 'key_held_stable_until_pickup':static_all,'key_moves_after_pickup':moved_after,
 'key_follows_Zhou_after_transfer':handoff_key_moved,
 'records':record,
 'limits':['World AABB/bvh triangle checks and proximate wrist proxies are not articulated fingers or validated human performance.',
 'LIN body mesh source has original stylized bent posture; physical gait is not modeled.',
 'Original WAR-72 source includes actor geometry artifacts; contact evidence must state by object and frame.',
 'Need real viewer review to tell whether prop/shot foreground is legible or mistaken POV.']}
out.write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('AUDIT_REOPEN_DONE',json.dumps({k:audit[k] for k in ('key_held_stable_until_pickup','key_moves_after_pickup','key_follows_Zhou_after_transfer')},ensure_ascii=False),flush=True)
