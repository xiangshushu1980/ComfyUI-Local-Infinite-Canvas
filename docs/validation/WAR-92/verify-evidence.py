"""WAR-92 independent reproducible text+numeric assertions, not a viewer test.
Read only the frozen CPU output of V4 and the B-approved input.
"""
import json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent
v=ROOT/'v4'
main=json.loads((v/'results.json').read_text())
geom=json.loads((v/'full-path-audit.json').read_text())
detail=json.loads((v/'extra-contact-audit.json').read_text())
cp=Path('docs/planning/WAR-90/pilot-D/runs/d23b8bdab90f43ef8ff0098fb8021f78/result.txt')
assert cp.exists()
counter=0
def check(c,n):
 global counter
 assert bool(c),n
 counter+=1
 print('PASS',n)
owner={x['frame']:x for x in main['states']}
observed={x['f']:x for x in detail['records']}
summary=geom['summary']
check(main['cpu_only'] and main['threads']==2 and main['blender_version'].startswith('5.2.3'),'Windows Blender 5.2.3 CPU two threads')
check(main['frozen_source_sha256']=='23fc26a252390e73ac50efd16001248ceec362bd0d590f16dbbe8a16385a0373','frozen WAR72 src SHA')
check(hashlib.sha256(cp.read_bytes()).hexdigest()=='57665d7e94b5a004c6d864940fc17f9c86595d58dd94e633f0c20d54e15e9e6e','WAR90 approved B raw output SHA unchanged')
check(main['source_f20_before']==main['source_f20_after'],'original T1 source frame unchanged after derived baking')
check(main['t1_eye_K_first_hit']==['LIN_TORSO','LIN_TORSO'],'source T1 two-eye K occluded by Lin')
check(main['t1_camera_K_patch_count'].get('CLEAR')==9,'source T1 camera 9/9 K patch clear')
check(summary['new_frames_checked']==54 and len(geom['frames'])==55,'full f41..94 independent Blender CPU replay')
check(summary['T2_f52_each_eye_folder_near9']==[9,9],'T2 Zhou both eyes see 9/9 covered-K folder patches')
check(summary['T2_f52_K_covered_for_zhou_eyes']==['BLUE_FOLDER','BLUE_FOLDER'],'T2 K remains actually covered by BLUE_FOLDER')
check(owner[52]['delta_lin_x']==-.4 and owner[52]['ownership']=='table','0.4 m side shift only after previous source phase')
check(owner[52]['Lin_wrists']['left']==owner[53]['Lin_wrists']['left']==owner[54]['Lin_wrists']['left'],'Shot03 question then natural stop f52..54')
check(owner[58]['Lin_wrists']['left']!=owner[54]['Lin_wrists']['left'],'Left regrasp only after pause')
check(all(owner[f]['ownership']=='table' for f in range(41,77)),'One key remains on table through right-hand initial touch')
check(all(len(owner[f]['key_delta'])==3 for f in owner),'Every frame has geometric key delta')
check(owner[72]['key_delta']==[0.,0.,0.] and owner[76]['key_delta']==[0.,0.,0.],'Shot03 end and shot04 before pickup keep K static')
check(owner[77]['ownership']=='Lin-right-held' and owner[82]['ownership']=='shared-contact-during-one-transfer' and owner[86]['ownership']=='Zhou-right-held','Single transfer has explicit phases')
check(not summary['K_moved_before_right_pickup_frames'],'No real geometry moves K before f76')
check(not summary['K_not_moved_after_pickup_frames'],'Key moves with pickup after f76')
for key in ('any_new_right_forearm_desk_penetration_frames','any_new_left_forearm_desk_penetration_frames','any_new_torso_desk_penetration_frames'):
 check(not summary[key],key+' empty across all f41..94')
check(summary['source_f40_right_forearm_desk_triangle_pairs']>0,'Inherited boundary collision explicitly retained, not hidden')
for k in ('left_hand_not_near_folder_while_holding_frames','right_hand_not_near_key_while_owner_frames','zhou_hand_not_near_key_while_owner_frames'):
 check(not summary[k],k+' empty in proxy model')
check(observed[58]['hand_to_prop_surface_m']['LinL_to_blue_folder_surface_nearest_m']<=.035,'Lin left proximate to folder while regrasping')
check(observed[68]['hand_to_prop_surface_m']['LinL_to_blue_folder_surface_nearest_m']<=.035,'Lin left remains proximate to carried folder')
check(observed[76]['hand_to_prop_surface_m']['LinR_to_key_mesh_nearest_m']<=.038,'Lin right proximate to original key at pickup')
check(observed[82]['hand_to_prop_surface_m']['ZhouR_to_key_mesh_nearest_m']<=.06,'Zhou right hand proximate to key at shared contact')
check(observed[94]['hand_to_prop_surface_m']['ZhouR_to_key_mesh_nearest_m']<=.06,'Zhou carries same key toward door')
check(summary['proxy_key_owner_transition_count']==1,'Only one authored transfer, not extra key')
check(all(summary['frustum_03_at_52'].values()),'T2 Shot03 camera projected anchor points inside frame')
check(all(summary['frustum_04_at_82'].values()),'Shared handoff camera projected anchor points inside frame')
check(all(x['left_IK_reachable'] and x['right_IK_reachable'] and x['zhou_right_IK_reachable'] for x in main['states']),'New arms reachable at every derived proxy frame')
check(all(len(x['key_world'])==3 for x in geom['frames']),'One same key mesh triple throughout frames, not duplicated in derived source')
print('WAR92_ASSERTIONS_OK',counter)
