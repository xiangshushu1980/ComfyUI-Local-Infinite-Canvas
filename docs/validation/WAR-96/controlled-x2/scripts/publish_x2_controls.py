#!/usr/bin/env python3
"""WAR-96 X2: append-only control images + honest GPU-blocked status to Canvas.
No claim of Qwen generation. This script NEVER alters existing nodes.
"""
from pathlib import Path
from PIL import Image
import base64,hashlib,io,json,requests
R=Path(__file__).resolve().parents[1]
MAN=R/'canvas-publication-controls.json'
assert not MAN.exists(),'Refuse overwrite of an existing publication receipt'
REF=R/'references'
CHECK=R/'check_01'
assert json.loads((CHECK/'receipt.json').read_text())['status']=='checked'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];base=cfg['url'].rstrip('/')
def call(name,payload):
 r=s.post(base+'/api/tools',json={'name':name,'input':payload},timeout=55);r.raise_for_status()
 x=r.json()
 if not x.get('ok'):raise RuntimeError(f'{name}: {str(x.get("error"))[:250]}')
 return x['result']
health=s.get(base+'/health',timeout=10).json()
assert health.get('ok') and health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy'),health
before=call('canvas_get_state',{})
project='BjDW-xgNb_3E5WpH1QZj3'
assert before.get('projectId')==project and len(before['nodes'])>=31
old={n['id']:n for n in before['nodes']}
assert 'war96-x1-consistency-20261118-notes' in old
pre='war96-x2-controlled-20261119-'
assert not any(n.startswith(pre) for n in old)
files=[
 ('perspective-input','perspective-control.png','X2｜输入参考① 主透视（布局，不是美术）',8800,510,900,507),
 ('topdown-input','topdown-control.png','X2｜输入参考② 北上俯视（布局，不是美术）',9730,510,900,507),
 ('perspective-review','perspective-annotated-review.png','X2｜主透视·带说明核对',8800,1040,900,507),
 ('topdown-review','topdown-annotated-review.png','X2｜北墙长桌·东墙门俯视核对',9730,1040,900,507),
]
ops=[];imgs=[]
for key,name,title,x,y,w,h in files:
 p=REF/name
 assert p.is_file()
 with Image.open(p) as im:
  dims=im.size;f=io.BytesIO();im.convert('RGB').save(f,format='JPEG',quality=91,optimize=True);b=f.getvalue()
 assert len(b)<300000,(name,len(b))
 nid=pre+key
 ops.append({'type':'add_node','id':nid,'nodeType':'image','title':title,
  'position':{'x':x,'y':y},'width':w,'height':h,
  'metadata':{'content':'data:image/jpeg;base64,'+base64.b64encode(b).decode(),
    'mimeType':'image/jpeg','naturalWidth':dims[0],'naturalHeight':dims[1],'status':'success',
    'studyOnly':True,'formalApproval':False,'candidateVerdict':'CONTROL_REFERENCE_ONLY_QWEN_NOT_RUN',
    'war96Study':'X2-geometry-conditioned-Qwen-image-study',
    'source':'X1_CPU_HEURISTIC_FUSED_LAYOUT_NOT_BLENDER_Z_NOT_QWEN',
    'sourceFile':str(p.relative_to(R)),'sourcePngSha256':sha(p),
    'previewJpegSha256':hashlib.sha256(b).hexdigest()}})
 imgs.append({'id':nid,'file':str(p),'originalSha256':sha(p),'previewSha256':hashlib.sha256(b).hexdigest()})
notes=(
 'WAR-96 / X2｜受控 Qwen 场景生图（准备完成；GPU 阻塞）\\n'
 '已复用 X1 剧本融合版同一空间假设制作两种布局控制图：① 西南→东北的主透视 ② 北向上俯视。'
 '北墙长桌、东墙单门、桌面纸叠/蓝夹/唯一 K、椅/西墙柜和搁板的位置固定。'
 '从结构化 JSON 生成，5×4×2.8m 是实验假设，不是影像测量。\\n'
 'Qwen general 2.1 Turbo INT8 工作流检查通过：两个 LoadImage 分别接到 TextEncodeQwenImage21 '
 'images.image_1/image_2，1024×576、8 steps、seed 96111802。'
 '这只是工作流预检：模型可能把参考图的白模风格或俯视布局误读为最终风格，实际控制效果未验证。\\n'
 'GPU: 本轮 ComfyUI 空闲显存约 7.9GiB、Hive 租约 0、ComfyUI 队列 0；'
 '低于此前 Qwen A1 执行的保守 15GiB 门槛，未 acquire、未 POST /prompt、未有 X2 Qwen PNG。'
 '旧画布 B1、A1、X1 结果均保持不变。'
)
compare=(
 'X2 与 A1 的有效对照及待验条件\\n'
 'A1 自由生图：自然比例和家具美感较好，但门被识别为与桌同一后墙、K 不可辨。'
 'X2 控制图：布局语义明确，东墙门和北墙桌是已画出的输入位置，不等于模型输出成功。\\n'
 '尚未验证：Qwen 图中是否门桌分墙、K 真正可辨；纸/蓝夹/K 数量、位置、尺度、真实感；'
 '不能给 X2 视觉 PASS 或宣称优于 A1。\\n'
 '真实请求与预检：docs/validation/WAR-96/controlled-x2/request-x2.json 及 check_01/'
 '；授权的下一操作仅在 GPU 空闲≥15GiB、有效 Hive gpu:0 租约、ComfyUI 队列空时提交单张。'
)
# separate intentional notes from image descriptors
for ident,title,body,x,y,w,h in [
 ('notes','WAR-96｜X2 受控生成预检与资源阻塞',notes,8800,50,1820,425),
 ('comparison','WAR-96｜X2 对照边界与下一门控',compare,8800,1580,1820,330)
]:
 ops.append({'type':'add_node','id':pre+ident,'nodeType':'text','title':title,
  'position':{'x':x,'y':y},'width':w,'height':h,
  'metadata':{'content':body,'status':'success','fontSize':15,'studyOnly':True,
  'formalApproval':False,'war96Study':'X2-geometry-conditioned-Qwen-image-study',
  'candidateVerdict':'BLOCKED_GPU_QWEN_NOT_RUN'}})
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={n['id']:n for n in after['nodes']}
assert after['projectId']==project and after.get('clientId')==before.get('clientId')
assert len(new)==len(old)+len(ops)
assert len(after.get('connections',[]))==len(before.get('connections',[]))
for k,v in old.items():
 for field in ['type','title','position','metadata']:
  assert new[k][field]==v[field],(k,field)
assert all(x['id'] in new for x in ops)
call('canvas_set_viewport',{'viewport':{'x':-4050,'y':-20,'k':0.40}})
end=call('canvas_get_state',{})
assert len(end['nodes'])==len(new)
result={'status':'X2_CONTROLS_PUBLISHED_QWEN_NOT_GENERATED_GPU_BLOCK',
 'projectId':project,'oldCount':len(old),'newCount':len(new),'oldConnectionsPreserved':True,
 'oldNodesPreserved':True,'nodes':[x['id'] for x in ops],
 'images':imgs,'viewport':end.get('viewport'),'browserPixelsIndependentlyVerified':False,
 'claimBoundary':'Reference geometry is CPU heuristic; model generation NOT submitted.'}
MAN.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('X2_PUBLISH_OK',json.dumps({'old':len(old),'new':len(new),'images':len(imgs),'manifest_sha256':sha(MAN)}))
