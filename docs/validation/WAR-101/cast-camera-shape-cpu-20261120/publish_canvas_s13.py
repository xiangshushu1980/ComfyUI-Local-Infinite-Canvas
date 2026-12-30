#!/usr/bin/env python3
"""Add S13 synthetic CPU evidence to the already-selected WAR-101 Canvas project.
Uses official Canvas Agent API, add-only; never replaces/renames existing nodes.
"""
import base64, hashlib, io, json, time
from pathlib import Path
from datetime import datetime, timezone
import requests
from PIL import Image
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
PROJECT='coD6mFizSohl4Bl0sx_mm'
PREFIX='war101-20261120-s13'
CFG=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=CFG['url'].rstrip('/')
S=requests.Session()
S.headers['x-canvas-agent-token']=CFG['token']
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def api(name, payload):
    r=S.post(URL+'/api/tools',json={'name':name,'input':payload},timeout=110)
    r.raise_for_status()
    j=r.json()
    if not j.get('ok'):raise RuntimeError(str(j.get('error'))[:400])
    return j.get('result') or {}
def state():
    s=api('canvas_get_state',{})
    if s.get('projectId')!=PROJECT:raise RuntimeError('Do not modify another active Canvas project')
    return s
def meta(stage, **kw):
    return dict(issueId='WAR-101',stageId='S13_'+stage,experimentKey='WAR-101-CAST-CAMERA-SHAPE-SYNTHETIC-CPU',
                studyOnly=True,synthetic=True,noGpu=True,**kw)
def md(node,title,body,x,height=920):
    return dict(type='add_node',id=PREFIX+'-'+node,nodeType='text',title=title,
        x=x,y=140,width=1180,height=height,metadata=meta(node,content=body,fontSize=17))
def img(node,title,file,x,width=1250,height=480):
    path=HERE/file
    assert path.exists()
    pic=Image.open(path).convert('RGB')
    pic.thumbnail((1800,900),Image.Resampling.LANCZOS)
    b=io.BytesIO();pic.save(b,format='JPEG',quality=85,optimize=True)
    raw=b.getvalue()
    return dict(type='add_node',id=PREFIX+'-'+node,nodeType='image',title=title,
        x=x,y=140,width=width,height=height,
        metadata=meta(node,content='data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
            mimeType='image/jpeg',naturalWidth=pic.width,naturalHeight=pic.height,
            sourcePath=str(path.relative_to(ROOT)),sourceSha256=sha(path),
            previewSha256=hashlib.sha256(raw).hexdigest(),status='success'))
INTRO="""# WAR-101 · CAST 思想试验 S13
## CPU 合成相机 × 形状/位姿

**非 CAST 官方模型 / 非 Blender 渲染。** 实际使用 Python numpy + Pillow 自制盒体椅子和桌子遮挡，独立相机真值：FOV 58°、pose yaw 30°。

这轮只回答：
1. 错误 FOV 会否影响可见轮廓？
2. 位置与尺度是否可以掩盖错误的 FOV？
3. 更换 Mesh 形状候选是否比死守错误白模更有效？

**阅图图例**：绿=目标与拟合重叠；红=目标漏拟合；蓝=预测多出。所有图在同一程序生成的相机下比较。完整脚本、CPU 时间、真值、失败和 SHA 在 Eric `docs/validation/WAR-101/cast-camera-shape-cpu-20261120/README.md`。

S6–S12 全部封存，不用这轮数据宣称真实单图 3D 重建成功。"""
CONCLUSION="""# S13｜关键结论

### P0：FOV 错误确实造成严重偏差
同一 Mesh/pose，FOV=58° 真值 IoU=1.00；改成 46° 后降至 0.292。允许优化位姿后可回升至 0.839，但 z 偏差 0.57、scale 偏差 0.152（**合成单位**）。

### P2：多形状候选优于错误固定白模
公平同起点 4 层局部优化：
- 错误 `panel` 保持不变：IoU **0.790**
- 多候选选择并重新配准：IoU **0.930**
- 已知真 Mesh 单次配准：IoU **0.930**

**已证实：** 形状库是必要的工程条件之一。
**未证实：** 交替循环本身优于先拿到正确 Mesh，及任何真实场景恢复/CAST 官方模型效果。

计算：1,183 次纯 CPU 目标评价约 0.87 秒，**不是端到端生成耗时**。

**后续 Gate：** Blender 实 Mesh 的 CPU 已知相机 GT → 冻结真实参考图 2D 同图验证 → 再决定是否写生产原型。当前没有 GPU、云调用、生产代码修改。"""
def main():
    old=state()
    existing={n['id'] for n in old.get('nodes',[])}
    nodes=[
        md('overview','S13｜CAST 思想：合成 CPU 验证',INTRO,47000),
        img('synthetic-source','S13｜程序化真值图 + 前景遮挡','01_synthetic_reference.png',48290,1000,700),
        img('fov-sweep','S13/P0｜FOV 46°→70° 五组同几何对照','05_fov_contact_sheet.png',49470,1410,620),
        img('shapes','S13/P2｜正确椅背 vs 错误形状','06_shape_contact_sheet.png',51040,1330,620),
        img('fit-compare','S13/P2｜错误 K/固定形状/候选替换','07_fit_contact_sheet.png',52500,1410,620),
        md('conclusion','S13｜数值、边界和下一关',CONCLUSION,54080,height=1080),
    ]
    assert not existing.intersection(n['id'] for n in nodes),'S13 nodes already present: abort to avoid duplicate'
    plan={'issue':'WAR-101','projectId':PROJECT,'beforeNodes':len(existing),
          'beforeConnections':len(old.get('connections',[])),
          'nodeIds':[n['id'] for n in nodes],
          'createdUtc':datetime.now(timezone.utc).isoformat(),'status':'PENDING'}
    (HERE/'canvas-intent.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2))
    # Confirm same target just before addition, without enforcing a global node-count lock.
    now=state()
    assert {n['id'] for n in now.get('nodes',[])}.isdisjoint(plan['nodeIds'])
    t=time.perf_counter()
    ops=nodes+[{'type':'update_node','id':PREFIX+'-'+n,'patch':{'type':'markdown:doc'}}
               for n in ('overview','conclusion')]
    api('canvas_apply_ops',{'ops':ops})
    after=state()
    by_id={n['id']:n for n in after.get('nodes',[])}
    assert all(k in by_id for k in plan['nodeIds'])
    assert by_id[PREFIX+'-overview']['type']==by_id[PREFIX+'-conclusion']['type']=='markdown:doc'
    pairs=list(zip(plan['nodeIds'],plan['nodeIds'][1:]))
    api('canvas_apply_ops',{'ops':[{'type':'connect_nodes','fromNodeId':a,'toNodeId':b} for a,b in pairs]})
    final=state()
    assert final.get('projectId')==PROJECT
    assert all(n['id'] in {z['id'] for z in final['nodes']} for n in nodes)
    (HERE/'canvas-result.json').write_text(json.dumps({'status':'API_PUBLISHED_READBACK',
        'projectId':PROJECT,'url':'http://canvas.localhost/canvas/'+PROJECT,
        'addedNodes':len(nodes),'addedConnections':len(pairs),
        'nodeCount':len(final['nodes']),'connectionCount':len(final['connections']),
        'wallSeconds':round(time.perf_counter()-t,3),
        'note':'Agent API readback only; browser UI screenshot/refresh persistence not independently tested'},
        ensure_ascii=False,indent=2))
    print('PUBLISHED_AND_READBACK',len(final['nodes']),len(final['connections']))
if __name__=='__main__':main()
