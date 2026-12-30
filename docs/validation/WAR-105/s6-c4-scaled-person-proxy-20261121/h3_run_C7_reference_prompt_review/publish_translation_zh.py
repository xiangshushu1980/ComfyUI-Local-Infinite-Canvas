from pathlib import Path
import json,requests,hashlib
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121')
RUN=BASE/'h3_run_C7_reference_prompt_review'
english=(RUN/'prompt_review.txt').read_text()
assert 'opening viewpoint' in english and '<Video 1>' in english
chinese="""【C7 实际英文 Prompt · 逐段中文对照】
说明：这是已执行 C7 英文提示词的忠实翻译，仅用于人工审阅，未用于生成，也未修改任何模型输入。

subject_definitions｜主体定义

<Subject 1> 是 <Picture 1> 中的女性，留着深色短卷发，穿绿色开衫。她的运动和位置对应 <Video 1> 中前方领行的灰色全高人形代理。

<Subject 2> 是 <Picture 2> 中的男性，留着深色短发，穿深蓝色外套。他的运动和位置对应 <Video 1> 中后方跟随的灰色全高人形代理。

<Video 1> 展现了庭院中的一个连续摄影机镜头：一个领行人形代理和一个跟随人形代理沿着石板路移动。该视频提供场景、摄影机视点与运动、不断变化的构图，以及两个代理的位置、相对尺度、方向和时间节奏。

summary｜概要

[参考生成] 以 <Video 1> 为基础生成一段连续、自然主义风格的真人实拍效果场景：<Picture 1> 中的女性走在领行代理所走的位置，<Picture 2> 中的男性沿后方代理的路线跟随。摄影机以参考视频中的方式观察同一庭院里的活动及其进展。

retention_analysis｜保留关系分析

<Subject 1>：使用 <Picture 1> 中女性的面部外貌、发型和绿色开衫。以 <Video 1> 中领行代理作为女性在画面中的位置、近似视觉身高、朝向、行走路线及时间节奏的依据。

<Subject 2>：使用 <Picture 2> 中男性的面部外貌、发型和深蓝色服装。以 <Video 1> 中跟随代理作为男性在画面中的位置、近似视觉身高、朝向、行走路线及时间节奏的依据。

<Video 1> 环境：把视频中可见的庭院布局、石板路、竹篱笆、桥、园林植物及其空间排列保留为场景参考。

<Video 1> 摄影：把参考镜头开始时的视点、透视关系、摄影机推进过程、人物相对位置以及结尾构图作为目标摄影方式保留。（原文 opening viewpoint 指镜头开始时的视点，并非“开门”。）

<Video 1> 动作：代理人物提供走位和尺度信息；生成人物自然的身体动作、交替迈步和手臂动作。

detailed_description｜详细镜头描述

[Shot 1] 庭院中的一段约 5.9 秒、不中断的单一镜头，依据 <Video 1>。从参考视频开头所示的庭院高位摄影机视角开始。沿参考视频中摄影机视点和构图的变化推进，保持相同的庭院标志物，并让两名行走者位于对应的画面位置。穿绿色开衫的女性是由前方领行灰色代理标示的前方行走者；穿深蓝色外套的男性是由后方跟随灰色代理标示的后方行走者。他们沿现有庭院小路行走，保持移动代理所暗示的前后关系、相对环境的尺度、方向和速度。两人以放松、自然的方式行走。最后以 <Video 1> 末段附近的摄影机视点以及庭院和人物构图结束。

overall_soundscape｜整体声景

安静的室外庭院环境声，以及自然的脚步声。

non_diegetic_music｜画外配乐

无（N/A）。

【审阅提示】以上是 C7 已执行英文提示词的中文对应，不是 C8 修改稿。原文没有要求“开门”。"""
p=RUN/'prompt_zh_review.txt'
p.write_text(chinese)
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];api=cfg['url'].rstrip('/')+'/api/tools'
def call(name,arg):
 r=s.post(api,json={'name':name,'input':arg},timeout=120);r.raise_for_status()
 j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error'))[:600])
 return j.get('result') or {}
a=call('canvas_get_state',{})
assert a.get('projectId')=='0IUCMQLGZknVwSKr2durI' and a.get('hasCanvas') and a.get('clientId')
nid='war105-s6-c7-20261121-translation-zh'
if nid not in {n['id'] for n in a['nodes']}:
 node={'type':'add_node','nodeType':'text','id':nid,'title':'C7｜实际英文提示词·中文逐段对照（未用于生成）','x':3550,'y':8700,'width':1800,'height':2150,'metadata':{'content':chinese,'fontSize':18,'issueId':'WAR-105','stageId':'S6-C7','status':'translation_only','sourceEnglishSha256':hashlib.sha256(english.encode()).hexdigest()}}
 call('canvas_apply_ops',{'ops':[node,{'type':'set_viewport','viewport':{'x':1470,'y':8620,'k':0.34}}]})
b=call('canvas_get_state',{})
assert nid in {n['id'] for n in b['nodes']}
receipt={'result':'PASS_READBACK','projectId':b['projectId'],'nodeId':nid,'before':len(a['nodes']),'after':len(b['nodes']),'englishSHA256':hashlib.sha256(english.encode()).hexdigest(),'translationSHA256':hashlib.sha256(chinese.encode()).hexdigest(),'GPU':'NOT_SUBMITTED'}
(RUN/'canvas_translation_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt,ensure_ascii=False))
