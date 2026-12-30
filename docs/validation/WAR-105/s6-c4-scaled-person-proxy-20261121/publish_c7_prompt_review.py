#!/usr/bin/env python3
from pathlib import Path
import json,hashlib,requests
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121')
OUT=BASE/'h3_run_C7_reference_prompt_review'
OUT.mkdir(exist_ok=True)
PROMPT="""subject_definitions:
<Subject 1> is the woman in <Picture 1>, with short curly dark hair and a green cardigan. Her movement and location correspond to the leading grey full-height human proxy in <Video 1>.
<Subject 2> is the man in <Picture 2>, with short dark hair and a navy jacket. His movement and location correspond to the following grey full-height human proxy in <Video 1>.
<Video 1> shows one continuous camera shot of a garden courtyard, with a leading human proxy and a following human proxy moving along its stone path. It provides the scene, camera viewpoint and movement, changing composition, positions, relative scale, directions and timing of both proxies.

summary:
[reference generation] Generate one continuous naturalistic live-action scene based on <Video 1>: the woman from <Picture 1> walks where the leading proxy walks, and the man from <Picture 2> follows where the trailing proxy walks. The camera observes the same courtyard activity and progression as the reference video.

retention_analysis:
<Subject 1>: Use facial appearance, hairstyle and green cardigan from <Picture 1>. Use the leading proxy in <Video 1> for the woman's screen position, approximate apparent height, heading, walking route and timing.
<Subject 2>: Use facial appearance, hairstyle and navy clothing from <Picture 2>. Use the following proxy in <Video 1> for the man's screen position, approximate apparent height, heading, walking route and timing.
<Video 1> environment: Retain the visible courtyard layout, stone path, bamboo fence, bridge, garden plants and their spatial arrangement as scene references.
<Video 1> cinematography: Retain the reference shot's opening viewpoint, perspective, camera progression, relative subject positions and ending framing as the intended cinematography.
<Video 1> movement: The proxy figures provide blocking and scale; generate natural human body movement, alternating steps and arm motion.

detailed_description:
[Shot 1] A single uninterrupted approximately 5.9-second shot in the courtyard of <Video 1>. Begin from the elevated garden camera view shown at the start of the reference. Follow the camera's evolving perspective and composition through the reference video, keeping the same garden landmarks and the two walkers in their corresponding image positions. The green-cardigan woman is the front walker identified by the leading grey proxy; the navy-jacket man is the rear walker identified by the following grey proxy. Their feet move along the existing garden path, with the same front-back arrangement, relative scale against the surroundings, direction and pace suggested by the moving proxies. Both walk naturally with relaxed movement. Conclude using the camera viewpoint and garden/character composition near the end of <Video 1>.

overall_soundscape:
Quiet outdoor garden ambience and natural footsteps.

non_diegetic_music:
N/A"""
target=OUT/'prompt_review.txt'
if target.exists() and target.read_text()!=PROMPT:raise RuntimeError('Existing prompt differs; avoid overwrite')
target.write_text(PROMPT)
original=json.loads((BASE/'h3_run_C6_video_scene_only_proposal/workflow_proposed.json').read_text())
assert 'ref_images.ref_image_2' not in original['5']['inputs']
assert original['5']['inputs']['ref_videos.ref_video_0']==['20',0]
original['5']['inputs']['prompt']=PROMPT
(OUT/'workflow_review.json').write_text(json.dumps(original,ensure_ascii=False,indent=2))
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token']
API=cfg['url'].rstrip('/')+'/api/tools'
def call(name,input):
 r=s.post(API,json={'name':name,'input':input},timeout=110);r.raise_for_status()
 j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j.get('result') or {}
project='0IUCMQLGZknVwSKr2durI'
st=call('canvas_get_state',{})
assert st.get('projectId')==project and st.get('hasCanvas') and st.get('clientId')
existing={n['id'] for n in st['nodes']}
prefix='war105-s6-c7-20261121-'
heading='WAR-105 · C7 提示词候选（待审阅，未运行 H3）\n输入：Picture 1 女性 + Picture 2 男性 + Video 1 Blender 庭院及双人代理；不接 Picture 3。\n主要修订：明确前方灰代理↔女性、后方灰代理↔男性；单镜头参考原视频的高位俯视、构图推进、人物位置和比例。\n保留原视频作为 Ref2VA 参考，而非蒙版替换或帧级编辑。C6 其余参数冻结；本轮只拟定提示词，不运行 GPU。'
items=[
 {'type':'add_node','nodeType':'text','id':prefix+'intro','title':'C7｜参考职责与变更（未执行）','x':0,'y':8700,'width':1440,'height':430,'metadata':{'content':heading,'fontSize':19,'issueId':'WAR-105','stageId':'S6-C7','status':'prompt_review'}},
 {'type':'add_node','nodeType':'text','id':prefix+'prompt','title':'C7｜完整 H3 Ref2VA Prompt（候选）','x':1560,'y':8700,'width':1840,'height':2100,'metadata':{'content':PROMPT,'fontSize':18,'issueId':'WAR-105','stageId':'S6-C7','status':'prompt_review'}}
]
add=[v for v in items if v['id'] not in existing]
if add:call('canvas_apply_ops',{'ops':add+[{'type':'set_viewport','viewport':{'x':100,'y':8620,'k':0.40}}]})
after=call('canvas_get_state',{})
assert all(x['id'] in {v['id'] for v in after['nodes']} for x in items)
receipt={'status':'PASS_READBACK','projectId':project,'before':len(existing),'after':len(after['nodes']),'ids':[v['id'] for v in items],'promptSHA256':sha(target),'workflowSHA256':sha(OUT/'workflow_review.json'),'GPU':'NOT_SUBMITTED'}
(OUT/'canvas_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt,ensure_ascii=False))
