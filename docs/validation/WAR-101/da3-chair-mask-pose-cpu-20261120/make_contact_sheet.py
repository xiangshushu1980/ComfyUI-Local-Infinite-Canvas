#!/usr/bin/env python3
"""WAR-101 quick visual audit: source, refined mask, unoptimized and fitted proxy."""
from pathlib import Path
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent
B=H.parents[1]/'WAR-96'/'experiment-012-dining-props'
target=H/'review-contact-sheet.png'
assert not target.exists()
files=[
 (B/'qwen_source.png','Reference: immutable 012 source'),
 (H/'refined-core-mask-overlay.png','Tighter human-guided part cores'),
 (H/'A-rail-init-proxy-source-view-overlay.png','A: rail-based initialization'),
 (H/'B-geometry-fit-proxy-source-view-overlay.png','B: 3-anchor geometry fit / NOT Agent baseline')]
sheet=Image.new('RGB',(2048,1220),'white')
draw=ImageDraw.Draw(sheet)
for i,(p,caption) in enumerate(files):
    x=(i%2)*1024;y=(i//2)*610
    sheet.paste(Image.open(p).convert('RGB'),(x,y+30))
    draw.text((x+12,y+8),caption,fill=(0,0,0))
sheet.save(target)
print(target)
