"""S12 present the actual Blender workbench renders, same cameras across four candidates."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
H=Path(__file__).resolve().parent
s9=json.loads((H.parent/"da3-chair-yolo-spatial-pose-20261120"/"result.json").read_text())
s11=json.loads((H.parent/"da3-chair-da3-anchor-holdout-20261120"/"result.json").read_text())
labels=[
 ("A_mask_only","A | YOLO contour | no extra DA3 anchors","IoU 0.835 | yaw -45.9 deg"),
 ("B_all_DA3","B | YOLO + all 3 DA3 anchors","IoU 0.814 | yaw -44.5 deg"),
 ("C_stable_two","C | YOLO + rail + left post","IoU 0.822 | yaw -44.8 deg"),
 ("D_yaw_ambiguous","D | YOLO + rail + right post","IoU 0.807 | yaw -79.3 deg")]
font=ImageFont.load_default()
files={}
for kind in ["original","side"]:
    im0=Image.open(H/(labels[0][0]+"_"+kind+"_blender.png")).convert("RGB")
    w,h=im0.size
    panel=Image.new("RGB",(w*2,(h+54)*2),(26,26,26))
    for i,(name,title,subtitle) in enumerate(labels):
        pic=Image.open(H/(name+"_"+kind+"_blender.png")).convert("RGB")
        assert pic.size==im0.size
        x=(i%2)*w;y=(i//2)*(h+54)
        panel.paste(pic,(x,y+54))
        dr=ImageDraw.Draw(panel)
        dr.text((x+15,y+11),title,fill="white",font=font)
        dr.text((x+15,y+29),subtitle,fill="white",font=font)
    path=H/("four_candidates_"+kind+"_actual_blender.png")
    assert not path.exists()
    panel.save(path)
    files[path.name]={"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"pixels":list(panel.size)}
out={"status":"S12_ACTUAL_BLENDER_WORKBENCH_CONTACT_SHEETS","files":files,"noIndependent3DGT":True}
p=H/"contact-sheets.json";assert not p.exists()
p.write_text(json.dumps(out,indent=2)+"\n")
print(json.dumps(out),flush=True)
