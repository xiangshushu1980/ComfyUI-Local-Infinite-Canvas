"""WAR-102 C1 supplementary image publication; no experimental sequence allocated."""
from pathlib import Path
import base64,hashlib,io,json,datetime,requests
from PIL import Image
ROOT=Path('/home/sean/projects/canvas-lab')
R=ROOT/'docs/validation/WAR-102/experiment-c1-blender-guided'
PROJECT='BjDW-xgNb_3E5WpH1QZj3'
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
S=requests.Session()
S.headers['x-canvas-agent-token']=cfg['token']
URL=cfg['url'].rstrip('/')
def api(name,arg):
    r=S.post(URL+'/api/tools',json={'name':name,'input':arg},timeout=100);r.raise_for_status()
    v=r.json()
    if not v.get('ok'):raise RuntimeError(str(v.get('error'))[:500])
    return v['result']
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def meta(stage,**more):
    return dict(issueId='WAR-102',relatedIssue='WAR-96',parentExperimentNo=14,studyOnly=True,formalApproval=False,experimentKey='WAR-102-C1-014-SUPPLEMENT',stageId=stage,**more)
def text_node(ident,title,body,x,y,w=1050,h=1100):
    return dict(type='add_node',id=ident,nodeType='text',title=title,x=x,y=y,width=w,height=h,metadata=meta('summary',content=body,fontSize=17))
def picture(ident,title,filename,x,y,stage):
    im=Image.open(filename).convert('RGB');im.thumbnail((1600,1000),Image.Resampling.LANCZOS)
    buff=io.BytesIO();im.save(buff,'JPEG',quality=85,optimize=True)
    data=buff.getvalue()
    assert len(data)<900000
    return dict(type='add_node',id=ident,nodeType='image',title=title,x=x,y=y,width=950,height=600,
     metadata=meta(stage,content='data:image/jpeg;base64,'+base64.b64encode(data).decode(),sourcePath=str(filename),
                   sourceSha256=digest(filename),mimeType='image/jpeg',naturalWidth=im.width,naturalHeight=im.height,previewSha256=hashlib.sha256(data).hexdigest()))
before=api('canvas_get_state',{})
assert before.get('projectId')==PROJECT, 'WRONG PROJECT'
old={a['id']:a for a in before['nodes']}
assert 'war96-014-main-markdown' in old and 'war96-015-main-markdown' in old
ids=['war102-c1-main-markdown','war102-c1-blender-014-reference','war102-c1-qwen-012-style','war102-c1-qwen-generated','war102-c1-side-by-side']
if any(x in old for x in ids):
    raise RuntimeError('Nodes already exist: inspect and never double publish')
registry=json.loads((ROOT/'docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json').read_text())
assert registry['nextSequence']==16 and registry['lastAllocated']==15
x=max(n['position']['x']+n.get('width',800) for n in before['nodes'])+500
y=200
body='''# WAR-102 / C1｜014 的补充对照：Blender 四椅 → Qwen 自然化

**补充资料，不新分配实验编号。** 对照 WAR-96/014 的四椅白模与 WAR-96/012 的三椅自然照片。

## 输入 A：结构参考（Blender）
- 014 保存的原机位白模，已有四把椅子；不是本轮重新建模。
- Blender 几何来源带人工/Agent 假设，不是已证明的图像忠实恢复。

## 输入 B：材质/风格参考（Qwen）
- 012 原图，真实木材、自然光和餐具；图中只有三把可确认椅子。
- 两张输入参考的原始机位并不一致。

## 输出 C：Qwen Image 2.1 Turbo 8step
- 使用 image1 控制房间、桌、门及四椅；image2 仅用于照片质感。
- seed 10202001；1024×576；单次生成成功，history GPU 执行约10.2秒。
- **四椅可辨 PASS；视觉自然度改善 PASS；精确空间投影 PARTIAL；公制/隐藏面 UNKNOWN。**
- 与之前直接从三椅照片编辑增加第四椅（FAIL）形成对照。
- 画面仍带白模布局的规整感，未证明比先由 Qwen 自由设计更生动。

## 下一步
- 需比较“仅白模结构参考”同 seed 输出，分离第二张风格图的影响。
- 若要视频镜头级几何，仍由 Blender 负责对象数、Blocking/遮挡和原机位校验。
- 用户视觉 Review 尚未批准。权威证据：Eric docs/validation/WAR-102/experiment-c1-blender-guided/。

本次只补发已保存图片，无新 GPU 调用，不覆盖任何 014/015 节点。'''
A=ROOT/'docs/validation/WAR-96/experiment-014-dining-props/blender_run/initial_main.png'
B=ROOT/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
C=R/'result-9-0.png'
D=R/'structural-style-result-triptych.jpg'
nodes=[text_node(ids[0],'WAR-102 C1｜014 补充对照 / 主 Markdown',body,x,y,h=1360),
 picture(ids[1],'WAR-102｜A Blender 四椅结构参考',A,x+1140,y,'blender_structure'),
 picture(ids[2],'WAR-102｜B Qwen 木质餐厅风格参考',B,x+2190,y,'photo_style'),
 picture(ids[3],'WAR-102｜C Qwen 四椅自然化结果（四椅可见）',C,x+3240,y,'qwen_result'),
 picture(ids[4],'WAR-102｜A/B/C 三联对照',D,x+2190,y+740,'side_by_side')]
links=[('war96-014-main-markdown',ids[0]),(ids[0],ids[1]),(ids[1],ids[2]),(ids[2],ids[3]),(ids[3],ids[4])]
ops=nodes+[dict(type='update_node',id=ids[0],patch={'type':'markdown:doc'})]
ops.extend(dict(type='connect_nodes',fromNodeId=a,toNodeId=b) for a,b in links)
intent={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'project':PROJECT,'before_nodes':len(old),'before_edges':len(before['connections']),'nodes':ids,'links':links,'type':'WAR-102 supplementary to 014, no new sequence'}
intentpath=R/'canvas-publish-intent.json'
if intentpath.exists():raise RuntimeError('Intent already exists; do not resubmit')
intentpath.write_text(json.dumps(intent,ensure_ascii=False,indent=2)+'\n')
api('canvas_apply_ops',{'ops':ops})
after=api('canvas_get_state',{})
now={n['id']:n for n in after['nodes']}
assert len(now)==len(old)+len(ids)
assert all(nid in now for nid in ids)
assert all(now[k]==v for k,v in old.items())
assert now[ids[0]]['type']=='markdown:doc'
assert now[ids[0]]['metadata']['content'].startswith('# WAR-102 / C1')
a={json.dumps(q,sort_keys=True) for q in before['connections']}
b={json.dumps(q,sort_keys=True) for q in after['connections']}
assert a.issubset(b)
assert len(b)==len(a)+len(links)
reg2=json.loads((ROOT/'docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json').read_text())
assert reg2==registry
receipt={'status':'PASS','at':datetime.datetime.now(datetime.timezone.utc).isoformat(),
         'project':PROJECT,'beforeNodes':len(old),'afterNodes':len(now),'beforeEdges':len(a),'afterEdges':len(b),
         'addedNodes':ids,'originalNodesIdentical':True,'originalEdgesUnchanged':True,
         'registryUnchanged':True,'markdownType':now[ids[0]]['type'],
         'viewportMoved':False,'browserPixelVerified':False}
(R/'canvas-publish-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print('CANVAS_PUBLISHED',json.dumps(receipt,ensure_ascii=False))
