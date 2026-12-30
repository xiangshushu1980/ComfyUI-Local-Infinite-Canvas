#!/usr/bin/env python3
"""WAR-101 S15/S16 dedicated fresh-browser-canvas chapter publisher.
DO NOT run until a NEW browser canvas has been created/connected by user and
its exact projectId is read back. Reject old shared Canvas and any nonempty
canvas. Never use browser IndexedDB writes, restart services, or bypass WAR-98.
"""
import argparse,base64,hashlib,io,json,time
from pathlib import Path
from PIL import Image
import requests
DIR=Path(__file__).resolve().parent
S15=DIR.parent/'cast-real-image-cpu-s15-20261120'
ROOT=DIR.parents[3]
OLD_CANVAS='coD6mFizSohl4Bl0sx_mm'
PRE='war101-cast-chapter-s15s16'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--project-id',required=True,help='Fresh browser-created project ID, confirmed by canvas_get_state')
 args=ap.parse_args()
 want=args.project_id.strip()
 assert want and want!=OLD_CANVAS
 cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
 sess=requests.Session()
 sess.headers['x-canvas-agent-token']=cfg['token']
 base=cfg['url'].rstrip('/')
 def call(name,payload):
  r=sess.post(base+'/api/tools',json={'name':name,'input':payload},timeout=45)
  r.raise_for_status()
  data=r.json()
  if not data.get('ok'):raise RuntimeError(str(data.get('error',''))[:180])
  return data.get('result') or {}
 def state():
  data=call('canvas_get_state',{})
  if data.get('projectId')!=want:raise RuntimeError('Active Canvas project mismatch, refusing write')
  return data
 origin=state()
 if len(origin.get('nodes',[])) or len(origin.get('connections',[])):
  raise RuntimeError('New chapter target must be blank; no existing nodes will be modified')
 def common(section,extra=None):
  return dict(issueId='WAR-101',section=section,
    studyOnly=True,source='Eric S15/S16 frozen evidence',
    **(extra or {}))
 def textnode(key,title,content,x):
  return dict(type='add_node',id=PRE+'-'+key,nodeType='text',
   title=title,x=x,y=0,width=1700,height=1220,
   metadata=common(key,dict(content=content,fontSize=17)))
 def image(key,title,path,x):
  assert path.is_file()
  img=Image.open(path).convert('RGB');img.thumbnail((1600,1100),Image.Resampling.LANCZOS)
  buf=io.BytesIO();img.save(buf,format='JPEG',quality=80,optimize=True)
  return dict(type='add_node',id=PRE+'-'+key,nodeType='image',title=title,
   x=x,y=0,width=1700,height=1250,metadata=common(key,dict(
    content='data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode(),
    mimeType='image/jpeg',naturalWidth=img.width,naturalHeight=img.height,
    sourcePath=str(path.relative_to(ROOT)),
    sourceSha256=sha(path),status='success')))
 intro="""# WAR-101｜新篇章：S15–S16 从单椅走向三椅一桌

**源图**：WAR-96 012 Qwen 餐厅 1024×576，S7 YOLO11m 冻结 3 chair + 1 dining_table。
**相机**：使用 S9 DA3 的自估计共享 K；并非已标定真实摄影机。
**形状**：S14/S15 现成可编辑 Blender Mesh 候选；背面、米制与真实方向仍是假设。

S15：前左椅固定白模 IoU .831 → 完整竖条椅背 .865。
S16：同一相机下继续拟合另两把椅子和桌面，不添加第四椅。
单图 IoU 只表示与同源 YOLO 模型 Mask 一致性，**不代表真实 3D GT**。
"""
 summary=DIR.joinpath('new_canvas_chapter.md').read_text()
 nodes=[
  textnode('intro','S15–S16｜输入与研究目标',intro,-100),
  image('s15-one-chair','S15｜单椅：4 个互斥完整 Mesh 候选',S15/'review_real_qwen_blender_candidates.png',1800),
  image('s16-overview','S16｜原图 / YOLO / 独立白模 / 联合遮挡六宫格',DIR/'chapter_s16_six_panel_review.png',3700),
  image('s16-joint','S16｜3 椅 1 桌 Blender 联合源机位',DIR/'blender_joint_3chairs_1table.png',5600),
  image('s16-side','S16｜3 椅 1 桌 Blender 侧视（假设场景）',DIR/'blender_joint_side_view.png',7500),
  textnode('review','S16｜量化数据、风险与下一阶段',summary,9400)]
 ids=[a['id'] for a in nodes]
 receipt=dict(status='BEFORE_WRITE',projectId=want,expectedNodes=0,
  nodeIds=ids,newProjectLink='http://canvas.localhost/canvas/'+want,
  sourceSha256={n['id']:n['metadata'].get('sourceSha256') for n in nodes if n['nodeType']=='image'})
 (DIR/'new_canvas_publish_intent.json').write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n')
 assert len(state().get('nodes',[]))==0
 start=time.perf_counter()
 call('canvas_apply_ops',{'ops':nodes+[
  dict(type='update_node',id=PRE+'-'+n,patch={'type':'markdown:doc'})
  for n in ('intro','review')]})
 read=state();seen={n['id'] for n in read.get('nodes',[])}
 if not all(i in seen for i in ids):raise RuntimeError('Partial operation; do not retry blindly')
 links=[(a,b) for a,b in zip(ids,ids[1:])]
 call('canvas_apply_ops',{'ops':[
  dict(type='connect_nodes',fromNodeId=a,toNodeId=b) for a,b in links]})
 final=state()
 assert all(i in {n['id'] for n in final.get('nodes',[])} for i in ids)
 rec=dict(status='PUBLISHED_READBACK_PASS',projectId=want,
  url='http://canvas.localhost/canvas/'+want,nodesAdded=len(nodes),
  linksAdded=len(links),totalNodes=len(final.get('nodes',[])),
  totalLinks=len(final.get('connections',[])),
  elapsedSeconds=round(time.perf_counter()-start,2))
 (DIR/'new_canvas_publish_receipt.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False)+'\n')
 print('CHAPTER_PUBLISHED',json.dumps(rec,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
