#!/usr/bin/env python3
"""S16 independent image audit: isolated/joint Blender 5.2 Cycles CPU RGBA
versus previously frozen YOLO11m masks. No further fitting or inference.
"""
from pathlib import Path
import json,numpy as np,cv2
from PIL import Image,ImageDraw
P=Path(__file__).resolve().parent
S7=P.parent/'da3-yolo-modelscope-segmentation-20261120/yolo11m-seg'
SRC=P.parents[3]/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
R=json.loads((P/'multi_object_result.json').read_text())
base=np.asarray(Image.open(SRC).convert('RGB'))
H,W=base.shape[:2]
names=list(R['selected'])
masks={}
isolated={}
def iou(a,b):return float((a&b).sum()/max(1,int((a|b).sum())))
for name in names:
 j=R['selected'][name]
 idx={'chair_front_left':1,'chair_front_right':0,'chair_back_left':5,'dining_table':2}[name]
 sel='chair_'+str(idx).zfill(2)+'.png' if name.startswith('chair') else 'dining_table_02.png'
 tar=np.asarray(Image.open(S7/sel).convert('L'))>127
 a=np.asarray(Image.open(P/('blender_isolated_'+name+'.png')).convert('RGBA'))
 p=a[:,:,3]>127
 isolated[name]=p
 masks[name]=tar
assert len(isolated)==4
isolated_overlap=np.zeros((H,W),dtype=np.uint8)
for v in isolated.values():isolated_overlap+=v.astype('uint8')
multi=np.asarray(Image.open(P/'blender_joint_3chairs_1table.png').convert('RGBA'))
valid=multi[:,:,3]>127
# Use most frequent nontransparent RGB color from each actual isolated Blender
# render. Every emitted object uses a distinct emission material.
palette={}
for name in names:
 pix=np.asarray(Image.open(P/('blender_isolated_'+name+'.png')).convert('RGBA'))
 good=pix[:,:,3]>245
 cc=np.unique(pix[good,:3],axis=0,return_counts=True)
 pal=cc[0][np.argmax(cc[1])].astype(float)
 palette[name]=pal
print('S16_ISOLATED_PALETTE',palette,flush=True)
stack=np.stack([palette[n] for n in names]).astype(float)
rgb=multi[:,:,:3].astype(float)
dist=((rgb[:,:,None,:]-stack[None,None,:,:])**2).sum(axis=-1)
idx=np.argmin(dist,axis=-1)
joint={name:valid&(idx==i) for i,name in enumerate(names)}
metrics={}
for name in names:
 iso=isolated[name]
 predicted=joint[name]
 target=masks[name]
 # Chair fitting was trained with frozen S7 table semantic mask excluded.
 # Report both raw full image and same exclusion policy; otherwise back-left
 # looks like a false render failure because its assumed hidden legs extend
 # into the predicted table region.
 prior_valid=(~masks['dining_table']) if name.startswith('chair') else np.ones((H,W),bool)
 metrics[name]=dict(
  isolated_render_IoU_with_YOLO_full=float(iou(iso,target)),
  joint_render_visible_IoU_with_YOLO_full=float(iou(predicted,target)),
  isolated_render_IoU_with_YOLO=float(iou(iso&prior_valid,target&prior_valid)),
  joint_render_visible_IoU_with_YOLO=float(iou(predicted&prior_valid,target&prior_valid)),
  proxy_mask_scoring_policy='table_semantic_mask_excluded_for_chairs',
  hidden_proxy_pixels_inside_table_mask=int((iso&~prior_valid).sum()),
  isolate_pixels=int(iso.sum()),
  joint_visible_pixels=int(predicted.sum()),
  lost_to_other_objects_pixels=int((iso&~predicted).sum()),
  YOLO_mask_pixels=int(target.sum()),
  isolated_overlap_missed_area=int((iso&(~target)).sum()),
  projected_2D_proxy_IoU_previous=R['native_mask_fit_metrics'][name]['iou_native_1024'],
  note='same-image YOLO pseudo-label; not independent GT')
# visualize separate target / isolated / joint source overlay
palette_vis={'chair_front_left':(226,82,57),'chair_front_right':(54,168,93),
 'chair_back_left':(71,100,235),'dining_table':(226,196,46)}
def paint(mask_set):
 im=base.astype(float).copy()
 for name in names:
  m=mask_set[name]
  im[m]=im[m]*.43+np.asarray(palette_vis[name])*.57
 return Image.fromarray(np.uint8(np.clip(im,0,255)))
paint(masks).save(P/'review_source_frozen_YOLO_3chairs_1table.png')
paint(isolated).save(P/'review_individual_blender_masks_overlay.png')
paint(joint).save(P/'review_joint_visible_blender_overlay.png')
panel=Image.new('RGB',(1280,800),(240,240,241))
sheet=[('Qwen · original',Image.fromarray(base)),
 ('YOLO · 3 chairs + table',paint(masks)),
 ('Blender isolated positions · overlays',paint(isolated)),
 ('Blender joint visible layers',paint(joint)),
 ('Blender full joint render',Image.open(P/'blender_joint_3chairs_1table.png').convert('RGBA')),
 ('Unresolved proxy-overlap · magenta',Image.open(P/'four_object_projection_conflicts_magenta.png').convert('RGB'))]
dr=ImageDraw.Draw(panel)
for i,(label,image) in enumerate(sheet):
 x=(i%2)*640; y=(i//2)*265
 if image.mode=='RGBA':
  white=Image.new('RGB',image.size,(240,240,240));white.paste(image,mask=image.getchannel('A'));image=white
 image=image.convert('RGB').resize((632,236),Image.Resampling.LANCZOS)
 panel.paste(image,(x+4,y+24));dr.text((x+9,y+6),label,fill=(20,20,20))
panel.save(P/'chapter_s16_six_panel_review.png')
out=dict(status='S16_BLENDER_ISOLATED_AND_JOINT_CPU_MASK_AUDIT',
  input_images=[str(x[1]) for x in sheet[:0]],
  palette={k:v.astype(int).tolist() for k,v in palette.items()},
  per_object_metrics=metrics,
  independently_rendered_pixels_overlap=int((isolated_overlap>1).sum()),
  union_isolated_pixels=int((isolated_overlap>0).sum()),
  joint_visible_pixels=int(valid.sum()),
  isolated_total_pixels=sum(int(x.sum()) for x in isolated.values()),
  note='Ground truth still unavailable: YOLO per-instance masks are generated pseudo-labels; this audit checks Blender inter-object visibility vs them, not physical accuracy',
  limitations=['Colors classified by nearest per-object dominant emission RGB; no object ID pass',
     'All true depth layers of Qwen reference remain unknown',
     'Unconstrained per-object fit can intersect in 3D; model primitives are hypothetical',
     'Joint render uses shared DA3-estimated K, not independently calibrated camera'])
(P/'joint_render_audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('S16_JOINT_AUDIT',json.dumps(dict(metrics={k:{x:round(v[x],4) if isinstance(v[x],float) else v[x] for x in ('isolated_render_IoU_with_YOLO','joint_render_visible_IoU_with_YOLO','lost_to_other_objects_pixels')} for k,v in metrics.items()},
 overlap_pixels=out['independently_rendered_pixels_overlap'],joint_pixels=out['joint_visible_pixels']),ensure_ascii=False),flush=True)
