#!/usr/bin/env python3
"""Create small review contact sheets from frozen S13 CPU result PNGs."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
HERE=Path(__file__).resolve().parent
GROUPS={
 '05_fov_contact_sheet.png':[
 ('46°  IoU .292','fov_46_overlay.png'),
 ('52°  IoU .519','fov_52_overlay.png'),
 ('58°  IoU 1.000  GT','fov_58_overlay.png'),
 ('64°  IoU .534','fov_64_overlay.png'),
 ('70°  IoU .329','fov_70_overlay.png')],
 '06_shape_contact_sheet.png':[
 ('true slats 1.000','shape_slats_overlay.png'),
 ('wrong panel .811','shape_panel_overlay.png'),
 ('wrong low .702','shape_low_overlay.png')],
 '07_fit_contact_sheet.png':[
 ('wrong K46, slats .839','fit_fov46_slats.png'),
 ('K58, panel .681','fit_fov58_panel.png'),
 ('K58, slats init .739','fit_fov58_slats.png'),
 ('K58, shape swap .930','04_alternating_final.png')]
}
for out,items in GROUPS.items():
    comp=Image.new('RGB',(360*len(items),270),(247,247,247))
    dr=ImageDraw.Draw(comp)
    for i,(label,name) in enumerate(items):
        dr.text((360*i+8,8),label,fill=(25,25,25),font=ImageFont.load_default())
        comp.paste(Image.open(HERE/name).convert('RGB'),(360*i,30))
    comp.save(HERE/out)
    print(out,comp.size)
