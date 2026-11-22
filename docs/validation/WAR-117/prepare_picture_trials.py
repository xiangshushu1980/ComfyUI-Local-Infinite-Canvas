#!/usr/bin/env python3
"""WAR-117: freeze two Picture+Video experiments; no GPU or service side effects."""
from pathlib import Path
from PIL import Image
import hashlib, json, shutil, difflib
ROOT=Path('/home/sean/projects/canvas-lab')
BASE=ROOT/'docs/validation/WAR-105/studio11-strong-edit-20261122'
OUT=ROOT/'docs/validation/WAR-117'
INPUTS=OUT/'inputs'
COMFY=Path('/home/sean/projects/ComfyUI/input')
VIDEO_SHA='b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2'
def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def save_new(path,content):
    assert not path.exists(), f'Will not overwrite frozen {path}'
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(content,encoding='utf-8')
def json_new(path,obj):save_new(path,json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
assert sha(BASE/'A_wabisabi/prompt.txt')=='d9787a2f11c02a2ea7f962ba79f692b0b374da8153949412b94571e50cf6906c'
assert sha(BASE/'A_wabisabi/workflow_execution.json')=='a8dc73490c20b1792071c74e1bd53d71d3c7bdcdd10f2c417a95f388ebde48e6'
assert sha(INPUTS/'A_wabisabi_kam_idris.jpg')=='ac7e327e162887833cb870f9aaf4824edcf0c48eb937a8c4ecd68249e081a864'
assert sha(INPUTS/'B_coffee_bar_caroline_badran.jpg')=='de80c37462d041364d19353074c5d1b343886ae015271fa9d3d52208e451e46d'
assert sha(COMFY/'WAR105_Studio11_STRONG_141f_24fps.mp4')==VIDEO_SHA
# Crop ONLY the lower equipment region; retain the original full vertical reference separately.
crop_path=INPUTS/'B_coffee_equipment_crop.jpg'
if not crop_path.exists():
    with Image.open(INPUTS/'B_coffee_bar_caroline_badran.jpg') as im:
        assert im.size==(1800,2700)
        im.crop((0,965,1800,2650)).save(crop_path,quality=92,subsampling=0)
    print('CROP',crop_path,sha(crop_path))
cases={
'A_picture_wabisabi':{
 'baseline':'A_wabisabi','image':INPUTS/'A_wabisabi_kam_idris.jpg',
 'attribution':{'author':'Kam Idris','source':'https://unsplash.com/photos/a-room-with-a-table-chairs-shelves-and-a-potted-plant--2yf0F1cXYA','license':'Unsplash License, free photo','note':'3D render, light Japandi / natural material reference, intentionally contrasted with darker baseline'},
 'subject':'<Subject 2> is the JAPANESE NATURAL-MATERIAL STYLE reference from <Picture 1>: pale clay-plaster surfaces, light raw-oak shelves and furniture, handmade pale ceramic pendant lamps, light linen and restrained organic greenery. Use ONLY as visual palette, material and object-design attributes; do NOT copy its room layout, camera angle, original table/chair count or view.',
 'detail':' Use the material palette and tactile surface design of <Subject 2> across this room, while taking camera motion and room topology only from <Video 1>.',
 'retention':'<Subject 2> (throughout [Shot 1]): attribute_transfer - Apply the reference image\'s pale clay / natural oak / handcrafted-ceramic visual language; it is NOT a keyframe or a new camera/composition reference.'
},
'B_picture_equipment':{
 'baseline':'B_coffee_bar','image':crop_path,
 'attribution':{'author':'Caroline Badran','source':'https://unsplash.com/photos/coffee-shop-counter-with-menu-and-espresso-machine-EIjG0XSRPHg','license':'Unsplash License, free photo','note':'Photo crop from y=965..2650 focuses espresso machine and grinder; excludes most upper-wall signage. Do not copy visible logo/text or orange wall.'},
 'subject':'<Subject 2> is the realistic ESPRESSO MACHINE AND GRINDER equipment appearance from <Picture 1>: an industrial brushed-metal espresso unit, recognizable groupheads/portafilters, adjacent black conical grinder with a clear hopper, practical controls and bar tools. Reference the equipment shapes ONLY, NOT its orange wall, brand logos, text/menu, original camera viewpoint or the rest of that cafe.',
 'detail':' For the espresso machine and grinder ONLY, transfer the equipment forms and realistic industrial details of <Subject 2> into the new RIGHT-hand coffee bar, with the counter placement determined by <Video 1>.',
 'retention':'<Subject 2> (throughout [Shot 1]): attribute_transfer - Transfer coffee equipment identity and geometry only to the new RIGHT-side bar, not reference image background, wall colour, typography or viewpoint.'
}
}
for name,c in cases.items():
    d=OUT/name
    assert not d.exists(),f'Run already frozen: {d}'
    old=(BASE/c['baseline']/'prompt.txt').read_text()
    assert old.count('\n<Video 1>')==2 and old.count('\n\ndetailed_description:')==1
    # Add one reference-bound Subject before Video 1, an explicit attribute relationship,
    # and one clear visual transfer sentence. Keep the baseline editing task and constraints.
    prompt=old.replace('\n<Video 1>','\n'+c['subject']+'\n<Video 1>',1)
    prompt=prompt.replace('\n\ndetailed_description:','\n'+c['retention']+'\n\ndetailed_description:',1)
    prompt=prompt.replace('\n\noverall_soundscape:',c['detail']+'\n\noverall_soundscape:',1)
    assert '[video editing]' in prompt and '<Picture 1>' in prompt
    wf=json.loads((BASE/c['baseline']/'workflow_execution.json').read_text())
    assert 'ref_images.ref_image_0' not in wf['5']['inputs']
    assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
    assert wf['5']['inputs']['ref_image_size']=='match'
    assert wf['5']['inputs']['length']==141 and wf['10']['inputs']['steps']==8 and wf['8']['inputs']['noise_seed']==34001
    assert '21' not in wf
    dest=COMFY/('WAR117_'+name+'.jpg')
    if dest.exists():
        assert sha(dest)==sha(c['image']),f'Comfy input collision {dest}'
    else: shutil.copy2(c['image'],dest)
    wf['21']={'class_type':'LoadImage','inputs':{'image':dest.name}}
    wf['5']['inputs']['ref_images.ref_image_0']=['21',0]
    wf['5']['inputs']['prompt']=prompt
    wf['15']['inputs']['filename_prefix']='WAR-117/'+name+'/WAR117_'+name+'_seed34001'
    d.mkdir(parents=True)
    save_new(d/'prompt.txt',prompt)
    json_new(d/'workflow_execution.json',wf)
    diff=''.join(difflib.unified_diff(old.splitlines(keepends=True),prompt.splitlines(keepends=True),fromfile='WAR105_'+c['baseline'],tofile='WAR117_'+name))
    save_new(d/'prompt.diff',diff)
    orig=json.loads((BASE/c['baseline']/'workflow_execution.json').read_text())
    changed={node:sorted(set(orig.get(node,{}).get('inputs',{}))|set(wf.get(node,{}).get('inputs',{}))) for node in wf if orig.get(node)!=wf.get(node)}
    changed={k:[key for key in keys if orig.get(k,{}).get('inputs',{}).get(key)!=wf.get(k,{}).get('inputs',{}).get(key)] for k,keys in changed.items()}
    with Image.open(c['image']) as im: size=list(im.size)
    manifest={'case':name,'baseline':c['baseline'],'sourceVideoSha256':VIDEO_SHA,'refImage':str(c['image']),'comfyInput':str(dest),'imageSha256':sha(c['image']),'imagePixels':size,'attribution':c['attribution'],'sourceOriginal':str(INPUTS/('A_wabisabi_kam_idris.jpg' if c['baseline']=='A_wabisabi' else 'B_coffee_bar_caroline_badran.jpg')),'sourceOriginalSha256':sha(INPUTS/('A_wabisabi_kam_idris.jpg' if c['baseline']=='A_wabisabi' else 'B_coffee_bar_caroline_badran.jpg')),'referencePurpose':'style-only' if c['baseline']=='A_wabisabi' else 'object-only'}
    json_new(d/'image_manifest.json',manifest)
    json_new(d/'execution_freeze.json',{'variant':name,'baselinePath':str(BASE/c['baseline']),'sourceSha256':VIDEO_SHA,'comfyInput':str(COMFY/'WAR105_Studio11_STRONG_141f_24fps.mp4'),'pictureInput':str(dest),'pictureSHA256':sha(dest),'promptSha256':sha(d/'prompt.txt'),'workflowSha256':sha(d/'workflow_execution.json'),'baselinePromptSHA256':sha(BASE/c['baseline']/'prompt.txt'),'baselineWorkflowSHA256':sha(BASE/c['baseline']/'workflow_execution.json'),'parameters':{'seed':34001,'steps':8,'frames':141,'fps':24,'width':1024,'height':576,'ref_image_size':'match','refImages':1,'refVideos':1},'changedWorkflowNodesAndKeys':changed,'note':'A/B picture + minimal necessary subject role bindings (not strict image-only causal contrast). GPU submission requires separate run step with Hive lease.'})
    print('PREPARED',name,'image',size,'sha',sha(c['image']),'prompt',sha(d/'prompt.txt'),'workflow',sha(d/'workflow_execution.json'),'nodesChanged',changed)
print('DONE no GPU / ComfyUI submissions')
