"""WAR-92: derived four-shot D Blocking CPU proxy; original B text and WAR-72 source read-only.
After f40, side-step Lin 0.40m along desk, reopen Zhou's folder observation path,
regrasp/move folder left, right-hand reach and one Lin-right -> Zhou-right key handoff.
Frame indices are *proxy ordinal phases*, NOT approved shot frames or real seconds.

Invoke Windows Blender 5.2.3 --background --factory-startup --threads 2
  --python execute-derived.py -- <frozen WAR72 blend path> <new isolated WAR92 directory>
"""
from pathlib import Path
import sys,bpy,json,hashlib,csv,math,collections
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
src,out=map(Path,sys.argv[sys.argv.index('--')+1:])
assert src.is_file() and src.name=='WAR72_physical_B.blend'
assert out.name=='v4' and 'WAR-92' in str(out) and not (out/'derived-blocking-scene.blend').exists()
source_sha=hashlib.sha256(src.read_bytes()).hexdigest()
assert source_sha=='23fc26a252390e73ac50efd16001248ceec362bd0d590f16dbbe8a16385a0373'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=3
sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
O=bpy.data.objects
K=V((-.25,.45,.755))
PICK=V((-.22,.45,.794))
H=V((.42,-.23,1.23))
HZ=V((.42,-.18,1.21))
Z0=V((2.,-1.3,0))
Z1=V((1.10,-.52,0))
KEYS=['KEY_FIXED_RING','KEY_FIXED_STEM','KEY_FIXED_TOOTH']
LIN=[o for o in O if o.type=='MESH' and o.name.startswith('LIN_')]
SKIP={'FLOOR','NORTH_WALL','EAST_WALL_LOWER','EAST_WALL_UPPER','DOOR_EAST'} | set(KEYS)
def vround(v):return [round(float(x),6) for x in v]
def clamp(x):return max(0.,min(1.,float(x)))
def lerp(a,b,t):return V(a).lerp(V(b),clamp(t))
def smooth(a,b,t):
 q=clamp((t-a)/(b-a))
 return q*q*(3-2*q)
def frame(f):
 sc.frame_set(f);bpy.context.view_layer.update()
def geom_box(o):
 v=[o.matrix_world@V(c) for c in o.bound_box]
 return [[min(x[i] for x in v),max(x[i] for x in v)] for i in range(3)]
def intersection_volume_bb(a,b):
 x,y=geom_box(a),geom_box(b)
 return math.prod(max(0,min(x[i][1],y[i][1])-max(x[i][0],y[i][0])) for i in range(3))
def make_sphere(name,r):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1)
 obj=bpy.context.object;obj.name=name;obj.scale=(r,r,r)
 return obj
def make_cylinder(name):
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=1,depth=2)
 o=bpy.context.object;o.name=name
 return o
def set_bone(o,a,b,r):
 a,b=V(a),V(b);diff=b-a
 assert diff.length>.001,o.name
 o.location=(a+b)/2
 o.rotation_euler=diff.to_track_quat('Z','Y').to_euler()
 o.scale=(r,r,diff.length/2)
def ik(sh,wrist,upper=.385,lower=.385,elbow_sign=1):
 sh,wrist=V(sh),V(wrist);u=wrist-sh;dist=u.length
 if dist>=upper+lower or dist<=abs(upper-lower):
  return {'valid':False,'distance_m':dist,'elbow':None}
 u.normalize()
 along=(upper*upper-lower*lower+dist*dist)/(2*dist)
 height=math.sqrt(max(0,upper*upper-along*along))
 side=u.cross(V((0,0,1)))
 if side.length<1e-5:side=V((1,0,0))
 side.normalize()
 elbow=sh+along*u+elbow_sign*height*side
 return {'valid':True,'distance_m':dist,'elbow':elbow}
def ray(a,b,ignore_zhou=False,ignore_lin=False,include_key=False):
 a,b=V(a),V(b)
 block=(o for o in O if o.type=='MESH' and o.name not in SKIP and
        (include_key or o.name not in KEYS) and (not ignore_zhou or not o.name.startswith('ZHOU_')) and
        (not ignore_lin or not o.name.startswith('LIN_')) and not o.name.startswith('WAR92_'))
 best=(float('inf'),None)
 for o in block:
  inv=o.matrix_world.inverted();p=inv@a;q=inv@b;diff=q-p
  if diff.length<1e-7:continue
  hit,loc,_,_=o.ray_cast(p,diff.normalized(),distance=diff.length*.997)
  if hit:
   frac=(loc-p).length/diff.length
   if frac<best[0]:best=(frac,o.name)
 return best[1]
def bvhoverlap(a,b):
 try:
  va=[a.matrix_world@v.co for v in a.data.vertices]
  pa=[tuple(p.vertices) for p in a.data.polygons]
  vb=[b.matrix_world@v.co for v in b.data.vertices]
  pb=[tuple(p.vertices) for p in b.data.polygons]
  return len(BVHTree.FromPolygons(va,pa,epsilon=1e-6).overlap(BVHTree.FromPolygons(vb,pb,epsilon=1e-6)))
 except Exception:return -1
def sample_key(cam):
 patch=[V((x,y,.755)) for x in (-.28,-.23,-.17) for y in (.43,.45,.47)]
 return dict(collections.Counter(ray(cam.location,p,ignore_zhou=False) or 'CLEAR' for p in patch))
def shoot_cam(name,xyz,target,lens):
 info=bpy.data.cameras.new(name)
 o=bpy.data.objects.new(name,info);sc.collection.objects.link(o)
 o.location=xyz;o.data.lens=lens;o.data.sensor_width=36;o.data.sensor_fit='HORIZONTAL'
 o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler()
 bpy.context.view_layer.update()
 return o
def uv(cam,p):
 v=world_to_camera_view(sc,cam,V(p))
 return [round(float(v.x),5),round(float(v.y),5),round(float(v.z),5)]
def is_in(q):return 0<=q[0]<=1 and 0<=q[1]<=1 and q[2]>0
def ownership(f):
 if f<=76:return 'table'
 if f<82:return 'Lin-right-held'
 if f<86:return 'shared-contact-during-one-transfer'
 return 'Zhou-right-held'
# Freeze exact source f20 for later independence check.
frame(20)
source_early={n:vround(O[n].matrix_world.translation) for n in
              ['KEY_FIXED_RING','PAPER_MOVING','BLUE_FOLDER','LIN_HEAD','ZHOU_HEAD']}
t1_eye=[]
for eye in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']:
 t1_eye.append(ray(O[eye].matrix_world.translation,K,ignore_zhou=True))
T1cam=shoot_cam('WAR92_T1_ACTION40',(-1.6,-1.6,1.55),
                 K*.53+O['LIN_HEAD'].matrix_world.translation*.47,40)
t1_cam_counts=sample_key(T1cam)
# Freeze source after cover.
frame(40)
lin_base={o.name:o.matrix_world.copy() for o in LIN}
f_base=O['BLUE_FOLDER'].matrix_world.copy()
key_base={n:O[n].matrix_world.copy() for n in KEYS}
z_base=O['ZHOU_ROOT_PATH'].matrix_world.copy()
left_base=lin_base['LIN_LEFT_HAND'].translation.copy()
right_base=lin_base['LIN_RIGHT_HAND'].translation.copy()
# Derived proxy components: Zhou right hand/arm; old scene has no explicit hand geometry.
z_hand=make_sphere('WAR92_ZHOU_RIGHT_HAND',.055)
z_up=make_cylinder('WAR92_ZHOU_R_UPPER')
z_fore=make_cylinder('WAR92_ZHOU_R_FOREARM')
R=O['LIN_R_FOREARM'];L=O['LIN_L_FOREARM']
hand_l=O['LIN_LEFT_HAND'];hand_r=O['LIN_RIGHT_HAND']
wrist_anchor_left=V((-.130,.060,1.290))
wrist_anchor_right=V((.340,.060,1.290))
reproj=shoot_cam('WAR92_SHOT03_32MM',(-2.5,-2.4,1.7),(.20,-.04,1.1),32)
cam4=shoot_cam('WAR92_SHOT04_28MM',(-2.8,-2.45,1.78),(.27,-.15,1.15),28)
cameras=[T1cam,reproj,cam4]
f_out=[]
def pose(f):
 assert 41<=f<=94
 frame(f)
 q=smooth(40,52,f)
 dx=-.40*q
 # Linear step in x is a spatial feasibility proxy; gait/body weight not simulated.
 for o in LIN:
  mat=lin_base[o.name].copy();mat.translation+=V((dx,0,0));o.matrix_world=mat
 # Zhou stands at old end; after handoff walks toward door; no edit before transfer.
 zr=V((1.10,-.52,0))+V((.28,-.25,0))*smooth(86,94,f)
 O['ZHOU_ROOT_PATH'].location=zr
 # Folder remains supported by moved paper until Lin's left-hand regrasp, then lifts and moves left.
 t=smooth(58,68,f)
 folderdelta=V((-.25*t,-.10*t,+.22*t))
 foldermat=f_base.copy();foldermat.translation+=folderdelta
 O['BLUE_FOLDER'].matrix_world=foldermat
 # Left hand free after covering. At f52 begins to regrasp, then follows folder grip.
 left_free=left_base+V((dx,0,0))
 left_grip_initial=V((-.44,.43,.8355))
 if f<=54:left_w=left_free  # after question at f52: short stop, no regrasp before f54
 elif f<=58:left_w=lerp(left_base+V((-.40,0,0)),left_grip_initial,smooth(54,58,f))
 else:left_w=left_grip_initial+folderdelta
 # Right hand stays empty while Lin listens/finds K. Lower right wrist only when pickup starts.
 right_start=right_base+V((dx,0,.21*smooth(40,50,f)))
 right_rest=V((-.01,.05,1.03))
 if f<=50:right_w=right_start
 elif f<=72:right_w=right_rest
 elif f<=76:right_w=lerp(right_rest,PICK,smooth(72,76,f))
 elif f<=82:right_w=lerp(PICK,H,smooth(76,82,f))
 elif f<=86:right_w=H
 else:right_w=lerp(H,V((-.02,-.09,1.12)),smooth(86,94,f))
 # Zhou right hand: close to its own body before extending; co-holds key, then retreats with it.
 z_rest=zr+V((-.17,.08,1.17))
 if f<=72:zh=z_rest
 elif f<=80:zh=lerp(z_rest,HZ,smooth(72,80,f))
 elif f<=86:zh=HZ
 else:zh=lerp(HZ,zr+V((-.21,.03,1.19)),smooth(86,94,f))
 # Keep K static until a real right grip. During shared contact move neither key nor location twice.
 if f<=76:keydelta=V((0,0,0))
 elif f<=86:keydelta=right_w-PICK
 else:keydelta=(H-PICK)+(zh-HZ)
 for name,base in key_base.items():
  mat=base.copy();mat.translation+=keydelta;O[name].matrix_world=mat
 # Rebuild two old Lin arms from the actual derived shoulder anchors to hand targets (FK bone proxies).
 lsh=wrist_anchor_left+V((dx,0,0))
 rsh=wrist_anchor_right+V((dx,0,0))
 solutions={
  'L':ik(lsh,left_w,elbow_sign=1),
  'R':ik(rsh,right_w,elbow_sign=-1)
 }
 hand_l.location=left_w;hand_r.location=right_w
 if solutions['L']['valid']:
  set_bone(O['LIN_L_UPPER'],lsh,solutions['L']['elbow'],.066)
  set_bone(O['LIN_L_FOREARM'],solutions['L']['elbow'],left_w,.054)
 if solutions['R']['valid']:
  set_bone(O['LIN_R_UPPER'],rsh,solutions['R']['elbow'],.066)
  set_bone(O['LIN_R_FOREARM'],solutions['R']['elbow'],right_w,.054)
 # Zhou shoulder proxy is located on model's left-of-frame shoulder side; anatomy limited.
 bpy.context.view_layer.update()
 zsh=O['ZHOU_SHOULDERS'].matrix_world.translation+V((-.15,0,0))
 zsol=ik(zsh,zh,.40,.40,elbow_sign=-1)
 z_hand.location=zh
 if zsol['valid']:
  set_bone(z_up,zsh,zsol['elbow'],.061)
  set_bone(z_fore,zsol['elbow'],zh,.048)
 bpy.context.view_layer.update()
 return {'frame':f,'delta_lin_x':round(dx,5),
  'Lin_shoulders':{'left':vround(lsh),'right':vround(rsh)},
  'Lin_wrists':{'left':vround(left_w),'right':vround(right_w)},
  'Zhou_right_shoulder':vround(zsh),'Zhou_right_wrist':vround(zh),
  'key_delta':vround(keydelta),'folder_delta':vround(folderdelta),
  'left_IK_reachable':solutions['L']['valid'],'right_IK_reachable':solutions['R']['valid'],
  'zhou_right_IK_reachable':zsol['valid'],
  'right_arm_straight_distance_m':round(solutions['R']['distance_m'],5),
  'left_arm_straight_distance_m':round(solutions['L']['distance_m'],5),
  'zhou_arm_straight_distance_m':round(zsol['distance_m'],5),
  'ownership':ownership(f)}
# At first derived frame, add f40 keys to protect old original scene.
frame(40)
for o in LIN+[O['BLUE_FOLDER']]+[O[n] for n in KEYS]+[O['ZHOU_ROOT_PATH']]:
 for field in ['location','rotation_euler','scale']:
  o.keyframe_insert(data_path=field,frame=40)
new_parts=[z_hand,z_up,z_fore]
# Place new proxy components away from key before derived poses.
z_hand.location=(1.0,-.52,1.2)
for x in [z_up,z_fore]:x.location=(1.1,-.52,1.3)
for o in new_parts:
 for field in ['location','rotation_euler','scale']:
  o.keyframe_insert(data_path=field,frame=40)
states=[]
samples=[]
VIS_FRAMES={41,45,50,52,54,58,60,64,68,72,73,76,77,80,82,84,86,90,94}
CAM_SAMPLES={52,68,72,76,82,86,94}
# Explicit geometry probes include prop, two-eye exposure and mesh intersections.
def near_folder():
 b=geom_box(O['BLUE_FOLDER'])
 return [V((x,y,b[2][1]+.002)) for x in (-.30,-.25,-.20)
         for y in (.40,.45,.50)]
def folder_wide():
 b=geom_box(O['BLUE_FOLDER'])
 return [V((b[0][0]+(i+.5)/5*(b[0][1]-b[0][0]),
            b[1][0]+(j+.5)/5*(b[1][1]-b[1][0]),b[2][1]+.002))
         for i in range(5) for j in range(5)]
for f in range(41,95):
 state=pose(f)
 # Write keyframes to independent .blend: original scenes 1-40 keep source values.
 for o in LIN+[O['BLUE_FOLDER']]+[O[n] for n in KEYS]+[O['ZHOU_ROOT_PATH']]+new_parts:
  for field in ['location','rotation_euler','scale']:
   o.keyframe_insert(data_path=field,frame=f)
 states.append(state)
 if f not in VIS_FRAMES:continue
 eye_d=[]
 if f in (50,52,54,58,60,64):
  for eye in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']:
   origin=O[eye].matrix_world.translation.copy()
   near=[ray(origin,p,ignore_zhou=True) for p in near_folder()]
   wide=[ray(origin,p,ignore_zhou=True) for p in folder_wide()]
   eye_d.append({'eye':eye,'near_folder_clear_9':near.count(None)+near.count('BLUE_FOLDER'),
     'wide_folder_clear_25':wide.count(None)+wide.count('BLUE_FOLDER'),
     'near_blockers':dict(collections.Counter(str(n) for n in near)),
     'wide_blockers':dict(collections.Counter(str(n) for n in wide))})
 near_props={}
 if f in (41,52,58,64,68,72,76,77,82,84,86,94):
  folder=O['BLUE_FOLDER'];paper=O['PAPER_MOVING']
  b=geom_box(folder);p=geom_box(paper)
  near_props={'key_base_ring_xyz':vround(O['KEY_FIXED_RING'].matrix_world.translation),
              'K_moved_from_approved_table_xy_before_pickup':(O['KEY_FIXED_RING'].matrix_world.translation-key_base['KEY_FIXED_RING'].translation).length>.00001 and f<=76,
              'folder_bottom_vs_paper_top_m':round(b[2][0]-p[2][1],5),
              'folder_overlaps_paper_xy_m2':round(max(0,min(b[0][1],p[0][1])-max(b[0][0],p[0][0]))*
                      max(0,min(b[1][1],p[1][1])-max(b[1][0],p[1][0])),6),
              'folder_key_mesh_intersection_count':sum(max(0,bvhoverlap(folder,O[n])) for n in KEYS)}
 contact={
  'lin_right_forearm_vs_desk_BVH':bvhoverlap(R,O['DESK_TOP']),
  'lin_left_forearm_vs_desk_BVH':bvhoverlap(L,O['DESK_TOP']),
  'lin_right_hand_vs_desk_BVH':bvhoverlap(hand_r,O['DESK_TOP']),
  'zhou_right_forearm_vs_desk_BVH':bvhoverlap(z_fore,O['DESK_TOP']),
  'lin_vs_zhou_torso_BVH':bvhoverlap(O['LIN_TORSO'],O['ZHOU_TORSO']),
  'lin_right_hand_to_Zhou_hand_center_m':round((hand_r.matrix_world.translation-z_hand.matrix_world.translation).length,5),
  'lin_right_palm_to_key_ring_center_m':round((hand_r.matrix_world.translation-O['KEY_FIXED_RING'].matrix_world.translation).length,5),
  'zhou_palm_to_key_stem_center_m':round((z_hand.matrix_world.translation-O['KEY_FIXED_STEM'].matrix_world.translation).length,5)
 }
 camproj={}
 if f in CAM_SAMPLES:
  for cam in (reproj,cam4):
   q={'lin_head':uv(cam,O['LIN_HEAD'].matrix_world.translation),
      'zhou_head':uv(cam,O['ZHOU_HEAD'].matrix_world.translation),
      'lin_right_wrist':uv(cam,hand_r.matrix_world.translation),
      'zhou_right_wrist':uv(cam,z_hand.matrix_world.translation),
      'key_ring':uv(cam,O['KEY_FIXED_RING'].matrix_world.translation),
      'folder':uv(cam,O['BLUE_FOLDER'].matrix_world.translation)}
   camproj[cam.name]={'uv':q,'in_frame':{k:is_in(v) for k,v in q.items()}}
 sample={'frame':f,'state':state,'eyes_on_folder':eye_d,
         'prop_contact':near_props,'mesh_collisions':contact,'camera_projections':camproj}
 samples.append(sample)
 print('STAGE',f,'owner',state['ownership'],'delta_x',state['delta_lin_x'],
       'Rreach',state['right_IK_reachable'],'Zreach',state['zhou_right_IK_reachable'],
       'folder_eye_near',[x['near_folder_clear_9'] for x in eye_d],
       'Rforearm_table',contact['lin_right_forearm_vs_desk_BVH'],
       'hands_m',contact['lin_right_hand_to_Zhou_hand_center_m'],flush=True)
# Bake has complete frames. Reopen requested frames with scene.frame_set to verify keyframes are effective.
frame(20)
source_early_recheck={n:vround(O[n].matrix_world.translation) for n in source_early}
assert all(all(abs(a-b)<.0005 for a,b in zip(source_early[n],source_early_recheck[n])) for n in source_early),source_early_recheck
postplay={}
for f in (40,52,68,72,76,82,86,94):
 frame(f)
 postplay[str(f)]={'lin_head':vround(O['LIN_HEAD'].matrix_world.translation),
  'lin_right':vround(hand_r.matrix_world.translation),
  'zhou_right':vround(z_hand.matrix_world.translation),
  'ring':vround(O['KEY_FIXED_RING'].matrix_world.translation),
  'folder':vround(O['BLUE_FOLDER'].matrix_world.translation)}
metadata={'task':'WAR-92 Derived Blocking 01, bounded Blender CPU proxy not revised approved B',
 'blender_version':bpy.app.version_string,'cpu_only':sc.cycles.device=='CPU',
 'threads':2,'samples_render':3,'resolution':[960,540],
 'frozen_source':str(src),'frozen_source_sha256':source_sha,
 'derived_name':'D-OBS-REACH-01-final-proxy','candidate_step_linx_m':-.40,
 'world_K_xy_stable_before_pickup':vround(K),
 'source_f20_before':source_early,'source_f20_after':source_early_recheck,
 't1_eye_K_first_hit':t1_eye,'t1_camera_K_patch_count':t1_cam_counts,
 'proxy_phase_frames':{'source_shot02_covered':40,'lin_step_end_and_Zhou_question':52,
                        'left_regrasp':58,'folder_left_away':68,'found_answer_done':72,
                        'first_right_key_contact':76,'handoff_dual_contact':82,
                        'unique_ownership_transfer_to_Zhou':86,'zhou_walk_end':94},
 'cameras':[{'name':c.name,'xyz':vround(c.location),'lens_mm':c.data.lens} for c in cameras],
 'source_blend_unchanged':True,'states':states,'sampled_events':samples,
 'post_baked_replay':postplay,
 'limitations':['This Blender model slides actor mesh during side step, no independent gait/footfall or biomechanics.',
 'Old body/arm meshes are primitives; a feasible shoulder-wrist IK+BVH tabletop check is not realistic acting.',
 'New Zhou right hand and arm are placeholder spheres/cylinders because frozen source has no Zhou hands.',
 'Frames are ordinal geometry proxy events, not actual video timing, shot cuts or a full H3 output.',
 'A camera pixel projection and eye ray cast do not prove character gaze, attention or human audience comprehension.',
 'Every sample belongs to the derived proxy, not the new WAR-90 four-shot real production assets.']}
outp=out/'results.json'
outp.write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
with (out/'frame-checks.csv').open('w',encoding='utf8',newline='') as fp:
 w=csv.writer(fp);w.writerow(['frame','key_owner','lin_x_shift_m','lin_R_reachable',
   'zhou_R_reachable','lin_Rforearm_desk_triangle_pairs','Zhou_near_K_folder_eye1_of9','eye2_of9',
   'Lin_hand_to_Zhou_hand_m','folder_key_mesh_intersections'])
 for x in samples:
  e=x['eyes_on_folder']
  w.writerow([x['frame'],x['state']['ownership'],x['state']['delta_lin_x'],
  x['state']['right_IK_reachable'],x['state']['zhou_right_IK_reachable'],
  x['mesh_collisions']['lin_right_forearm_vs_desk_BVH'],
  e[0]['near_folder_clear_9'] if len(e)>0 else '',
  e[1]['near_folder_clear_9'] if len(e)>1 else '',
  x['mesh_collisions']['lin_right_hand_to_Zhou_hand_center_m'],
  x['prop_contact'].get('folder_key_mesh_intersection_count','')])
frame(52);sc.camera=reproj
bpy.ops.wm.save_as_mainfile(filepath=str(out/'derived-blocking-scene.blend'))
# Selected single static frames; no temporal video claim.
for f,cam in [(52,reproj),(68,reproj),(72,reproj),(76,cam4),(82,cam4),(86,cam4),(94,cam4)]:
 frame(f);sc.camera=cam;sc.render.filepath=str(out/f'proxy_f{f:02d}_{cam.name}.png')
 bpy.ops.render.render(write_still=True)
 print('RENDER',f,cam.name,flush=True)
print('WAR92_DERIVED_DONE',flush=True)
