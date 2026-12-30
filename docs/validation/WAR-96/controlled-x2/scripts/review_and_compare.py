#!/usr/bin/env python3
"""WAR-96 X2 reviewed by ChatGPT using visible images, NOT a blind VLM test."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
R=Path(__file__).resolve().parents[1]
A=R.parent/'image-guided-a1/execution_01/output-00.png'
X=R/'native_run_01/output-00.png'
A_SHA='ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca'
X_SHA='f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(A)==A_SHA and sha(X)==X_SHA
assert not (R/'visual-review.json').exists() and not (R/'comparison-a1-x2.png').exists()
a=Image.open(A).convert('RGB');x=Image.open(X).convert('RGB')
assert a.size==x.size==(1024,576)
canvas=Image.new('RGB',(2048,676),(237,239,241));canvas.paste(a,(0,52));canvas.paste(x,(1024,52))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
draw=ImageDraw.Draw(canvas)
draw.text((20,12),'A1  FREE GENERATION  /  NO IMAGE CONTROL',font=font,fill=(23,42,54))
draw.text((1040,12),'X2  PERSPECTIVE + TOPDOWN CONTROL',font=font,fill=(23,42,54))
draw.text((20,637),'Same seed (96111802), but prompts differ. Visual comparison, NOT causal A/B isolation.',font=small,fill=(30,47,55))
canvas.save(R/'comparison-a1-x2.png',optimize=True)
review={
 'reviewType':'ChatGPT visual review of native PNGs with known spatial brief; NOT independent blind VLM extraction or user approval',
 'resultSha256':X_SHA,'baselineA1Sha256':A_SHA,
 'singleImage':True,'noPeopleVisible':True,
 'observations':{
  'north_table':{'status':'VISIBLE_MATCH','evidence':'one long table sits on image rear wall, mapped to north by control plan'},
  'east_door':{'status':'VISIBLE_MATCH','evidence':'one door on visually perpendicular RIGHT-side wall, not the table rear wall; visible distinct corner'},
  'paper_stack':{'status':'VISIBLE_PARTIAL','evidence':'one flat stack or pad of white papers on tabletop; individual sheets not clearly separated'},
  'blue_folder':{'status':'VISIBLE_MATCH_WITH_ID_UNCERTAINTY','evidence':'one blue flat rectangular item on tabletop; folder identity inferred from color and context'},
  'unique_key_K':{'status':'VISIBLE_MATCH','evidence':'one silver key-shaped object with ring and blade on tabletop, right of blue folder; size may be a little emphasized for readability'},
  'support_relation':{'status':'VISUALLY_PLAUSIBLE','evidence':'paper, blue folder and key rest on table without visible floating; not full-mesh contact proof'},
  'secondary_furniture':{'status':'VISIBLE_MATCH','evidence':'one empty chair in front/south of table, western low cabinet and tall shelf'},
  'walkway':{'status':'VISUALLY_CLEAR','evidence':'floor space between right door and table appears unobstructed; no actual clearance measurement'},
  'topology_3d_truth':{'status':'NOT_PROVEN','evidence':'single Qwen image cannot prove hidden walls, metric dimensions or reverse-angle consistency'},
  'photorealism':{'status':'MIXED','evidence':'believable furniture dimensions and lighting but sparse, stylized CG-like box furniture relative to A1 photographic look; possible white-model style leakage'}
 },
 'comparisonWithA1':{
  'door_table_wall_separation':'A1 FAIL (same visible rear wall) -> X2 VISIBLE MATCH (perpendicular side wall)',
  'key_identifiability':'A1 NOT RELIABLY IDENTIFIABLE -> X2 clearly key-shaped',
  'spatial_control':'X2 visibly closer to reference placement; cannot separate image-reference effect from changed detailed prompt',
  'scale':'Both show plausible furniture scale; X2 key slightly oversized for legibility',
  'aesthetic':'A1 has more photographic realism and natural shading; X2 is cleaner and spatially legible but visibly geometric/CG-like',
  'evidence_limit':'single matched seed, changed prompts and two references, no controlled ablation or repeat-seed distribution'
 },
 'overall':'X2_CONTROLLED_SINGLE_IMAGE_VISIBLE_CONSTRAINTS_PASS_WITH_AESTHETIC_CAVEAT; NOT_APPROVED_AS_3D_TRUTH',
 'next':'publish to Canvas and have user visually review; later 3D/DA3/Blender consistency verification, no automatic model replacement'
}
(R/'visual-review.json').write_text(json.dumps(review,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'review':sha(R/'visual-review.json'),'comparison':sha(R/'comparison-a1-x2.png'),'assessment':review['overall']},ensure_ascii=False))