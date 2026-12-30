#!/usr/bin/env python3
"""Add-only S15 frozen CPU evidence to EXISTING WAR-101 Canvas project via Agent API.
No browser automation, no service restart, no deletion/update of existing nodes.
"""
import base64,hashlib,io,json,time
from pathlib import Path
from PIL import Image
import requests
P=Path(__file__).resolve().parent
ROOT=P.parents[3]
PROJECT='coD6mFizSohl4Bl0sx_mm'
PRE='war101-20261120-s15'
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
session=requests.Session();session.headers['x-canvas-agent-token']=cfg['token']
URL=cfg['url'].rstrip('/')
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def api(name,input):
 r=session.post(URL+'/api/tools',json={'name':name,'input':input},timeout=60)
 r.raise_for_status()
 payload=r.json()
 if not payload.get('ok'):raise RuntimeError(str(payload.get('error',''))[:220])
 return payload.get('result') or {}
def state():
 s=api('canvas_get_state',{})
 if s.get('projectId')!=PROJECT:
  raise RuntimeError('Active Canvas is NOT WAR-101 study project; no write')
 return s
def meta(stage,**kw):
 return dict(issueId='WAR-101',stageId='S15_'+stage,source='Eric frozen research',
  experimentKey='WAR101-S15-REAL-QWEN-CAST-INSPIRED',studyOnly=True,**kw)
def text_node(name,title,content,x):
 return dict(type='add_node',id=PRE+'-'+name,nodeType='text',
  title=title,x=x,y=-540,width=1550,height=1230,metadata=meta(name,content=content,fontSize=17))
def image_node(name,title,file,x):
 p=P/file;assert p.is_file(),file
 pic=Image.open(p).convert('RGB');pic.thumbnail((1500,900),Image.Resampling.LANCZOS)
 buffer=io.BytesIO();pic.save(buffer,format='JPEG',quality=79,optimize=True)
 encoded=buffer.getvalue()
 return dict(type='add_node',id=PRE+'-'+name,nodeType='image',title=title,
  x=x,y=-540,width=1600,height=1050,metadata=meta(name,
   content='data:image/jpeg;base64,'+base64.b64encode(encoded).decode(),
   mimeType='image/jpeg',naturalWidth=pic.width,naturalHeight=pic.height,
   sourcePath=str(p.relative_to(ROOT)),sourceSha256=sha(p),
   previewSha256=hashlib.sha256(encoded).hexdigest(),status='success'))
r=json.loads((P/'blender_render_comparison.json').read_text())
zb=json.loads((P/'zbuffer_result.json').read_text())
IMPROVEMENT=r['results']['slats']['blender_render_native_iou']-r['results']['S9_original_proxy']['blender_render_native_iou']
INTRO="""# WAR-101 · S15：真实 Qwen 图的对象级候选匹配

## S15a：修正遮挡评价
**真实 Blender Mesh + Cycles CPU → 独立 CPU triangle Z-buffer**
本轮重投影 IoU 五组 0.957/0.959/0.922/0.967/0.972。
这是已知合成 Mesh 的自洽检验，**不是重建准确率**。

## S15b：接触冻结 Qwen 餐厅参考图
输入为 WAR-96 012 Qwen 1024×576 图；
复用 WAR-101 S7 冻结 YOLO11m（3 把可信椅子 + 1 张桌子）、S9 DA3 自估计相机。

本轮只重建尝试**前左椅**：4 套不同 Mesh/位姿假设，**不是新发现或新建四把椅子**。

## 看图顺序
1. S15 输入与 Blender 4 套候选同图对比。
2. 真实源图/YOLO Mask/最佳候选/背面侧视。
3. S14→S15 深度缓冲五案例校验。
4. 当前能证明什么、还不能证明什么。

所有 Qwen 图与 YOLO/DA3 原始文件**只读**；没有重跑推理，没有调用 GPU、云端，也没有修改 Canvas 生产代码。
"""
SUMMARY=f"""# S15 · 关键数据与未解边界

## Blender 实际原分辨率结果 (1024×576)
- **S9 固定旧白模**：{r['results']['S9_original_proxy']['blender_render_native_iou']:.3f}
- **完整竖条椅背候选**：{r['results']['slats']['blender_render_native_iou']:.3f}
- **完整面板椅背候选**：{r['results']['panel']['blender_render_native_iou']:.3f}
- **低椅背候选**：{r['results']['low']['blender_render_native_iou']:.3f}
- 本轮同法对比最佳 vs S9：**+{IMPROVEMENT:.3f} IoU**。

**判定：** 改善了既有 YOLO Mask 的原机位 2D 轮廓匹配；
**没有**独立真实 3D GT、标定相机焦距、背面真实 Mesh 或绝对尺度。

## 编辑性证据
`S15_4_candidate_poses_editable.blend` 保存 S9 / slats / panel / low 四套候选。
第二个 Blender 后台 CPU 进程成功重开；默认只有 **slats 12 个 Mesh**可见，其余隐藏，是同一把椅子的四种备选，不是四把椅子。

## 风险
- 使用 S7 模型 Mask 进行拟合和评价，分数不是独立人工真值。
- 相机 K 来自 DA3 单图自估计；错误 FOV 可由 scale/pose 代偿。
- 真实参考图桌椅遮挡不可由语义 Mask 唯一恢复深度关系。
- CAST 官方 ObjectGen/AlignGen 仍无正式权重运行证据。
- Blender 的源图渲染含真实三角 Mesh，但隐藏面属于形状先验。

## 权威文件
Eric:
`docs/validation/WAR-101/cast-real-image-cpu-s15-20261120/README.md`

下一步：尝试不同形状的独立视觉证据、改善对象遮挡模型与相机不确定性；P3 物理/SDF 后置。
"""
def main():
 first=state()
 nodes=[
 text_node('overview','S15｜研究输入、方法与边界',INTRO,60700),
 image_node('four-meshes','S15｜同一 Qwen 参考图：四种实际 Blender CPU Mesh 候选','review_real_qwen_blender_candidates.png',62500),
 image_node('best-side','S15｜原图 / YOLO Mask / 最佳 Mesh 同机位 / 侧视','review_real_source_target_mesh_side.png',64300),
 image_node('depth-gate','S15｜修正 Z-buffer：五个已知 Blender GT 检验','review_zbuffer_blender_five_cases.png',66100),
 text_node('conclusion','S15｜数值结论、未证明内容与下阶段',SUMMARY,67900)]
 before={x['id'] for x in first['nodes']}
 assert not before.intersection(n['id'] for n in nodes),'S15 duplicate/partial nodes exist: do not overwrite'
 plan=dict(status='BEFORE_WRITE',projectId=PROJECT,beforeNodes=len(first['nodes']),
  beforeConnections=len(first.get('connections',[])),nodeIds=[n['id'] for n in nodes])
 (P/'canvas-intent.json').write_text(json.dumps(plan,indent=2,ensure_ascii=False)+'\n')
 assert state()['projectId']==PROJECT
 start=time.perf_counter()
 api('canvas_apply_ops',dict(ops=nodes+[
  dict(type='update_node',id=PRE+'-'+k,patch=dict(type='markdown:doc'))
     for k in ('overview','conclusion')]))
 after=state()
 byid={n['id']:n for n in after['nodes']}
 assert all(n['id'] in byid for n in nodes)
 assert byid[PRE+'-overview']['type']==byid[PRE+'-conclusion']['type']=='markdown:doc'
 pairs=list(zip([n['id'] for n in nodes],[n['id'] for n in nodes][1:]))
 assert state()['projectId']==PROJECT
 api('canvas_apply_ops',dict(ops=[dict(type='connect_nodes',
       fromNodeId=a,toNodeId=b) for a,b in pairs]))
 final=state()
 ids={n['id'] for n in final['nodes']}
 assert all(n['id'] in ids for n in nodes)
 receipt=dict(status='API_PUBLISHED_AND_READBACK',projectId=PROJECT,
  url='http://canvas.localhost/canvas/'+PROJECT,
  addedNodes=len(nodes),addedConnections=len(pairs),
  nodesAfter=len(final['nodes']),connectionsAfter=len(final.get('connections',[])),
  elapsedSeconds=round(time.perf_counter()-start,2),
  verification='Canvas Agent API state readback; not independent browser pixel screenshot')
 (P/'canvas-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
 print('S15_CANVAS_PUBLISHED',json.dumps(receipt,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
