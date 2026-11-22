#!/usr/bin/env python3
"""WAR-117 B ablation: five timestamps × (video source, prompt-only B, photo B, clean B, original Picture, clean Picture)."""
from pathlib import Path
from PIL import Image,ImageDraw
import subprocess,io,hashlib,json
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation')
WAR105=ROOT/'WAR-105/studio11-strong-edit-20261122'
WAR117=ROOT/'WAR-117'
D=WAR117/'B_clean_object'
cases=[
('Source Video',Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4')),
('Prompt-only',WAR105/'B_coffee_bar/B_coffee_bar_H3.mp4'),
('Picture original',WAR117/'B_picture_equipment/B_picture_equipment_H3.mp4'),
('Picture RMBG',D/'B_clean_object_H3.mp4')
]
original=WAR117/'inputs/B_coffee_equipment_crop.jpg'
clean=D/'B_clean_object_neutral.png'
for n,p in cases:assert p.is_file(),str(p)
assert original.is_file() and clean.is_file()
times=[0.2,1.4,2.6,3.8,5.4]
W,H=430,260
canvas=Image.new('RGB',(W*6,H*5),'#eef1f3')
d=ImageDraw.Draw(canvas)
for i,t in enumerate(times):
 for j,(name,p) in enumerate(cases):
  raw=subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True,timeout=35,check=True).stdout
  im=Image.open(io.BytesIO(raw)).convert('RGB')
  im.thumbnail((W-8,H-26))
  x=W*j+(W-im.width)//2;y=H*i+(H-26-im.height)//2
  canvas.paste(im,(x,y))
  d.text((W*j+7,H*i+H-20),f'{name} | {t:.1f}s',fill='#151515')
 for j,(name,p) in enumerate([('Original Picture',original),('RMBG neutral Picture',clean)],start=4):
  with Image.open(p) as img:im=img.convert('RGB')
  im.thumbnail((W-12,H-30))
  canvas.paste(im,(W*j+(W-im.width)//2,H*i+(H-26-im.height)//2))
  d.text((W*j+7,H*i+H-20),name,fill='#151515')
out=D/'B_clean_qc_6cols_5times.jpg'
assert not out.exists()
canvas.save(out,quality=89,optimize=True)
digest=hashlib.sha256(out.read_bytes()).hexdigest()
print('QC',out,'BYTES',out.stat().st_size,'SHA256',digest,flush=True)
