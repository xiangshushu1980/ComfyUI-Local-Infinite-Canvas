#!/usr/bin/env python3
"""WAR-117 B-clean: use SAME B prompt and workflow, ONLY replace Picture1 RGB with RMBG2 neutral composite."""
from pathlib import Path
from PIL import Image,ImageStat
import json,hashlib,shutil
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-117')
OLD=ROOT/'B_picture_equipment'
D=ROOT/'B_clean_object'
CUT=D/'B_rmbg2_cutout.png'
MASK=D/'B_rmbg2_mask.png'
OUT=D/'B_clean_object_neutral.png'
CI=Path('/home/sean/projects/ComfyUI/input/WAR117_B_clean_object_neutral.png')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert not OUT.exists()
assert sha(CUT)=='d253f7d94b05bba43dd5751064f4b0c126e408d50d7c786d55808bb58df3c9eb'
assert sha(MASK)=='1d7c1f3d9d3fd8150fa36690efc874f1778a1ee8a8cdddb0f718b8efabe5c07a'
with Image.open(CUT) as src:
    assert src.mode=='RGBA' and src.size==(1800,1685)
    neutral=Image.new('RGBA',src.size,(244,243,239,255))
    neutral.alpha_composite(src)
    neutral.convert('RGB').save(OUT,optimize=True)
assert OUT.is_file()
if CI.exists():assert sha(CI)==sha(OUT),'INPUT COLLISION'
else:shutil.copy2(OUT,CI)
baseline=json.loads((OLD/'workflow_execution.json').read_text())
wf=json.loads(json.dumps(baseline))
assert wf['21']['inputs']['image']=='WAR117_B_picture_equipment.jpg'
wf['21']['inputs']['image']=CI.name
assert wf['5']['inputs']['ref_images.ref_image_0']==['21',0]
assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
wf['15']['inputs']['filename_prefix']='WAR-117/B-clean-object/B_clean_object_H3_seed34001'
assert not (D/'workflow_execution.json').exists()
(D/'workflow_execution.json').write_text(json.dumps(wf,ensure_ascii=False,indent=2)+'\n')
oldprompt=(OLD/'prompt.txt').read_bytes()
assert not (D/'prompt.txt').exists()
(D/'prompt.txt').write_bytes(oldprompt)
def jsonsave(p,o):
    assert not p.exists()
    p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
oldfree=json.loads((OLD/'execution_freeze.json').read_text())
assert sha(OLD/'prompt.txt')==oldfree['promptSha256']
assert sha(OLD/'workflow_execution.json')==oldfree['workflowSha256']
assert (D/'outcome_rmbg.json').exists()
jsonsave(D/'execution_freeze.json',{'variant':'B_clean_object','baselinePath':str(OLD),'sourceSha256':oldfree['sourceSha256'],'comfyInput':oldfree['comfyInput'],'pictureInput':str(CI),'pictureSHA256':sha(CI),'pictureCutoutSHA256':sha(CUT),'pictureMaskSHA256':sha(MASK),'originalPictureSHA256':oldfree['pictureSHA256'],'promptSha256':sha(D/'prompt.txt'),'workflowSha256':sha(D/'workflow_execution.json'),'baselinePromptSHA256':sha(OLD/'prompt.txt'),'baselineWorkflowSHA256':sha(OLD/'workflow_execution.json'),'parameters':oldfree['parameters'],'changeFromPrevious':'ONLY node21 LoadImage filename and SaveVideo output prefix; Prompt and all H3 settings byte identical','newPictureSize':[1800,1685],'neutralBgRGB':[244,243,239],'backgroundRemovalModel':'RMBG-2.0'})
print('PREPARED',D,'INPUT',sha(CI),'PROMPT',sha(D/'prompt.txt'),'OLD_PROMPT',sha(OLD/'prompt.txt'),'WORKFLOW',sha(D/'workflow_execution.json'))
