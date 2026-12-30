#!/usr/bin/env python3
"""WAR126 R2c: Florence2 text box -> GrabCut candidate mask (CPU) on four S4 frames.
Prior WAR105 S3 manually annotated stone-lantern 3D anchor used for *box selection
and external consistency check*, not inference/training or independent ground truth.
This is NOT Florence referring-expression segmentation, SAM, or verified object mask.
"""
import os,json,math,time,hashlib
from pathlib import Path
import cv2,numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image,ImageDraw
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
DATA=json.loads((ROOT/'r2c-florence-multiview-grounding.json').read_text())
CAM=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121')
A=json.loads(Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json').read_text())
lantern=next(x for x in A['anchors'] if x['name']=='stone_lantern')
top=np.array(lantern['top']['medianXYZ'])
bottom=np.array(lantern['bottom']['medianXYZ'])
outDir=ROOT/'r2c-stone-lantern-seeded-masks';outDir.mkdir(exist_ok=True)
f=960*28/36
t0=time.perf_counter()
out=[]
canvas=Image.new('RGB',(1920,1120),'white');cd=ImageDraw.Draw(canvas)
for rowi,(shot,frame) in enumerate([('A_push',1),('A_push',144),('D_truck',1),('D_truck',144)]):
    info=next(x for x in json.loads((CAM/(shot+'_trajectory.json')).read_text())['frames'] if x['frame']==frame)
    w,x,y,z=info['quatWXYZ'];R=Rotation.from_quat([x,y,z,w])
    def project(X):
        p=R.inv().apply(X-np.array(info['xyz']))
        return np.array([480+f*p[0]/(-p[2]),270-f*p[1]/(-p[2])])
    targetTop=project(top);targetBottom=project(bottom)
    targetCenter=(targetTop+targetBottom)/2
    candidate=next(x for x in DATA['results'] if x['shot']==shot and x['frame']==frame and x['prompt']=='stone lantern')
    assert len(candidate['boxes'])>=1
    def boxdist(box):
       center=np.array([(box[0]+box[2])/2,(box[1]+box[3])/2])
       return float(np.linalg.norm(center-targetCenter))
    chosen=min(candidate['boxes'],key=boxdist)
    d=boxdist(chosen)
    img=cv2.imread(candidate['image'],cv2.IMREAD_COLOR)
    assert img is not None and img.shape==(540,960,3)
    x1,y1,x2,y2=map(float,chosen)
    padX=max(8,int((x2-x1)*.2));padY=max(8,int((y2-y1)*.15))
    xx=max(0,int(x1)-padX);yy=max(0,int(y1)-padY)
    xend=min(960,int(x2)+padX);yend=min(540,int(y2)+padY)
    rect=(xx,yy,max(1,xend-xx),max(1,yend-yy))
    mask=np.full(img.shape[:2],cv2.GC_BGD,dtype=np.uint8)
    # Seeded GrabCut: prior manually located S3 stone lantern 3D top/bottom;
    # this is a human-guided ROI, not automatic text-to-mask.
    mask[yy:yend,xx:xend]=cv2.GC_PR_BGD
    bx1,by1,bx2,by2=[int(v) for v in chosen]
    mask[max(0,by1):min(540,by2),max(0,bx1):min(960,bx2)]=cv2.GC_PR_FGD
    countSeed=0
    for tt in (0.18,0.36,0.54,0.72,0.88):
        point=targetTop*(1-tt)+targetBottom*tt
        uu,vv=[int(round(v)) for v in point]
        if bx1+2<=uu<bx2-2 and by1+2<=vv<by2-2:
            cv2.circle(mask,(uu,vv),2,cv2.GC_FGD,-1)
            countSeed+=1
    bgd=np.zeros((1,65),np.float64);fgd=np.zeros((1,65),np.float64)
    begin=time.perf_counter()
    try:
        assert countSeed>=2,"Anchor seed not inside candidate bbox"
        cv2.grabCut(img,mask,None,bgd,fgd,6,cv2.GC_INIT_WITH_MASK)
        fg=np.where((mask==2)|(mask==0),0,1).astype(np.uint8)
        status='HEURISTIC_MASK'
    except cv2.error as exc:
        fg=np.zeros(img.shape[:2],dtype=np.uint8);status='GRABCUT_ERROR '+str(exc)[:120]
    pix=int(fg.sum())
    coverage=pix/max(1,(rect[2]*rect[3]))
    if pix<15 or coverage>.94:
        status='REJECT_LOW_OR_OVERFULL_MASK'
    # All mask outputs, including rejected, preserved for QA; no promotion.
    maskpath=outDir/f'{shot}_f{frame:04d}_stone-lantern-seeded.png'
    Image.fromarray(fg*255).save(maskpath)
    binary=outDir/f'{shot}_f{frame:04d}_stone-lantern-seeded.bin'
    (fg*255).tofile(binary)
    over=img.copy()
    over[fg>0]=(over[fg>0].astype(np.float32)*.5+np.array([40,255,40])*.5).astype(np.uint8)
    vis=Image.fromarray(cv2.cvtColor(over,cv2.COLOR_BGR2RGB))
    draw=ImageDraw.Draw(vis)
    draw.rectangle(chosen,outline=(255,80,20),width=3)
    draw.rectangle((xx,yy,xend,yend),outline=(0,255,120),width=2)
    for xy,color in [(targetTop,(255,30,30)),(targetBottom,(60,80,255))]:
        u,v=[int(round(p)) for p in xy]
        draw.ellipse((u-6,v-6,u+6,v+6),outline=color,width=3)
    px=(rowi%2)*960;py=(rowi//2)*560
    canvas.paste(vis,(px,py+20))
    cd.text((px+10,py+2),f'{shot} frame {frame} | Florence bbox + GrabCut (unverified)',fill='black')
    item={
     'shot':shot,'frame':frame,'observationId':f'{shot}-f{frame}-stone-lantern',
     'label':'stone lantern','sourceType':'Florence-2 phrase grounding + prior S3 anchor selected box + OpenCV GrabCut',
     'modelConfidence':None,'maskScoreNotCalibrated':True,
     'modelPrompt':'stone lantern',
     'allCandidateBoxes':candidate['boxes'],'selectedBoundingBox':chosen,
     'anchorProjectionTopXY':targetTop.tolist(),'anchorProjectionBottomXY':targetBottom.tolist(),
     'anchorProjectionMidXY':targetCenter.tolist(),'bboxCenterResidualVsPriorAnchorPx':round(d,3),
     'sourcePng':candidate['image'],'sourceImageSHA256':candidate['imageSha256'],
     'grabCutRectXYWH':list(rect),'pixels':pix,'areaFractionWithinRect':round(coverage,4),
     'status':status,'maskFile':str(maskpath),'maskBinary':str(binary),
     'maskSHA256':hashlib.sha256(maskpath.read_bytes()).hexdigest(),
     'timeSeconds':round(time.perf_counter()-begin,3)
    }
    out.append(item)
    print('LANTERN_BOX_MASK',json.dumps({k:item[k] for k in ['shot','frame','selectedBoundingBox','bboxCenterResidualVsPriorAnchorPx','pixels','areaFractionWithinRect','status']},ensure_ascii=False),flush=True)
dest=ROOT/'r2c-stone-lantern-seeded-overlay.jpg';canvas.save(dest,quality=88)
report={'stage':'R2c','method':'text-grounded ROI + manually preselected S3 anchor seeded GrabCut',
 'maskIsAutomaticOpenVocabSegmentation':False,
 'modelTextGrounding':'Florence-2-base-ft CPU',
 'modelIndependentTrue3DLabels':False,
 'sourceSceneUnits':'courtyard BU not meters',
 'results':out,'overlay':str(dest),
 'totalSeconds':round(time.perf_counter()-t0,3)}
(ROOT/'r2c-stone-lantern-seeded-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('R2C_LANTERN_MASK_COMPLETE',len(out),report['totalSeconds'],flush=True)
