#!/usr/bin/env python3
"""WAR-96 X2: CPU-only control images derived from frozen X1 fused proposal."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageOps,ImageFont
import hashlib,json
R=Path(__file__).resolve().parents[1]
X=R.parent/'consistency-x1/run3_cpu_fused_r2'
O=R/'references'
assert not O.exists(), 'refuse overwrite'
j=json.loads((X/'reference-layout.json').read_text())
obj=j['objects']
assert {'north_table','east_door','key_K','blue_folder','documents'} <= {o['id'] for o in obj}
O.mkdir()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
img=Image.open(X/'front-rgb.png').convert('RGB')
main=ImageOps.fit(img,(1024,576),method=Image.Resampling.NEAREST)
main.save(O/'perspective-control.png',optimize=True)
plan=Image.new('RGB',(1024,576),(232,236,240));dr=ImageDraw.Draw(plan)
S=108; Cx=510;Cy=280
pt=lambda x,y:(round(Cx+x*S),round(Cy-y*S))
def box(o):
 a,b=o['box_min'],o['box_max']
 return (*pt(a[0],b[1]),*pt(b[0],a[1]))
dr.rectangle((*pt(-2.5,2),*pt(2.5,-2)),fill=(177,186,191))
for name in ['west_cabinet','west_shelf','visitor_chair','north_table','documents','blue_folder','key_K']:
 for o in obj:
  if o['id']!=name:continue
  if name=='visitor_chair' and o['box_min'][2]>.4:continue
  dr.rectangle(box(o),fill=tuple(o['color']),outline=(58,64,67),width=2)
wall=(64,77,86)
for a,b in [((-2.5,2),(2.5,2)),((-2.5,2),(-2.5,-2)),((-2.5,-2),(2.5,-2)),((2.5,2),(2.5,-.03)),((2.5,-.93),(2.5,-2))]:
 dr.line([pt(*a),pt(*b)],fill=wall,width=14)
dr.line([pt(2.5,-.93),pt(2.5,-.03)],fill=(148,211,166),width=9)
plan.save(O/'topdown-control.png',optimize=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
review=plan.copy();draw=ImageDraw.Draw(review)
for xy,label in [((480,3),'NORTH +Y'),((804,282),'EAST DOOR'),((310,65),'NORTH TABLE'),((350,115),'PAPER'),((540,120),'BLUE'),((650,100),'K'),((465,540),'SOUTH')]:
 draw.text(xy,label,font=font,fill=(16,32,45),stroke_width=2,stroke_fill='white')
review.save(O/'topdown-annotated-review.png',optimize=True)
rev=main.copy();draw=ImageDraw.Draw(rev);draw.rectangle((0,0,1024,37),fill=(236,241,245));draw.text((15,7),'SW to NE perspective - CPU heuristic proxy, NOT photoreal style',font=font,fill=(24,39,49));rev.save(O/'perspective-annotated-review.png',optimize=True)
record={'status':'CPU_REFERENCE_IMAGES','source':str(X/'reference-layout.json'),
'source_sha256':sha(X/'reference-layout.json'),'perspective_source_sha256':sha(X/'front-rgb.png'),
'room_dimensions_assumed_m':[5,4,2.8],'axes':'X east Y north Z up','model_input_order':['perspective-control.png','topdown-control.png'],
'caveat':'X1 script-fused estimated 3D boxes; references convey approximate layout only, not measured geometry or artistic appearance',
'files':{f.name:{'sha256':sha(f),'bytes':f.stat().st_size} for f in O.iterdir()}}
(R/'control-reference-manifest.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(record,ensure_ascii=False))