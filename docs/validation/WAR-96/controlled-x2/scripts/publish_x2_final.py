#!/usr/bin/env python3
"""WAR-96 X2 actual Qwen result, A1 comparison, audit -> append native Canvas nodes."""
from pathlib import Path
import json,hashlib,base64,io,requests
from PIL import Image
R=Path(__file__).resolve().parents[1]
RUN=R/'native_run_01'
RESULT=json.loads((RUN/'result.json').read_text())
assert RESULT['status']=='ONE_QWEN_IMAGE_COMPLETED'
VIS=json.loads((R/'visual-review.json').read_text())
assert VIS['overall'].startswith('X2_CONTROLLED_SINGLE_IMAGE_VISIBLE_CONSTRAINTS_PASS')
TARGET=R/'canvas-publication-final.json'
assert not TARGET.exists(),'never overwrite published evidence'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token']
base=cfg['url'].rstrip('/')
def call(name,data):
 r=s.post(base+'/api/tools',json={'name':name,'input':data},timeout=60);r.raise_for_status()
 j=r.json()
 if not j.get('ok'):raise RuntimeError(name+' '+str(j.get('error'))[:250])
 return j['result']
health=s.get(base+'/health',timeout=10).json()
assert health.get('ok') and health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy')
before=call('canvas_get_state',{})
project='BjDW-xgNb_3E5WpH1QZj3'
assert before.get('projectId')==project and len(before['nodes'])>=37
old={n['id']:n for n in before['nodes']}
assert 'war96-x2-controlled-20261119-topdown-input' in old
pre='war96-x2-result-20261119-'
assert not any(k.startswith(pre) for k in old)
ops=[];images=[]
for name,path,title,x,y,w,h in [
 ('output',RUN/'output-00.png','X2｜真实 Qwen 场景生图·北桌东门/K可辨',10800,450,1030,620),
 ('comparison',R/'comparison-a1-x2.png','X2｜A1 自由生图 vs X2 双参考受控生图',10800,1120,1780,605)
]:
 assert path.exists()
 with Image.open(path) as im:
  size=im.size;b=io.BytesIO();im.convert('RGB').save(b,'JPEG',quality=88,optimize=True);jpg=b.getvalue()
 assert len(jpg)<350000
 nid=pre+name
 ops.append({'type':'add_node','id':nid,'nodeType':'image','title':title,
  'position':{'x':x,'y':y},'width':w,'height':h,'metadata':{
   'content':'data:image/jpeg;base64,'+base64.b64encode(jpg).decode(),
   'status':'success','mimeType':'image/jpeg','naturalWidth':size[0],'naturalHeight':size[1],
   'sourcePngSha256':sha(path),'previewJpegSha256':hashlib.sha256(jpg).hexdigest(),
   'sourcePngPath':str(path.relative_to(R)),'formalApproval':False,'studyOnly':True,
   'war96Study':'X2-controlled-Qwen-real-generation',
   'candidateVerdict':'VISUAL_CONSTRAINTS_PASS_USER_REVIEW_PENDING_NOT_3D_TRUTH'}})
 images.append({'id':nid,'path':str(path),'pngSha256':sha(path),
                'previewJpegSha256':hashlib.sha256(jpg).hexdigest()})
summary=(
 'WAR-96 X2 / 真实 Qwen 场景生成｜单图可见硬约束：有限 PASS\\n'
 '输入：X1 融合脚本布局→两张同源 CPU 参考图（主透视＋北上俯视）；Qwen 2.1 Turbo INT8，'
 '1024×576、8 步、seed 96111802。原生 ComfyUI 有效 Hive 租约下仅 POST /prompt 一次并成功下载 PNG，租约已释放。\\n'
 '图中所见：北面远墙一张长桌，东面与后墙正交的右侧墙上唯一门；桌面白纸一叠、'
 '蓝色扁平文件夹一个、明显银色钥匙一个，椅在桌前，西边低柜与高搁架，房门至桌前可见空地。\\n'
 '不把“北/东”说成独立图片测得绝对罗盘方向：方向来自已标注控制图。'
 '视觉上是不同墙面，强于 A1 的门桌同墙。钥匙明显可辨，但略被放大；蓝色物件具体材质/身份仍依赖上下文。'
 '家具视觉更规整，略带 CG/灰盒形体风格；不是自动通过美学。\\n'
 '结果分层：Qwen 单图可见关系 PASS；隐藏面/米制/材质细节/Blender 多视一致性 UNKNOWN；用户尚未批准。'
)
method=(
 'X2 结果证据与 A1 对照边界\\n'
 'A1 2026-11-18 同 seed 自由生图：比例与照片感较自然，但门像在桌后同一墙、K不可辨。'
 'X2 使用两张位置控制图后，东墙门/北墙桌的视觉关系更清晰、K 作为唯一钥匙可见。'
 '这里 prompt 同时有变化，不能把全部改善归因于图像 reference，且只测试一次。\\n'
 '前期 workflow.py wrapper 因无真实 Codex host conversation ID 在 POST 前退出，保留失败记录；'
 '后来直接通过原生 ComfyUI /upload/image 和 /prompt 完成，不伪造 Codex ID。'
 'GPU 从缓存约 7.9GiB 经官方 /free 空闲卸载恢复超过 15GiB，再由真实 Hive 租约控制，'
 '两次自有租约均已释放。\\n'
 '证据：docs/validation/WAR-96/controlled-x2/README.md、native_run_01/、'
 'visual-review.json、model-weights.sha256、canvas-publication-final.json。'
)
for name,title,body,x,y,w,h in [
 ('summary','X2｜真实生成结果与有限视觉验收',summary,10800,50,1770,350),
 ('method','X2｜方法、SHA、失败路径与 A1 比较',method,11860,450,720,615)
]:
 ops.append({'type':'add_node','id':pre+name,'nodeType':'text','title':title,
     'position':{'x':x,'y':y},'width':w,'height':h,
     'metadata':{'content':body,'fontSize':15,'status':'success','formalApproval':False,
      'studyOnly':True,'war96Study':'X2-controlled-Qwen-real-generation',
      'candidateVerdict':'VISUAL_CONSTRAINTS_PASS_USER_REVIEW_PENDING_NOT_3D_TRUTH'}})
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={n['id']:n for n in after['nodes']}
assert after.get('projectId')==project and after.get('clientId')==before.get('clientId')
assert len(new)==len(old)+len(ops)
assert len(after.get('connections',[]))==len(before.get('connections',[]))
for ident,oldnode in old.items():
 for field in ['type','title','position','metadata']:
  assert new[ident][field]==oldnode[field],(ident,field)
for op in ops:assert op['id'] in new
call('canvas_set_viewport',{'viewport':{'x':-5150,'y':-15,'k':0.42}})
final=call('canvas_get_state',{})
assert len(final['nodes'])==len(new)
record={'status':'X2_NATIVE_QWEN_RESULT_PUBLISHED','projectId':project,
 'beforeNodes':len(old),'afterNodes':len(new),'oldNodesPreserved':True,
 'oldConnectionsPreserved':True,'imageNodes':images,
 'newNodeIds':[op['id'] for op in ops],'viewport':final.get('viewport'),
 'browserPixelReadbackVerified':False,'userVisualApproval':False,
 'resultSha256':RESULT['sha256'],
 'statusBoundary':'One Qwen image generated, visible relations checked; no validated 3D reconstruction or user director approval'}
TARGET.write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
print('WAR96_X2_FINAL_CANVAS_OK',json.dumps({'old':len(old),'new':len(new),'imageSha256':RESULT['sha256'],'manifestSha256':sha(TARGET)},ensure_ascii=False))