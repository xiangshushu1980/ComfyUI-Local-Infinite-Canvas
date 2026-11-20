#!/usr/bin/env python3
"""Add fifth CPU depth-continuity experiment to WAR-101 canvas; do not change past nodes."""
import importlib.util,hashlib,json,time
from pathlib import Path
H=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('war101_publisher',H/'publish.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
eid=m.PRE+'-depth-guided'
end=m.PRE+'-conclusion'
newpic=m.W101/'da3-depth-guided-mask-cpu-20261120/balanced-depth-continuity-overlay.png'
stats=json.loads((m.W101/'da3-depth-guided-mask-cpu-20261120/result.json').read_text())
assert stats['status']=='CPU_3D_CONTINUITY_DIAGNOSTIC_NOT_SEMANTIC_INSTANCE_MASK'
note="""

## S5 · 纯 CPU DA3 深度连续性门限补测
- 在第四轮 GrabCut 前景 + 第三轮可靠人工椅子核心基础上，使用 GLB 网格的 3D 邻接连续性和离人工核心最大距离门限筛选，不运行新的语义模型。
- strict / balanced / loose：可见 GLB 单元 **6601 / 7525 / 8401**；数量减少不等于已有分割真值。
- 所有三种阈值的座面局部平面-地面法线绝对点积均约 **0.769**，水平高度带覆盖约 **26.1%**，**没有实质提升**。
- 平衡版源图中仍有桌下误选的绿色区域；未形成可用于可靠整椅配准的实例 mask。
- 结论：深度邻接可以削减 GrabCut 扩张，但不能自动判断哪些是椅子；下一步要真正语义实例分割与形态先验。此结果不能替代 CAST 正式矫正。
- 权威实验：docs/validation/WAR-101/da3-depth-guided-mask-cpu-20261120/README.md。
"""
def run():
 before=m.state()
 assert len(before['nodes'])==11 and len(before['connections'])==7
 assert eid not in {n['id'] for n in before['nodes']}
 assert next(n['type'] for n in before['nodes'] if n['id']==end)=='markdown:doc'
 m.save('depth-intent.json',{'atUtc':m.now(),'source':str(newpic),'targetCanvas':m.PROJECT,
   'beforeNodes':11,'noteSha256':hashlib.sha256(note.encode()).hexdigest()})
 op=m.image_node(eid,'S5｜DA3 3D 连续性约束仍污染',newpic,7640,0,'S5_depth_continuity')
 tic=time.perf_counter()
 m.api('canvas_apply_ops',{'ops':[op,
  {'type':'update_node','id':end,'metadata':{'content':m.summary+note}},
  {'type':'connect_nodes','fromNodeId':m.PRE+'-grabcut','toNodeId':eid},
  {'type':'set_viewport','viewport':{'x':65,'y':75,'k':0.68}},
 ]})
 after=m.state()
 assert len(after['nodes'])==12 and len(after['connections'])==8
 assert next(n for n in after['nodes'] if n['id']==eid)['type']=='image'
 assert next(n for n in after['nodes'] if n['id']==end)['metadata']['content'].startswith('# WAR-101')
 m.save('depth-result.json',{'status':'PASS_OFFICIAL_API_READBACK','canvasProjectId':m.PROJECT,
 'atUtc':m.now(),'durationSec':round(time.perf_counter()-tic,2),
 'nodes':len(after['nodes']),'connections':len(after['connections']),
 'updatedSummarySha256':hashlib.sha256((m.summary+note).encode()).hexdigest(),
 'viewport':after.get('viewport')})
 print('PUBLISHED_DEPTH',len(after['nodes']),len(after['connections']))
if __name__=='__main__':run()
