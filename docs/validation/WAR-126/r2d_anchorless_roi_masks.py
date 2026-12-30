#!/usr/bin/env python3
"""WAR-126 R2d input: Florence2 GPU offline boxes -> *anchor-free* GrabCut mask hypotheses.

Strict forbidden inputs: no WAR105 S3 anchors, no R2c seeded masks, no oracle
object IDs or S3 camera target. Use ONLY Florence2 boxes and source S4 PNGs.
A foreground seed at the *geometric center of each prediction box* is an
image-heuristic, NOT a model output or certified pixel boundary.
"""
from pathlib import Path
from PIL import Image,ImageDraw
from collections import Counter
import cv2,numpy as np,json,hashlib,time,statistics
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
root=Path('/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121')
old=json.loads((R/'r2c-florence-multiview-gpu-grounding.json').read_text())['results']
more=json.loads((R/'r2c-florence-middle-frames-gpu-grounding.json').read_text())['results']
rows=sorted([*old,*more],key=lambda o:(o['shot'],o['frame'],o['prompt']))
targets=['stone lantern','small stone bridge','bamboo fence','traditional tiled roof']
rows=[o for o in rows if o['prompt'] in targets]
assert len(rows)==32 and len({(o['shot'],o['frame'],o['prompt']) for o in rows})==32
assert {x['frame'] for x in rows}=={1,48,96,144}
images={}
outputdir=R/'r2d-anchorless-grabcut-masks'
outputdir.mkdir(exist_ok=True)
obs=[]
tic=time.perf_counter()
for row in rows:
    shot,frame,prompt=row['shot'],row['frame'],row['prompt']
    p=Path(row['image'])
    assert p.is_file()
    assert hashlib.sha256(p.read_bytes()).hexdigest()==row['imageSha256'],"S4 PNG SHA mismatch"
    key=(shot,frame)
    if key not in images:images[key]=cv2.imread(str(p),cv2.IMREAD_COLOR)
    img=images[key]
    assert img is not None and img.shape==(540,960,3)
    for i,bbox in enumerate(row['boxes']):
        x1,y1,x2,y2=[float(v) for v in bbox]
        w=max(1,x2-x1);h=max(1,y2-y1)
        # Impossible sub-pixel or far too huge masks require abstention.
        oversized=w*h/(960*540)>.55
        touchingBorder=x1<2 or y1<2 or x2>958 or y2>538
        padX=max(5,round(w*.14));padY=max(5,round(h*.13))
        rx0=max(0,int(x1)-padX);ry0=max(0,int(y1)-padY)
        rx1=min(959,int(x2)+padX);ry1=min(539,int(y2)+padY)
        frameMask=np.zeros((540,960),np.uint8)
        frameMask[ry0:ry1+1,rx0:rx1+1]=cv2.GC_PR_BGD
        bx0=max(0,int(x1));by0=max(0,int(y1));bx1=min(959,int(x2));by1=min(539,int(y2))
        frameMask[by0:by1+1,bx0:bx1+1]=cv2.GC_PR_FGD
        # Seed only from the model's own box center: no landmark, annotation,
        # segmentation model or 3D oracle. This may include background.
        cx=(x1+x2)/2;cy=(y1+y2)/2
        ax=max(1,int(w*.10));ay=max(1,int(h*.15))
        cv2.ellipse(frameMask,(round(cx),round(cy)),(ax,ay),0,0,360,cv2.GC_FGD,-1)
        bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
        start=time.perf_counter()
        status='HEURISTIC_MASK_UNVERIFIED'
        try:
            cv2.grabCut(img,frameMask,None,bg,fg,6,cv2.GC_INIT_WITH_MASK)
            seg=np.isin(frameMask,(cv2.GC_PR_FGD,cv2.GC_FGD)).astype('uint8')
        except Exception as e:
            seg=np.zeros((540,960),dtype='uint8')
            status='ERROR_'+str(e)[:70]
        pix=int(seg.sum())
        frac=pix/max(1,w*h)
        # No spatial oracle for selection. Area-based QC only.
        if pix<20 or frac>2.0 or oversized:
            status='REJECT_GEOMETRIC_OR_EMPTY'
        elif frac<.03:status='REJECT_TOO_SPARSE'
        outname=f'{shot}_f{frame:04d}_{prompt.replace(" ","-")}_b{i:02d}'
        imgPath=outputdir/(outname+'.png')
        binPath=outputdir/(outname+'.bin')
        Image.fromarray(seg*255).save(imgPath)
        (seg*255).tofile(binPath)
        record={'observationId':outname,'shot':shot,'frame':frame,'cameraKey':f'{shot}:{frame}',
           'label':prompt,'model':'Florence-2 phrase grounding on GPU (bbox only)',
           'maskGenerator':'geometric center seed + OpenCV GrabCut (CPU; not SAM)',
           'maskNoHumanAnchorUsed':True,'bbox':bbox,'maskScore':None,
           'sourcePng':str(p),'sourceImageSha256':row['imageSha256'],
           'sourceMaskSha256':hashlib.sha256(imgPath.read_bytes()).hexdigest(),
           'maskPng':str(imgPath),'maskBinary':str(binPath),'maskPixels':pix,
           'boxAreaFraction':round(w*h/(960*540),5),'maskVsBoxAreaFraction':round(frac,4),
           'boxTouchesImageBorder':touchingBorder,'status':status,
           'grabcutSeconds':round(time.perf_counter()-start,3)}
        obs.append(record)
        print('MASK',outname,pix,status,flush=True)
# Uncalibrated score placeholder (1.0) for upstream API but NOT used as true confidence.
valid=[x for x in obs if x['status']=='HEURISTIC_MASK_UNVERIFIED']
assert len(valid)>=6
for x in valid:
  x['scoreIsSyntheticPlaceholder']=True
  x['score']=1.0
  x['boxXYXY']=x['bbox']
  x['maskPixelCount']=x['maskPixels']
  x['sourceMaskSHA256']=x['sourceMaskSha256']
  x['maskFile']=x['maskPng']
  x['instance']=int(x['observationId'].split('_b')[-1])
manifest={'schema':'WAR126-R2d-anchorless-bbox-mask-v1','resolution':[960,540],
 'maskEncoding':'uint8 255 foreground','instances':valid,'confidenceIsSyntheticAPIPlaceholder':True,
 'forbiddenAnchorInputsChecked':True,
 'sourceGroundingFiles':['r2c-florence-multiview-gpu-grounding.json','r2c-florence-middle-frames-gpu-grounding.json'],
 'modelGeneratedMask':False,'humanSeedUsed':False,'automaticMaskHeuristicOnly':True,
 'countTotalCandidates':len(obs),'countPassedBasicHeuristics':len(valid)}
(R/'r2d-anchorless-mask-input.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
report={'stage':'R2d','kind':'no-anchor image heuristic after Florence BBox',
 'countTotalCandidates':len(obs),'countPassedBasicHeuristics':len(valid),
 'sourceCameraFrameCount':len(images),'sourceWordClasses':targets,
 'maskStatusCounts':dict(Counter(x['status'] for x in obs)),
 'modelGeneratedMask':False,'noPreexistingWAR105S3Anchors':True,
 'elapsedSeconds':round(time.perf_counter()-tic,3),'candidates':obs}
(R/'r2d-anchorless-2d-mask-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
# 4x2 contact sheet: original images with accepted masks overlaid & name labels.
sheet=Image.new('RGB',(1920,2240),'white')
for k,(shot,frame) in enumerate(sorted(images)):
    arr=images[(shot,frame)].copy()
    candidates=[x for x in obs if x['shot']==shot and x['frame']==frame and x['label'] in ('stone lantern','small stone bridge')]
    for t,x in enumerate(candidates):
        p=np.asarray(Image.open(x['maskPng']).convert('L'))>0
        color=np.array([(40,210,40),(45,175,235),(250,100,40),(180,50,245)][t%4][::-1],dtype=np.float32)
        arr[p]=(arr[p].astype(np.float32)*.48+color*.52).astype(np.uint8)
    img=Image.fromarray(cv2.cvtColor(arr,cv2.COLOR_BGR2RGB))
    d=ImageDraw.Draw(img)
    for t,x in enumerate(candidates):
        d.rectangle(x['bbox'],outline=['green','blue','orange','purple'][t%4],width=2)
        d.text((int(x['bbox'][0]),max(1,int(x['bbox'][1]-16))),x['label']+f" #{t} {x['status'][:7]}",fill='white',stroke_width=2,stroke_fill='black')
    col=k%2;row=k//2
    sheet.paste(img,(col*960,row*560+20))
    ImageDraw.Draw(sheet).text((col*960+5,row*560+2),f'{shot} frame {frame} / anchor-free',fill='black')
sheetPath=R/'r2d-anchorless-stone-bridge-overlay-8views.jpg'
sheet.save(sheetPath,quality=88)
print('DONE',len(obs),'valid',len(valid),'status',dict(Counter(x['status'] for x in obs)),'seconds',report['elapsedSeconds'],flush=True)
