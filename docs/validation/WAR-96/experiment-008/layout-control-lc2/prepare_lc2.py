"""Generate immutable LC2 prompt/manifest and adapt the proven 008 Qwen runner to P/C/D + seed."""
from pathlib import Path
import json,hashlib,datetime
R=Path(__file__).resolve().parent;P=R.parent
prompt=(
"A single photorealistic cinematic wide interior photograph of a compact, well-proportioned small meeting room, empty of people. "
"Eye-level camera from a room corner, showing the back and right-hand walls so the room volume and one open doorway on the right-hand wall are clearly understandable. "
"One meeting table is placed centrally. Exactly four separate chairs are arranged functionally around it, oriented toward the table. "
"Keep enough open floor near the doorway and around the table for a person to enter, walk through, pull out a chair, stand, and for camera shot/reverse-shot positions without obstacles. "
"Furniture must fit the room naturally with believable relative proportions, neither cramped nor oversized. Put exactly one red coffee mug and one pen on the tabletop. "
"Coherent perspective and realistic architecture, quiet visually appealing office atmosphere. "
"Allow free artistic choices of furniture design, shapes, materials, colors, lighting and understated decor. "
"Prioritize spatial clarity, a walkable circulation path and plausible human/camera blocking over ornamental detail. "
"No people, no other table, no second door, no additional mug or pen, no text or annotations, no floorplan inset, no diagrams, no white model, no dollhouse cutaway, no CGI mockup."
)
refbase=P/'layout-control-lc1-v2'
refs=[refbase/'C-anchor-only-topdown.png',refbase/'D-minimal-view-scaffold.png']
assert all(p.is_file() for p in refs)
sha=lambda b:hashlib.sha256(b).hexdigest()
j={'experimentNo':8,'subExperiment':'008-LC2','createdAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
'model':'qwen_image_2.1_turbo_int8_convrot.safetensors','prompt':prompt,'promptSha256':sha(prompt.encode()),
'width':1024,'height':576,'steps':8,'cfg':1,'sampler':'euler','scheduler':'simple','seeds':[96111921,96111922,96111923],
'groups':{'P':[],'C':[0],'D':[0,1]},
'references':[{'role':x,'path':str(p),'sha256':sha(p.read_bytes())} for p,x in zip(refs,['abstract_topdown_anchor','sparse_perspective_scaffold'])],
'control':'same prompt and seed within each trio; only number and kind of image references changes',
'experimentGoal':'Is pure prompt sufficient for reasonable size, walkable space, camera and character blocking?',
'limitations':'No multi-view geometry; one scene prompt only; 3 seeds small sample; do not infer physical accessibility from images'}
assert json.loads((R/'request-frozen.json').read_text())['promptSha256']==j['promptSha256']
source=(P/'run_qwen_lc1_once.py').read_text()
def change(a,b):
 global source
 assert a in source,repr(a)
 source=source.replace(a,b)
change("assert VARIANT in ('C','D')","assert VARIANT in ('P','C','D')\nSEED=int(sys.argv[2])")
change("RUN=ROOT/('qwen_'+VARIANT.lower()+'_run_01')","RUN=ROOT/('run_'+VARIANT+'_'+str(SEED))")
change("lc=json.loads((ROOT/'layout-control-lc1-v2/reference-manifest.json').read_text())","lc=json.loads((ROOT/'request-frozen.json').read_text())")
change("assert lc['identity']=='008-LC1-v2'","assert SEED in lc['seeds'] and VARIANT in lc['groups']")
change("imgs=[ROOT/'layout-control-lc1-v2/C-anchor-only-topdown.png', ROOT/'layout-control-lc1-v2/D-minimal-view-scaffold.png']","imgs=[Path(item['path']) for item in lc['references']]")
change("files=[{'path':str(p),'sha256':next(k['sha256'] for k in lc['images'] if k['path'].endswith(p.name)), 'role':('spatial_anchor_topdown_only' if i==0 else 'minimal_perspective_scaffold_no_furniture_shapes')} for i,p in enumerate(imgs)]","files=[dict(item) for item in lc['references']]")
change("REQUEST={'parameters':{'seed':frozen['seed'],'prompt':frozen['prompt']},'references':files[:1] if VARIANT=='C' else files}","REQUEST={'parameters':{'seed':SEED,'prompt':frozen['prompt']},'references':[files[i] for i in lc['groups'][VARIANT]]}")
change("assert len(REQUEST['references'])==(1 if VARIANT=='C' else 2) and REQUEST['parameters']['seed']==96111908","assert len(REQUEST['references'])==len(lc['groups'][VARIANT]) and REQUEST['parameters']['seed']==SEED")
change("workflow=json.loads((ROOT.parent/'controlled-x2/check_01/workflow.json').read_text())","workflow=json.loads((ROOT.parent.parent/'controlled-x2/check_01/workflow.json').read_text())")
old="""if VARIANT=='C':
  assert workflow['5']['inputs']['images.image_1']==['ref_0',0]
  workflow['5']['inputs'].pop('images.image_2',None)
  workflow.pop('ref_1',None)
 else:"""
new="""if VARIANT=='P':
  workflow['5']['inputs'].pop('images.image_1',None)
  workflow['5']['inputs'].pop('images.image_2',None)
  workflow.pop('ref_0',None)
  workflow.pop('ref_1',None)
 elif VARIANT=='C':
  assert workflow['5']['inputs']['images.image_1']==['ref_0',0]
  workflow['5']['inputs'].pop('images.image_2',None)
  workflow.pop('ref_1',None)
 else:"""
change(old,new)
change("and workflow['7']['inputs']['seed']==frozen['seed']","and workflow['7']['inputs']['seed']==SEED")
change("assert sum(1 for k in workflow if k.startswith('ref_'))==(1 if VARIANT=='C' else 2)","assert sum(1 for k in workflow if k.startswith('ref_'))==len(lc['groups'][VARIANT])")
change("'WAR96_008_'+VARIANT+'_20261119/'","'WAR96_008_LC2_'+VARIANT+'_'+str(SEED)+'_20261119/'")
change("client_id='war96-008-'+VARIANT.lower()+'-'+uuid.uuid4().hex","client_id='war96-008-lc2-'+VARIANT.lower()+'-'+str(SEED)+'-'+uuid.uuid4().hex")
change("'canvas-lab-chatgpt-dcr-WAR96-008-'+VARIANT","'canvas-lab-chatgpt-dcr-WAR96-008-LC2-'+VARIANT+'-'+str(SEED)")
change("'01_qwen_'+VARIANT","'LC2_qwen_'+VARIANT+'_'+str(SEED)")
change("'attemptNo':1,'event':'native_qwen_generation'","'attemptNo':1,'event':'native_qwen_generation','seed':SEED,'variant':VARIANT")
change("'toolOrModel':'Qwen 2.1 Turbo INT8 LC1 + Hive + ComfyUI'","'toolOrModel':'Qwen 2.1 Turbo INT8 LC2 + Hive + ComfyUI'")
change("'seed':REQUEST['parameters']['seed']","'seed':SEED")
change("'references':[u['sha256'] for u in uploads]","'references':[u['sha256'] for u in uploads]")
out=R/'run_qwen_lc2_once.py'
compile(source,str(out),'exec')
out.write_text(source)
print('LC2_PREPARED',j['promptSha256'],'model',j['model'],'runner',len(source),'seeds',j['seeds'])
