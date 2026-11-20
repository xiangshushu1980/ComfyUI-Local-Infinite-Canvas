#!/usr/bin/env python3
"""WAR-101: publish frozen CPU evidence in an independent canvas via the official Agent API."""
import base64,hashlib,io,json,time
from pathlib import Path
from datetime import datetime,timezone
import requests
from PIL import Image
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
W101=ROOT/'docs/validation/WAR-101'
SOURCE=ROOT/'docs/validation/WAR-96/experiment-012-dining-props'
PROJECT='coD6mFizSohl4Bl0sx_mm'
PRE='war101-20261120'
CFG=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
S=requests.Session()
S.headers['x-canvas-agent-token']=CFG['token']
URL=CFG['url'].rstrip('/')
now=lambda:datetime.now(timezone.utc).isoformat()
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(name,obj):
 p=HERE/name
 assert not p.exists(), 'Refuse overwrite: '+str(p)
 p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def api(name,payload):
 r=S.post(URL+'/api/tools',json={'name':name,'input':payload},timeout=110)
 r.raise_for_status();response=r.json()
 if not response.get('ok'):raise RuntimeError(str(response.get('error'))[:300])
 return response.get('result') or {}
def state():
 x=api('canvas_get_state',{})
 assert x.get('projectId')==PROJECT, 'wrong active project'
 return x
def base(stage,**kw):
 return {'issueId':'WAR-101','experimentKey':'WAR-101-DA3-CAST-LOCAL',
 'studyOnly':True,'formalApproval':False,'stageId':stage,**kw}
def markdown(node,title,body,x,w=1050):
 return {'type':'add_node','id':node,'nodeType':'text','title':title,
  'x':x,'y':0,'width':w,'height':1450,
  'metadata':base('overview' if node.endswith('main') else 'conclusion',content=body,fontSize=17)}
def image_node(node,title,path,x,y,stage):
 assert path.exists(),str(path)
 pic=Image.open(path).convert('RGB');pic.thumbnail((1280,820),Image.Resampling.LANCZOS)
 buf=io.BytesIO();pic.save(buf,'JPEG',quality=76,optimize=True)
 raw=buf.getvalue()
 return {'type':'add_node','id':node,'nodeType':'image','title':title,
  'x':x,'y':y,'width':930,'height':570,
  'metadata':base(stage,content='data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
    mimeType='image/jpeg',naturalWidth=pic.width,naturalHeight=pic.height,
    sourcePath=str(path.relative_to(ROOT)),sourceSha256=sha(path),
    previewSha256=hashlib.sha256(raw).hexdigest(),status='success')}
intro="""# WAR-101 · 单图到可编辑 3D 场景
## CAST 思路验证 · 独立研究画布

**目前尚未运行 CAST 官方模型。**
此前只借鉴了实例/局部几何/位姿配准与原视角反馈的部分思路；官方 ObjectGen、AlignGen 未部署，也没有正式 CAST 矫正结果。

## 当前可确认
- DA3 的可见顶点、相机相对信息及地面约束可用于局部椅背定位。
- 三轮几何测试没有恢复可信的完整椅子。原图中的座面与简模仍明显错位。
- 第四轮 OpenCV GrabCut 把桌下阴影错当椅子；同色木质物体仍不能自动分成独立实例。
- 原图可确证三把椅子；不能把第四把剧情要求当作原图观测。

## 左到右审阅步骤
S0｜冻结餐厅源图 + DA3 深度与置信。
S1｜原 ROI 的椅子点云叠图 → 收窄人工部件 mask。
S2｜简模 A（几何初始化）对比 B（三锚点优化）；**A 不是原 Agent 的白模基线**。
S3｜座面平面不一致检查 + GrabCut 扩张失败。
S4｜局限和下一步的语义实例分割研究。

**所有阶段都是已有本地实验的证据展示**，不代表新生成了 Qwen、DA3、3D 资产或 CAST 推理结果。

## 实验边界
- CPU、本地资料，只读复用 WAR-96 012 的冻结图和 DA3。
- 不修改 WAR-96/016、不运行 GPU 或云端生成。
- 数据、参数、失败和脚本的唯一权威正文在 Eric 的 docs/validation/WAR-101。
- Linear：WAR-101，状态 In Progress。

审阅重点：看红色代理椅背与青色座面的源图偏差，尤其座面，以及 GrabCut 绿色误扩张区。"""
summary="""# WAR-101 · 数值与下一步

## DA3 几何内部试验
- 前左椅 ROI：2960 → **2807 个候选点**（不能证明准确率提升）。
- 背柱方向与地面法线绝对点积：**0.989 / 0.993**。
- 座面法线与地面仅 **0.759**，平面仍不可靠。
- 水平带内点：**304 / 1182 = 25.7%**。
- 三局部锚点 A→B RMSE：**0.02101 → 0.01812** DA3 相对单位。
- 座面局部投影偏差：**85.2 → 79.7 px**，仍明显失配。

## GrabCut 失败
- 手工种子 16886 px，输出 53213 px。
- 新增 36523 px 很多落在桌下阴影/空隙。
- 座面法线一致性几乎完全未改善。

**尚未通过：** 完整椅子自动配准、真实米制、与原 Agent 的同相机 A/B、Blender 可编辑重开，CAST 正式矫正。

## 下一步执行目标
1. 盘点 Eric 已存在的语义分割模型 / 权重；优先本地 CPU，不额外做 GPU 模型推理。
2. 选择能独立隔开椅子与桌面/空隙的 mask，保留遮挡未知区域。
3. 使用可靠 2D mask + DA3 可见深度/支持关系对同一简模配准，并做源图同机位评价。
4. 若座面依旧不可信，研究 CAST 式 ObjectGen 形态先验 / AlignGen 对齐，不假装已安装官方 CAST。

## Eric 权威实验
- docs/validation/WAR-101/da3-chair-mask-pose-cpu-20261120/README.md
- docs/validation/WAR-101/da3-grabcut-mask-cpu-20261120/README.md
- docs/study/rodin-worldgen-cast-scene-reconstruction.md

请在本画布直接指出要对照的节点；后续每次修正保留输入、失败、参数、版本和耗时。"""
main_id=PRE+'-main';end_id=PRE+'-conclusion'
items=[
 ('source','S0｜源图（原图3椅）',SOURCE/'qwen_source.png',1190,0,'S0_input'),
 ('depth','S0｜DA3 深度',SOURCE/'da3_run_01/depth.png',2240,0,'S0_da3'),
 ('confidence','S0｜DA3 置信',SOURCE/'da3_run_01/confidence.png',2240,665,'S0_da3'),
 ('multi','S1｜第二轮候选局部点',W101/'da3-local-chair-extension-20261120/multi-part-visible-geometry-overlay.png',3290,0,'S1_coarse_mask'),
 ('refined','S1｜第三轮收窄可见点',W101/'da3-chair-mask-pose-cpu-20261120/refined-core-mask-overlay.png',3290,665,'S1_tighter_mask'),
 ('A','S2/A｜椅背初始化（非原Agent）',W101/'da3-chair-mask-pose-cpu-20261120/A-rail-init-proxy-source-view-overlay.png',4340,0,'S2_initial_proxy'),
 ('B','S2/B｜优化后座面仍偏差',W101/'da3-chair-mask-pose-cpu-20261120/B-geometry-fit-proxy-source-view-overlay.png',4340,665,'S2_opt_proxy'),
 ('seat','S3｜座面点几何不一致',W101/'da3-chair-mask-pose-cpu-20261120/seat-plane-slice-overlay.png',5390,0,'S3_seat_fail'),
 ('grabcut','S3｜GrabCut 误选桌下阴影',W101/'da3-grabcut-mask-cpu-20261120/grabcut-chair-overlay.png',5390,665,'S3_mask_fail'),
]
def build():
 ops=[markdown(main_id,'WAR-101｜研究主 Markdown',intro,0,1090)]
 ops += [image_node(PRE+'-'+name,title,path,x,y,stage) for name,title,path,x,y,stage in items]
 ops.append(markdown(end_id,'WAR-101｜阶段结论 Markdown',summary,6470,1160))
 return ops
def main():
 initial=state()
 assert len(initial.get('nodes',[]))==len(initial.get('connections',[]))==0
 assert sha(SOURCE/'qwen_source.png')=='88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28'
 ops=build()
 save('intent.json',{'createdUtc':now(),'projectId':PROJECT,'originalTitle':initial.get('title'),
   'nodeIds':[x['id'] for x in ops],'status':'BEFORE_WRITE'})
 stages=[
  ops[:4]+[{'type':'update_node','id':main_id,'patch':{'type':'markdown:doc'}}],
  ops[4:8],
  ops[8:]+[{'type':'update_node','id':end_id,'patch':{'type':'markdown:doc'}}],
  [{'type':'connect_nodes','fromNodeId':PRE+'-'+a,'toNodeId':PRE+'-'+b} for a,b in
   [('source','depth'),('depth','multi'),('multi','refined'),('refined','A'),('A','B'),('refined','seat'),('refined','grabcut')]],
 ]
 for i,batch in enumerate(stages,1):
  tic=time.perf_counter()
  assert state().get('projectId')==PROJECT
  api('canvas_apply_ops',{'ops':batch})
  after=state()
  target=len([v for previous in stages[:i] for v in previous if v['type']=='add_node'])
  assert len(after.get('nodes',[]))==target, 'node count mismatch at stage '+str(i)
  receipt={'stage':i,'utc':now(),'wallSec':round(time.perf_counter()-tic,2),'nodes':target,
            'connections':len(after.get('connections',[]))}
  save('stage-%d.json'%i,receipt)
  print('STAGE',json.dumps(receipt,ensure_ascii=False),flush=True)
 final=state()
 assert len(final['nodes'])==11 and len(final['connections'])==7
 names={n['id']:n['type'] for n in final['nodes']}
 assert names[main_id]==names[end_id]=='markdown:doc'
 save('result.json',{'status':'PUBLISHED_AND_READ_BACK','projectId':PROJECT,
   'title':final.get('title'),'nodeCount':len(final['nodes']),
   'connectionCount':len(final['connections']),
   'url':'http://canvas.localhost/canvas/'+PROJECT,
   'finishedUtc':now(),'notes':'Pixel-level browser render not independently screenshot tested; project persistence not independently refresh tested'})
 print('SUCCESS',PROJECT,len(final['nodes']),flush=True)
if __name__=='__main__':main()
