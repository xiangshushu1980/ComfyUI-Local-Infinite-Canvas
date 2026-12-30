from pathlib import Path
import json
root=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121')
out=root/'h3_run_C11_white_floor_spatial';out.mkdir(exist_ok=True)
src=root/'h3_run_C9_C2_late_motion'
c2=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c2-weak-proxy-20261121/h3_run_C2')
prompt="""subject_definitions:
<Subject 1> is the woman from <Picture 1>, with short curly dark hair and a green cardigan. The shorter FRONT grey human proxy in <Video 1> represents this woman.
<Subject 2> is the man from <Picture 2>, with short dark hair and a navy jacket. The taller BACK grey human proxy in <Video 1> represents this man.
<Video 1> shows two moving grey human proxies on a plain white floor with two stationary reference objects: one red column and one yellow column.

summary:
[reference generation] One continuous naturalistic shot of two adults walking on the plain white floor. The woman leads, with the man following. Their relative positions and movement are based on the two proxies in Video 1.

retention_analysis:
<Subject 1>: Use the woman's appearance and clothing from Picture 1 and the front grey proxy's position, facing direction, walking path, and apparent size relative to the red and yellow columns from Video 1.
<Subject 2>: Use the man's appearance and clothing from Picture 2 and the rear grey proxy's position, facing direction, walking path, and apparent size relative to the red and yellow columns from Video 1.
<Video 1> environment: A plain white floor with a stationary red column and yellow column as spatial reference landmarks.
<Video 1> cinematography: Use the camera shot in Video 1 as a weak reference.
<Video 1> movement: Use each corresponding proxy's displacement and facing direction. Generate relaxed, natural human walking.

detailed_description:
[Shot 1] A continuous view of the two people walking on the white floor among the two stationary red and yellow reference columns. The woman follows the front proxy's movement track and direction; the man follows the rear proxy's track and direction, maintaining their relative positions to both reference columns over time. Both walk with natural steps. Use the camera shot in Video 1 as a weak reference.

overall_soundscape:
Gentle footsteps.

non_diegetic_music:
N/A"""
(out/'prompt.txt').write_text(prompt)
wf=json.loads((c2/'workflow.json').read_text())
wf['5']['inputs']['prompt']=prompt
wf['5']['inputs'].pop('ref_images.ref_image_2')
wf.pop('18')
wf['19']['inputs']['file']='WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4'
wf['15']['inputs']['filename_prefix']='WAR-105/S6-C11/C11_white_floor_spatial_seed34001'
(out/'workflow_execution.json').write_text(json.dumps(wf,ensure_ascii=False,indent=2))
s=(src/'execute_c9_once.py').read_text()
s=s.replace('One-shot C9, frozen C2 inputs and one positive late-motion clause','One-shot C11, white floor and two landmarks, same C2 proxy positions')
s=s.replace('lease_C9_once','lease_C11_once')
s=s.replace('war105-s6-c9-20261121-','war105-s6-c11-20261121-')
s=s.replace('S6-C9','S6-C11').replace('C9｜','C11｜')
s=s.replace('assert wf["5"]["inputs"]["ref_images.ref_image_2"]==["18",0] and "18" in wf','assert "ref_images.ref_image_2" not in wf["5"]["inputs"] and "18" not in wf')
s=s.replace('ref_paths=[INPUT/wf[n]["inputs"][key] for n,key in [("16","image"),("17","image"),("18","image"),("19","file")]]','ref_paths=[INPUT/wf[n]["inputs"][key] for n,key in [("16","image"),("17","image"),("19","file")]]')
start=s.index('assert refs[0]["path"]')
end=s.index('\nwrite("execution_freeze.json"',start)
s=s[:start]+'assert refs[0]["path"].endswith("WAR105_S6_20261121_picture1_woman_lead.png")\nassert refs[1]["path"].endswith("WAR105_S6_20261121_picture2_man_follow.png")\nassert refs[2]["path"].endswith("WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4")'+s[end:]
s=s.replace('"picture3":"C2 frozen courtyard image","change":"one positive late-motion clause"','"picture3":"REMOVED","change":"C2 grey human proxy and camera trajectories, simplified white floor with two fixed marker columns"')
idx=s.index('intro="WAR-105')
end=s.index('\nintro=intro.replace',idx)
s=s[:idx]+'intro="WAR-105 S6-C11 | C2 原灰色人形代理 + 纯白地面/红黄两个固定空间参照物\\nC2 原灰人形代理的全部运动及 36mm 摄影机不变。移除 3DGS 场景与 Picture3；Video1 改为白色地板、红黄静止立柱的 Blender 预演。\\n人物两张参考图保留原 C2 版本。H3 141f/24fps/1024×576、8steps、seed34001。\\n本轮验证两人的位置/路径相对于固定参照物是否稳定；摄影机仅弱参考。"'+s[end:]
s=s.replace('0,17500,1450,430','0,27500,1450,430').replace('1560,17500,1840,2250','1560,27500,1840,1900')
s=s.replace('0,19900','0,29800').replace('1450,19900','1450,29800')
s=s.replace('"y":17450','"y":27450').replace('"y":17500','"y":27500')
s=s.replace('blender=INPUT/"WAR105_S6_C2_video1_neutral_141f_24fps.mp4"','blender=INPUT/"WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4"')
target=out/'execute_c11_once.py';target.write_text(s)
compile(s,str(target),'exec')
assert wf['8']['inputs']['noise_seed']==34001 and wf['10']['inputs']['steps']==8
print('PREPARED',out,'PROMPTLEN',len(prompt),'REFS',[(k,v) for k,v in wf['5']['inputs'].items() if k.startswith('ref_')])
