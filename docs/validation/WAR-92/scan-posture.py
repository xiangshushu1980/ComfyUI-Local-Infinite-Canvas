"""WAR-92 bounded geometric scan for derived D-BL-OBS, only frozen source read-only.
Three axes: Lin X side-step (along table), Lin Y optional small offset, Zhou Y optional small final variation.
Metrics: two-eye sight to 3x3 real folder top positions near covered K and 25 area-wide points;
right-shoulder reach to fixed K at candidate stance; source f20 remains unchanged.
"""
import bpy,sys,hashlib,json,math,csv
from pathlib import Path
from mathutils import Vector
from collections import Counter
args=sys.argv[sys.argv.index('--')+1:]
SOURCE,OUTPUT=map(Path,args)
assert SOURCE.exists() and SOURCE.name=='WAR72_physical_B.blend' and 'WAR-92' in str(OUTPUT)
source_sha=hashlib.sha256(SOURCE.read_bytes()).hexdigest()
assert source_sha=='23fc26a252390e73ac50efd16001248ceec362bd0d590f16dbbe8a16385a0373'
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.render.threads_mode='FIXED';sc.render.threads=2
O=bpy.data.objects; V=Vector
SKIP={'FLOOR','NORTH_WALL','EAST_WALL_LOWER','EAST_WALL_UPPER','DOOR_EAST','KEY_FIXED_RING','KEY_FIXED_STEM','KEY_FIXED_TOOTH'}
B=[o for o in O if o.type=='MESH' and o.name not in SKIP]
K=V((-.25,.45,.755))
origin_z=V((2.,-1.3,0))
end_z=V((1.10,-.52,0))
lin_names=[x.name for x in O if x.name.startswith('LIN_') and x.type=='MESH']
root=O['ZHOU_ROOT_PATH']
def frame(f):
 sc.frame_set(f);bpy.context.view_layer.update()
def ray(a,b):
 a,b=V(a),V(b);w=(float('inf'),None)
 for o in B:
  if o.name.startswith('ZHOU_'):continue
  m=o.matrix_world.inverted();p=m@a;q=m@b;dv=q-p
  if dv.length<1e-7:continue
  hit,t,_,_=o.ray_cast(p,dv.normalized(),distance=dv.length*.997)
  if hit:
   t=(t-p).length/dv.length
   if t<w[0]:w=(t,o.name)
 return w[1]
def bbox(name):
 o=O[name];vertices=[o.matrix_world@V(p) for p in o.bound_box]
 return [(min(v[i] for v in vertices),max(v[i] for v in vertices)) for i in range(3)]
frame(40)
keys={n:O[n].matrix_world.copy() for n in lin_names}
z_original=root.location.copy()
f=bbox('BLUE_FOLDER')
# Near covered K include points within actual world folder top and K XY rectangle.
near=[V((x,y,f[2][1]+.002)) for x in (-.30,-.25,-.20) for y in (.40,.45,.50)]
wide=[V((f[0][0]+(i+.5)/5*(f[0][1]-f[0][0]),
          f[1][0]+(j+.5)/5*(f[1][1]-f[1][0]),
          f[2][1]+.002)) for i in range(5) for j in range(5)]
def lshift(dx,dy):
 for n in lin_names:
  mat=keys[n].copy(); mat.translation+=V((dx,dy,0));O[n].matrix_world=mat
 bpy.context.view_layer.update()
def zhou(final):
 root.location=final;bpy.context.view_layer.update()
def sight_samples(points):
 out=[]
 for eye in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']:
  e=O[eye].matrix_world.translation
  samples=[ray(e,q) for q in points]
  out.append({'eye':eye,'clear_count':samples.count(None)+samples.count('BLUE_FOLDER'),
              'blocked_by_lin':sum(x is not None and x.startswith('LIN_') for x in samples),
              'blocked_by_others':sum(x is not None and x!='BLUE_FOLDER' and not x.startswith('LIN_') for x in samples),
              'first_hits':dict(Counter(str(x) for x in samples))})
 return out
rows=[]
for dx in [0,-.10,-.15,-.20,-.25,-.30,-.35,-.40,-.45,-.50]:
 for dy in [0,-.08,.08]:
  lshift(dx,dy)
  for zx,zy in [(0,0),(0,-.10),(0,.10),(-.10,0)]:
   final=end_z+V((zx,zy,0))
   zhou(final)
   vnear=sight_samples(near)
   vwide=sight_samples(wide)
   right=V((.340+dx,.060+dy,1.290))
   left=V((-.130+dx,.060+dy,1.290))
   reach=(right-K).length
   cover_key=[ray(O[eye].matrix_world.translation,K) for eye in ['ZHOU_LEFT_EYE','ZHOU_RIGHT_EYE']]
   # actual key covered by folder; the ray may first hit Lin or folder.
   good=all(x['clear_count']>=3 for x in vnear) and reach<=.77
   cost=abs(dx)+abs(dy)+abs(zx)+abs(zy)
   rows.append({'lin_delta_xy':[dx,dy],'zhou_final_delta_xy':[zx,zy],
     'eye_near':vnear,'eye_wide':vwide,'covered_K_blockers':cover_key,
     'right_shoulder_K_distance_m':round(reach,5),'left_shoulder_K_distance_m':round((left-K).length,5),
     'right_reach_static':reach<=.77,'each_eye_sees_near_folder_ge3':all(x['clear_count']>=3 for x in vnear),
     'both_requirements':good,'move_cost_m':round(cost,4)})
for name,mat in keys.items():O[name].matrix_world=mat
root.location=z_original
bpy.context.view_layer.update()
wins=[r for r in rows if r['both_requirements']]
wins.sort(key=lambda r:(r['move_cost_m'],-sum(x['clear_count'] for x in r['eye_near'])))
out={'task':'WAR-92 bounded paper candidate scan (not final posture)', 'source_sha256':source_sha,
 'blender_version':bpy.app.version_string,'device':sc.cycles.device,'samples':len(rows),
 'original_lin_name_count':len(lin_names),
 'near_targets':[[round(v,4) for v in p] for p in near],
 'wide_target_count':len(wide),'subset_near_required_clear_each_eye':3,
 'results':rows,'feasible_count':len(wins),'top_candidates':wins[:15],
 'limitations':['This repositions LIN_ meshes rigidly at frame40 but does not yet create intermediate steps or preserve arm-shoulder attachment.',
 'Hand/contact/actor collisions not checked in search; reach assumes two straight arm lengths 0.385m each.',
 'No character gaze or audience comprehension; folder surface points approximated by world AABB top plane.',
 'T1 frame20 unmodified in original source; final candidate must check T1 in same derived scene.']}
OUTPUT.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('SCAN_RESULTS',json.dumps({'total':len(rows),'feasible_count':len(wins),
  'top':[{k:w[k] for k in ('lin_delta_xy','zhou_final_delta_xy','right_shoulder_K_distance_m','move_cost_m')}|
         {'near_per_eye':[q['clear_count'] for q in w['eye_near']]} for w in wins[:12]]},ensure_ascii=False),flush=True)
print('SCAN_DONE')
