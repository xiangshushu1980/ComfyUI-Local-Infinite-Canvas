"""Postprocess only Blender-emitted PNG masks; no AI estimation or 3D inference."""
import hashlib,json,sys
from pathlib import Path
from PIL import Image,ImageFilter,ImageOps
DIR=Path(__file__).resolve().parents[1]/sys.argv[1]
assert sys.argv[1] in {"run1","run2"}
assert DIR.is_dir()
views={}
for view in ["main","reverse","top"]:
    rgb=DIR/(view+".png")
    mask=DIR/(view+"-mask.png")
    if not rgb.is_file() or not mask.is_file():
        raise FileNotFoundError(str(rgb)+" / "+str(mask))
    img=Image.open(rgb).convert("RGB")
    pixels=list(img.getdata())
    white=sum(min(p)>245 for p in pixels)/len(pixels)
    per_channel=[round(sum(p[i] for p in pixels)/len(pixels),2) for i in range(3)]
    im=Image.open(mask).convert("RGB")
    edges=im.filter(ImageFilter.FIND_EDGES).convert("L")
    # Threshold produces a B/W silhouette/semantic boundary sketch from Blender's own color mask.
    lines=edges.point(lambda x:0 if x>60 else 255,"L")
    target=DIR/(view+"-outline.png")
    assert not target.exists()
    lines.save(target)
    views[view]={"rgb_white_near_fraction":round(white,6),
                 "rgb_mean":per_channel,"semantic_mask_sha256":hashlib.sha256(mask.read_bytes()).hexdigest(),
                 "outline_sha256":hashlib.sha256(target.read_bytes()).hexdigest()}
report={"kind":"WAR96-image-qc","revision":sys.argv[1],
        "method":"PIL RGB values and edge threshold from Blender semantic color mask",
        "limitations":"Outline is a derivative 2D edge display, not verified hidden geometry; emission colors are not pixel-exact integer ID masks",
        "views":views}
out=DIR/"image-qc.json"
assert not out.exists()
out.write_text(json.dumps(report,ensure_ascii=False,sort_keys=True,indent=2)+"\n")
print(json.dumps(report,ensure_ascii=False,indent=2))
