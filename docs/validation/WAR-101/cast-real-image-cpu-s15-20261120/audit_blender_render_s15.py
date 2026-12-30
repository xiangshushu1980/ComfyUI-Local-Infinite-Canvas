#!/usr/bin/env python3
"""Compare actual native 1024x576 Blender CPU render ALPHA against frozen
YOLO11m near-left chair mask. Independent of optimization proxy drawing.
"""
from pathlib import Path
import json,hashlib
import numpy as np,cv2
from PIL import Image,ImageDraw
P=Path(__file__).resolve().parent
S7=P.parent/'da3-yolo-modelscope-segmentation-20261120/yolo11m-seg'
SRC=P.parent.parent/'WAR-96/experiment-012-dining-props/qwen_source.png'
# avoid fragile path via directory:
ROOT=P.parents[3]
SRC=ROOT/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
frozen=json.loads((P/'real_image_fit_result.json').read_text())
assert hashlib.sha256(SRC.read_bytes()).hexdigest()==frozen['source_sha256']
original=np.asarray(Image.open(SRC).convert('RGB'))
target=(np.asarray(Image.open(S7/'chair_01.png').convert('L'))>127)
table=(np.asarray(Image.open(S7/'dining_table_02.png').convert('L'))>127)
valid=~table
target=target&valid
results={}
images=[]
for kind in ('S9_original_proxy','slats','panel','low'):
 rp=P/f'blender_source_{kind}.png'
 pixels=np.asarray(Image.open(rp).convert('RGBA'))
 pred=(pixels[:,:,3]>127)&valid
 iou=float(np.count_nonzero(pred&target)/max(1,np.count_nonzero(pred|target)))
 results[kind]=dict(blender_render_native_iou=iou,target_pixels=int(target.sum()),
    predicted_pixels=int(pred.sum()),pred_inside_table_mask_px=int(((pixels[:,:,3]>127)&table).sum()),
    mask_rgb_source='S7 frozen YOLO11m near-left chair_01; not manual GT')
 img=original.copy()
 overlay=pixels[:,:,:3]
 alpha=(pixels[:,:,3:4].astype('float32')/255)*.60
 img=(img*(1-alpha)+overlay*alpha).astype(np.uint8)
 contour,_=cv2.findContours(target.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 cv2.drawContours(img,contour,-1,(255,208,26),2)
 Image.fromarray(img).save(P/f'blender_real_source_overlay_{kind}.png')
 images.append((kind,Image.fromarray(img).resize((640,360))))
best=max(results,key=lambda x:results[x]['blender_render_native_iou'])
# compact review sheet with all 4 actual Blender source overlaid on Qwen RGB
sheet=Image.new('RGB',(1280,780),(25,25,25))
draw=ImageDraw.Draw(sheet)
for n,(kind,img) in enumerate(images):
 x=n%2*640;y=n//2*390
 sheet.paste(img,(x,y+24))
 draw.text((x+8,y+6),f'{kind}  Blender alpha / YOLO IoU {results[kind]["blender_render_native_iou"]:.3f}',fill='white')
sheet.save(P/'review_real_qwen_blender_candidates.png')
# separate evidence view source, source visible mask, side-angle geometry (side is not GT)
side=Image.open(P/'blender_side_slats.png').convert('RGBA')
review=Image.new('RGB',(1024*2,576*2),(40,40,40))
review.paste(Image.open(SRC).convert('RGB'),(0,0))
vis=np.zeros((576,1024,3),np.uint8);vis[:]=[232,232,232];vis[target]=[60,140,85]
review.paste(Image.fromarray(vis),(1024,0))
review.paste(Image.open(P/'blender_real_source_overlay_slats.png').convert('RGB'),(0,576))
bg=Image.new('RGB',side.size,(225,230,233));bg.paste(side,mask=side.getchannel('A'))
review.paste(bg,(1024,576))
review.resize((1280,720)).save(P/'review_real_source_target_mesh_side.png')
o=dict(status='BLENDER_NATIVE_RENDER_ALPHA_COMPARED_TO_FROZEN_YOLO_MASK',
 blenders_exported_camera='S9 DA3 self camera (estimated, NOT GT)',
 source_size=[1024,576],results=results,best_shape=best,
 render_alpha_threshold=127,
 limitations=['Same frozen YOLO mask used for selecting candidate and for final metric; no held-out real GT',
     'Blender Cycles CPU emission alpha is an actual 3D mesh silhouette, not convex hull proxy',
     'No independent photographic K or 3D truth; score does not prove metric dimensions',
     'Camera center mismatch below ~1pixel by Blender audit; real image is Qwen generated'])
(P/'blender_render_comparison.json').write_text(json.dumps(o,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(dict(best=best,results=results),indent=2,ensure_ascii=False))
