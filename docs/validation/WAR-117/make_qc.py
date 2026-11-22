#!/usr/bin/env python3
"""WAR-117: five timestamp video comparison, with frozen Picture side by side. No GPU."""
from pathlib import Path
from PIL import Image,ImageDraw
import subprocess,io,sys,hashlib
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation')
BASE=ROOT/'WAR-105/studio11-strong-edit-20261122'
OUT=ROOT/'WAR-117'
NAME=sys.argv[1]
assert NAME in ('A_picture_wabisabi','B_picture_equipment')
d=OUT/NAME
old='A_wabisabi' if NAME=='A_picture_wabisabi' else 'B_coffee_bar'
source=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4')
images={'A_picture_wabisabi':OUT/'inputs/A_wabisabi_kam_idris.jpg','B_picture_equipment':OUT/'inputs/B_coffee_equipment_crop.jpg'}
variants=[('Original 3DGS',source),('Prompt only',BASE/old/(old+'_H3.mp4')),('Picture + video',d/(NAME+'_H3.mp4'))]
for n,p in variants:assert p.is_file(),(n,str(p))
assert images[NAME].is_file()
times=[0.2,1.4,2.6,3.8,5.4]
W,H=460,286
canvas=Image.new('RGB',(W*4,H*len(times)),(239,241,244));draw=ImageDraw.Draw(canvas)
pic=Image.open(images[NAME]).convert('RGB')
pic.thumbnail((W-12,H-34))
for i,t in enumerate(times):
    for j,(n,p) in enumerate(variants):
        raw=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True,check=True,timeout=50).stdout
        frame=Image.open(io.BytesIO(raw)).convert('RGB');frame.thumbnail((W-10,H-32))
        x=j*W+(W-frame.width)//2;y=i*H+(H-30-frame.height)//2
        canvas.paste(frame,(x,y));draw.text((j*W+8,i*H+H-21),f'{n} | {t:.1f}s',fill=(18,27,38))
    canvas.paste(pic,(3*W+(W-pic.width)//2,i*H+(H-30-pic.height)//2))
    draw.text((3*W+8,i*H+H-21),f'Frozen Picture 1 | {t:.1f}s',fill=(18,27,38))
dst=d/'QC_4cols_5times.jpg'
assert not dst.exists(),'Do not overwrite QC result'
canvas.save(dst,quality=91,optimize=True)
print('QC',dst,'bytes',dst.stat().st_size,'sha256',hashlib.sha256(dst.read_bytes()).hexdigest())
