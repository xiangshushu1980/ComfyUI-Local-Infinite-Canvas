"""Append 007 images only, via the existing supported Canvas Agent API.
No Markdown/TXT header is faked: Markdown plugin node cannot be added via this API.
"""
from pathlib import Path
import json,hashlib,base64,io,requests
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
PROJECT='BjDW-xgNb_3E5WpH1QZj3'
REPORT=ROOT/'canvas-publication-007.json'
INTENT=ROOT/'canvas-007-before-submit.json'
assert not REPORT.exists() and not INTENT.exists(), 'Existing submission intent: reconcile without duplicate POST'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session()
s.headers['x-canvas-agent-token']=cfg['token']
base=cfg['url'].rstrip('/')
def call(name,payload):
 r=s.post(base+'/api/tools',json={'name':name,'input':payload},timeout=70)
 r.raise_for_status()
 value=r.json()
 if not value.get('ok'):raise RuntimeError(f'{name}: {str(value.get("error"))[:500]}')
 return value['result']
health=s.get(base+'/health',timeout=15).json()
assert health.get('ok') and health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy')
pre=call('canvas_get_state',{})
assert pre['projectId']==PROJECT
old={n['id']:n for n in pre['nodes']}
assert all('canvas-lab-experiment-heading-'+f'{n:03d}' in old for n in range(1,7))
assert not any(n['id'].startswith('war96-007-') for n in pre['nodes'])
right=max(n.get('position',{}).get('x',0)+(n.get('width') or 0) for n in pre['nodes'])
x0=round(right+180)
P=ROOT/'native_run_01'
B=ROOT/'blender_run_03'
assert (B/'scene-audit.json').exists(), 'Do not publish incomplete Blender run3'
audit=json.loads((B/'scene-audit.json').read_text())
assert audit['key_count']==1 and audit['da3_reference']['glb_faces_count']>280000
entries=[
 ('depth',P/'depth.png','007 · DA3 Base｜真实深度图',x0,150,650,390,'DA3_mono_relative_depth'),
 ('confidence',P/'confidence.png','007 · DA3｜真实相对置信图',x0+700,150,650,390,'DA3_relative_confidence_not_probability'),
 ('graybox-main',B/'graybox_main.png','007 · Blender｜主视·脚本融合白模',x0+1400,150,650,390,'Blender_X1_frozen_proxy'),
 ('graybox-top',B/'graybox_top.png','007 · Blender｜俯视·北桌东门',x0+2100,150,650,390,'Blender_X1_frozen_proxy'),
 ('views',B/'comparison-contact-sheet.png','007 · Blender｜同场景多视角核对',x0,620,1580,1440,'Blender_separate_spatial_frames_not_registered'),
 ('da3-top',B/'da3_top.png','007 · DA3 GLB｜顶视可见面',x0+1700,620,1000,620,'DA3_2_5D_visible_surface')
]
ops=[];files=[]
for code,p,title,x,y,w,h,kind in entries:
 assert p.exists() and p.stat().st_size>1000, p
 im=Image.open(p).convert('RGB');pixel=im.size
 if max(pixel)>1350:im.thumbnail((1300,1100))
 buf=io.BytesIO();im.save(buf,'JPEG',quality=79,optimize=True)
 preview=buf.getvalue()
 assert len(preview)<500000,(code,len(preview))
 nid='war96-007-'+code
 meta={'content':'data:image/jpeg;base64,'+base64.b64encode(preview).decode(),
       'mimeType':'image/jpeg','naturalWidth':im.width,'naturalHeight':im.height,
       'status':'success','experimentSequenceNo':7,'experimentKey':'WAR-96-X3-DA3-BLENDER',
       'issueId':'WAR-96','studyOnly':True,'formalApproval':False,'candidateVerdict':'STUDY_ONLY_NOT_FULL_3D_PASS',
       'sourcePngPath':str(p.relative_to(ROOT)),'sourcePngSha256':sha(p),
       'previewJpegSha256':hashlib.sha256(preview).hexdigest(),'evidenceKind':kind,
       'glbSha256':sha(P/'surface.glb')}
 ops.append({'type':'add_node','id':nid,'nodeType':'image','title':title,
             'position':{'x':x,'y':y},'width':w,'height':h,'metadata':meta})
 files.append({'nodeId':nid,'sourcePath':str(p.relative_to(ROOT)),
  'sourceSha256':sha(p),'previewJpegSha256':meta['previewJpegSha256']})
# Persist before-submit receipt to avoid any duplicate calls on ambiguous network outcome.
intent={'status':'about_to_submit_once','projectId':PROJECT,
        'preNodeCount':len(old),'preNodeIds':list(old),
        'plannedNodeIds':[o['id'] for o in ops],
        'sourceFiles':files,'markdownMainPluginNode':'BLOCKED: nodeTypeSchema accepts only image/text/config/video/audio',
        'doNotCreateStandaloneTitleTxt':True}
INTENT.write_text(json.dumps(intent,ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
post=call('canvas_get_state',{})
assert post['projectId']==PROJECT
nodes={n['id']:n for n in post['nodes']}
assert len(nodes)==len(old)+len(ops),(len(nodes),len(old))
assert len(post['connections'])==len(pre['connections'])
for nid,obj in old.items():
 v=nodes[nid]
 for key in ('type','title','position','metadata'):assert v[key]==obj[key],(nid,key)
for op in ops:
 assert op['id'] in nodes
 assert nodes[op['id']]['metadata']['experimentSequenceNo']==7
viewport_done=None
try:
 call('canvas_set_viewport',{'viewport':{'x':round(-x0*0.43),'y':-22,'k':0.43}})
 viewport_done=True
except Exception as exc:
 viewport_done=False
done=call('canvas_get_state',{})
assert len(done['nodes'])==len(nodes)
result={'status':'PUBLISHED_IMAGES_ONLY_MARKDOWN_PLUGIN_UNSUPPORTED',
        'projectId':PROJECT,'preNodeCount':len(old),'postNodeCount':len(nodes),
        'existingNodesPreserved':True,'connectionsPreserved':True,
        'newNodeIds':[o['id'] for o in ops],'images':files,
        'viewportSet':viewport_done,'mainMarkdownNodeCreated':False,
        'markdownBlocker':'Canvas Agent nodeTypeSchema does not accept markdown:doc; browser can create manually',
        'noAdditionalTitleOrIdTxt':True,'browserPixelReverified':False,
        'claims':'DA3 mono GLB visible-surface + independent X1 heuristic Blender graybox, not unified metric scene'}
REPORT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('CANVAS_007_OK',json.dumps({'old':len(old),'new':len(nodes),'images':len(files),
'manifest_sha256':sha(REPORT),'markdownMainNode':False},ensure_ascii=False))
