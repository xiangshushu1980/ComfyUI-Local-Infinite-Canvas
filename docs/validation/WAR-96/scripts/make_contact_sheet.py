"""Compose existing Blender evidence; never substitute/generated views."""
import hashlib
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1]/"run2"
rows=[("RGB",["main.png","reverse.png","top.png"]),
      ("Semantic masks",["main-mask.png","reverse-mask.png","top-mask.png"]),
      ("Outline derivatives",["main-outline.png","reverse-outline.png","top-outline.png"])]
W,H=640,400
band=34
out=Image.new("RGB",(W*3,(H+band)*3),(245,246,248))
d=ImageDraw.Draw(out)
for r,(kind,files) in enumerate(rows):
    for col,f in enumerate(files):
        im=Image.open(root/f).convert("RGB")
        assert im.size==(W,H)
        x=col*W;y=r*(H+band)
        d.text((x+10,y+8),f"{kind} - {['main','reverse','top'][col]}",fill=(20,20,20))
        out.paste(im,(x,y+band))
target=root/"contact-sheet.png"
assert not target.exists()
out.save(target)
print(target, "sha256="+hashlib.sha256(target.read_bytes()).hexdigest())
