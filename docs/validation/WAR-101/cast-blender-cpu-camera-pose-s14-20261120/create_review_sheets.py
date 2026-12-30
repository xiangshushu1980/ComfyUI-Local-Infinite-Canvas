#!/usr/bin/env python3
"""S14 review sheets, PNG from real Blender CPU reference and CPU projection comparisons."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=Path(__file__).resolve().parent
groups={
 '05_blender_reference_gallery.png':[
  ('GT slats + table','ref_occluded_blender_cycles_cpu.png'),
  ('GT slats clear','ref_clear_blender_cycles_cpu.png'),
  ('GT slats side camera','ref_side_blender_cycles_cpu.png'),
  ('GT slats yaw -35','ref_negative_yaw_blender_cycles_cpu.png'),
  ('GT panel backrest','ref_panel_gt_blender_cycles_cpu.png')],
 '06_fov_frozen_pose.png':[(a,'fov_'+a+'.png') for a in ('46','52','58','64','70')],
 '07_shape_candidates.png':[
  ('Occluded slats','shape_slats_occluded.png'),
  ('Occluded panel','shape_panel_occluded.png'),
  ('Occluded low','shape_low_occluded.png'),
  ('Clear slats','shape_slats_clear.png'),
  ('Clear panel','shape_panel_clear.png'),
  ('Clear low','shape_low_clear.png')],
 '08_fair_shape_fit.png':[
  ('Fixed wrong panel','fair_fixed_wrong.png'),
  ('Correct mesh oracle','fair_true_oracle.png'),
  ('Shape swap + refit','fair_alternating.png')],
 '09_heldout_side.png':[
  ('Heldout GT geometry','side_holdout_gt.png'),
  ('Wrong panel','side_holdout_wrong_panel.png'),
  ('True slats oracle','side_holdout_true_oracle.png'),
  ('Alternating','side_holdout_alternating.png')],
 '10_two_more_gt_cases.png':[
  ('Yaw -35, slats','ref_negative_yaw_blender_cycles_cpu.png'),
  ('Yaw -35, fitted slats','cross_negative_yaw_slats.png'),
  ('Yaw -35, fitted panel','cross_negative_yaw_panel.png'),
  ('Panel GT','ref_panel_gt_blender_cycles_cpu.png'),
  ('Panel GT, fitted panel','cross_panel_true_shape_panel.png'),
  ('Panel GT, fitted slats','cross_panel_true_shape_slats.png')],
}
for dest,items in groups.items():
 cols=3;rows=(len(items)+cols-1)//cols
 cw,ch=450,350
 img=Image.new('RGB',(cols*cw,rows*ch),'#f1f3f4')
 dr=ImageDraw.Draw(img)
 for j,(label,name) in enumerate(items):
  source=Image.open(p/name).convert('RGB')
  source.thumbnail((430,320),Image.Resampling.LANCZOS)
  x=j%cols*cw+(cw-source.width)//2;y=j//cols*ch+29
  img.paste(source,(x,y))
  dr.text((j%cols*cw+12,j//cols*ch+8),label,fill='#212121')
 img.save(p/dest)
 print(dest,img.size)
