"""Publish frozen 015 evidence to the existing Canvas via the official Agent API.
No Qwen/DA3/Blender inference, no browser database direct writes, no overwrite.
"""
from pathlib import Path
from datetime import datetime, timezone
import base64, hashlib, io, json, time
from PIL import Image
import requests

R=Path(__file__).resolve().parent
ROOT=R.parent
A=ROOT/'experiment-014-dining-props'
REG=ROOT/'canvas-index/experiment-number-registry-v2.json'
PROJECT='BjDW-xgNb_3E5WpH1QZj3'
PRE='war96-015'
MAIN=PRE+'-main-markdown'
def utc(): return datetime.now(timezone.utc).isoformat()
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def saved(path,value):
    path=Path(path)
    if path.exists(): raise RuntimeError(f'Frozen record already exists: {path}')
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def require_sha(path,expected):
    actual=sha(path)
    if actual!=expected: raise RuntimeError(f'SHA mismatch {path}: {actual} != {expected}')
def meta(stage,**extra):
    return {'experimentSequenceNo':15,'experimentKey':'WAR-96-015-MESH-CAMERA',
            'issueId':'WAR-96','studyOnly':True,'formalApproval':False,
            'stageId':stage,'sourceExperimentNo':14,**extra}
def tn(node_id,title,body,x,y,stage,w=940,h=690):
    return {'type':'add_node','id':node_id,'nodeType':'text','title':title,
            'x':int(x),'y':int(y),'width':w,'height':h,
            'metadata':meta(stage,content=body,fontSize=17)}
def image_node(node_id,title,path,x,y,stage):
    path=Path(path)
    im=Image.open(path).convert('RGB')
    im.thumbnail((1600,1080),Image.Resampling.LANCZOS)
    buf=io.BytesIO();im.save(buf,'JPEG',quality=83,optimize=True)
    raw=buf.getvalue()
    assert len(raw)<900000
    return {'type':'add_node','id':node_id,'nodeType':'image','title':title,
            'x':int(x),'y':int(y),'width':900,'height':570,
            'metadata':meta(stage,content='data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
                sourcePath=str(path),sourceSha256=sha(path),mimeType='image/jpeg',
                naturalWidth=im.width,naturalHeight=im.height,
                previewSha256=hashlib.sha256(raw).hexdigest(),status='success')}
def api(name,args):
    response=S.post(URL+'/api/tools',json={'name':name,'input':args},timeout=90)
    response.raise_for_status()
    out=response.json()
    if not out.get('ok'): raise RuntimeError(f'{name} failed: {str(out.get("error"))[:800]}')
    return out['result']
def state():
    r=api('canvas_get_state',{})
    if r.get('projectId')!=PROJECT: raise RuntimeError('Wrong target project')
    return r

audit=json.loads((R/'blender_run/mesh-camera-audit.json').read_text())
pos=json.loads((R/'blender_run/positive-control-audit.json').read_text())
plan=json.loads((R/'blocking-camera-plan.json').read_text())
assert audit['experimentNo']==15 and audit['sourceExperimentNo']==14
assert pos['status']=='POSITIVE_CONTROLS_PASS' and plan['sourceExperimentNo']==14
require_sha(A/'blender_run/14_initial.blend',plan['sourceBlenderSha256'])
require_sha(R/'blender_run/15_blocking_camera.blend',audit['newBlendSha256'])
assert audit['personSampleCount']==75 and audit['personIntersectingSampleCount']==0
assert audit['cameraSampleCount']==68 and audit['cameraIntersectingSampleCount']==0
assert len(audit['cameraShotAudits'])==5 and all(z['visibleNapkinSamples']==9 for z in audit['cameraShotAudits'])
assert len(pos['meshOverlapPositiveAndNegativeControls'])==4
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=cfg['url'].rstrip('/')
S=requests.Session()
S.headers['x-canvas-agent-token']=cfg['token']
before=state()
old={n['id']:n for n in before['nodes']}
reg=json.loads(REG.read_text())
assert reg['lastAllocated']==14 and reg['nextSequence']==15
assert not any(g['no']==15 for g in reg['groups'])
assert 'war96-014-initial-main' in old and 'war96-014-main-markdown' in old
assert not any(n.startswith(PRE) for n in old)
assert len(before['nodes'])==178 and len(before['connections'])==83, 'Unexpected live project; stop rather than overwrite'
x=max(n['position']['x']+n.get('width',800) for n in before['nodes'])+700
y=180
main=(
'# 015 · WAR-96 / 餐厅人物网格与摄影机通路验证\n\n'
'## S0 · 来源 / 无新生成\n'
'- 输入：014 保存的餐厅初版 Blender 工程（原 012 Qwen 图＋DA3 深度＋Agent 语义白模），014 原始证据保持不变。\n'
'- **015 未调用新 Qwen、DA3 或 H3；也没有新建小道具。** 本组专测 Blocking / 摄影机 / 餐巾可见性。\n'
'- 014 原图只明确支持三把椅子；第四把为剧情约束＋Agent 假设，不声称图像恢复。\n'
f'- 源 014 .blend SHA256：{audit["sourceBlendSha256"]}。\n\n'
'## S1 · 离线 Blender 实测\n'
f'- 场景真实 Mesh 障碍物 {audit["obstacleMeshCount"]} 件；程序人形网格（非真实骨骼角色）。\n'
f'- 人物从东门到餐桌路径：{audit["personSampleCount"]} 个离散位置，碰撞 {audit["personIntersectingSampleCount"]}。\n'
f'- 摄影机碰撞球路径：{audit["cameraSampleCount"]} 个离散位置，碰撞 {audit["cameraIntersectingSampleCount"]}。\n'
'- 5 个 35 mm 候选机位，餐巾顶部每机位 9/9 射线样本可见。\n'
f'- Blender 内实测：{audit["startedAtUtc"]} → {audit["endedAtUtc"]}，{audit["wallDurationMs"]} ms（不含 MCP/ChatGPT 调度）。\n\n'
'## S2 · 阳性自检与边界\n'
'- 故意将人形与桌、椅、墙相交，均检出；门口安全点无交集；北墙外视线被遮挡，检查结果符合预期。\n'
'- 限定通过：假设米制尺度、每 ≤0.05m 离散采样、静态射线；未验证真实 Rig、连续动态碰撞或专业导演构图。\n'
'- 研究级 LIMITED_MESH_PROXY_PASS，**未获用户导演视觉批准**。\n\n'
'## S3 · 画布补发\n'
'- 此次是 WAR-98 完成后的独立成果回填，保留 014 历史节点；新图只来自 015 已冻结的机位渲染。\n'
'- 权威原始证据：Eric docs/validation/WAR-96/experiment-015-mesh-camera-blocking/。'
)
plan_text=(
'015｜冻结 Blocking / 摄影机计划（非新生图）\n'
'输入：014 初版 .blend；Qwen/DA3 是上游 012/014 的冻结素材。\n'
f'人形：{plan["personType"]}，假设身高 {plan["bodyHeightAssumedM"]} m。\n'
f'路径（假设米制）：{plan["routeXYAssumed"]}；采样步长 ≤{plan["routeSampleStepAssumedM"]} m。\n'
f'摄影机球半径：{plan["cameraRadiusAssumedM"]} m；35 mm 五候选机位。\n'
f'目标小道具：{plan["targetObjectId"]}，上表面 3×3 射线采样。\n'
'小道具本身未在 015 新增、移动或重新匹配源图。\n'
'输入工程与计划完整 SHA/路径详见本组 README/source-manifest.json。'
)
checks=(
'015｜几何和视线结果 / 检测器阳性对照\n'
'38 件真实 Blender Mesh 障碍物；人物 75/75 与摄影机 68/68 采样无网格表面相交。\n'
'机位 Shot 1–5 均对餐巾顶部 9/9 个射线采样可见，且候选机位球无障碍物相交。\n'
'阳性对照：桌子/椅子/东墙故意碰撞均检出；东门安全点零碰撞；北墙遮挡射线检出。\n'
f'阳性对照时间：{pos["timestampUtc"]}（没有可核对的完整阳性对照运行耗时）。\n'
'本次首个阳性对照 MCP 初始化超时未执行；独立重试成功，保留失败回执。\n'
'限制：程序人形非 Rig；假设绝对尺度；离散而非连续碰撞；BVH 表面相交不覆盖完全包容；镜头未获导演批准。\n'
'状态：MESH_SAMPLE_LIMITED_PASS / POSITIVE_CONTROLS_PASS；不等价于整体影片 Blocking 验收。'
)
nodes=[
 tn(MAIN,'015 · 人物网格与摄影机验证 / 主 Markdown',main,x,y,'S0_summary',w=1020,h=1350),
 image_node(PRE+'-source014', '015｜复用 014 Blender 初版（不是新 Qwen/DA3）',A/'blender_run/initial_main.png',x+1120,y,'S0_source_014'),
 tn(PRE+'-plan','015｜冻结路线和小道具目标',plan_text,x+2150,y,'S1_plan',h=900),
 image_node(PRE+'-shot01','015｜机位 01 / 实测 Workbench',R/'blender_run/15_camera_01.png',x+3170,y,'S2_camera'),
 image_node(PRE+'-shot05','015｜机位 05 / 实测 Workbench',R/'blender_run/15_camera_05.png',x+3170,y+660,'S2_camera'),
 tn(PRE+'-audit','015｜网格/视线验证 + 阳性对照',checks,x+4200,y,'S3_audit',w=1040,h=1080)
]
ids=[op['id'] for op in nodes]
ops=nodes+[{'type':'update_node','id':MAIN,'patch':{'type':'markdown:doc'}}]
links=[
 ('war96-014-initial-main',MAIN),
 (MAIN,PRE+'-source014'),
 (PRE+'-source014',PRE+'-plan'),
 (PRE+'-plan',PRE+'-shot01'),
 (PRE+'-plan',PRE+'-shot05'),
 (PRE+'-shot01',PRE+'-audit'),
 (PRE+'-shot05',PRE+'-audit')
]
ops.extend({'type':'connect_nodes','fromNodeId':a,'toNodeId':b} for a,b in links)
(R/'canvas-main-source-v1.md').write_text(main+'\n')
saved(R/'canvas-publish-intent.json',{'experimentNo':15,'startedAtUtc':utc(),
  'projectId':PROJECT,'beforeNodes':len(old),'beforeEdges':len(before['connections']),
  'newNodeIds':ids,'edgesPlanned':len(links),'sourceBlendSha256':audit['sourceBlendSha256'],
  'publicationType':'OFFICIAL_CANVAS_AGENT_API_AFTER_WAR98'})
start=time.perf_counter()
api('canvas_apply_ops',{'ops':ops})
after=state()
now={n['id']:n for n in after['nodes']}
assert len(now)==len(old)+len(ids),(len(now),len(old))
assert all(i in now for i in ids)
assert now[MAIN]['type']=='markdown:doc'
assert now[MAIN]['metadata'].get('content','').startswith(main[:120])
assert all(now[k]==v for k,v in old.items())
oldedges={json.dumps(e,sort_keys=True) for e in before['connections']}
newedges={json.dumps(e,sort_keys=True) for e in after['connections']}
assert oldedges.issubset(newedges)
assert len(newedges)==len(oldedges)+len(links),(len(newedges),len(oldedges),len(links))
reg['lastAllocated']=15;reg['nextSequence']=16
reg['groups'].append({'no':15,'key':'WAR-96-015-MESH-CAMERA','issue':'WAR-96',
 'title':'015 · 人物网格与摄影机通路验证（复用 014 Blender）',
 'headingNodeId':MAIN,'memberNodeIds':ids,'formalApproval':False,
 'evidencePath':'../experiment-015-mesh-camera-blocking/README.md',
 'latestStage':'mesh-camera-review','sourceExperimentNo':14,'createdAtUtc':utc()})
temp=REG.with_name('registry-temp-war96-015.json')
if temp.exists():raise RuntimeError('Registry temp collision')
temp.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
temp.replace(REG)
receipt={'status':'PASS_OFFICIAL_API_READBACK','experimentNo':15,
 'projectId':PROJECT,'publishedAtUtc':utc(),'publishAndVerifyWallMs':round((time.perf_counter()-start)*1000),
 'oldNodes':len(old),'newNodes':len(now),'oldEdges':len(oldedges),'newEdges':len(newedges),
 'publishedNodeIds':ids,'oldNodesUnchanged':True,'oldEdgesUnchanged':True,
 'markdownConverted':True,'browserPixelVerified':False,
 'sourceBlendSha256':audit['sourceBlendSha256'],'newBlendSha256':audit['newBlendSha256']}
saved(R/'canvas-publish-receipt.json',receipt)
with (R/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':15,'stageId':'S7_canvas_publication',
 'startedAtUtc':json.loads((R/'canvas-publish-intent.json').read_text())['startedAtUtc'],
 'endedAtUtc':utc(),'wallDurationMs':receipt['publishAndVerifyWallMs'],
 'status':'PUBLISHED_API_READBACK_PASS'},ensure_ascii=False)+'\n')
print('WAR96_015_PUBLISHED',json.dumps(receipt,ensure_ascii=False),flush=True)
