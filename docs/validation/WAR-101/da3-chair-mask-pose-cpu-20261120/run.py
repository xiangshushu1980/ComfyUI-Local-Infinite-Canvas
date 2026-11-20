#!/usr/bin/env python3
"""WAR-101 CPU-only human-guided tighter visible-part masks + DA3 plane diagnostics.

Not an automatic instance-segmentation model. New outputs written only to this folder.
The WAR-96 frozen input and previous WAR-101 results remain read-only.
"""
import json, struct, hashlib, time
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

HERE=Path(__file__).resolve().parent
BASE=HERE.parents[1]/'WAR-96'/'experiment-012-dining-props'
SRC=BASE/'qwen_source.png'
GLB=BASE/'da3_run_01/surface.glb'
OUT=HERE/'result.json'
assert not OUT.exists(), 'Frozen results exist: do not overwrite'
t0=time.perf_counter()
im=Image.open(SRC).convert('RGB'); W,H=im.size
raw=GLB.read_bytes(); assert raw[:4]==b'glTF'
jl=struct.unpack_from('<I',raw,12)[0];gl=json.loads(raw[20:20+jl]);buf=20+jl+8
def read(key,dim):
    a=gl['accessors'][gl['meshes'][0]['primitives'][0]['attributes'][key]]
    v=gl['bufferViews'][a['bufferView']]
    return np.frombuffer(raw,dtype='<f4',count=a['count']*dim,
      offset=buf+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,dim).astype('float64')
xyz=read('POSITION',3);uv=read('TEXCOORD_0',2)
px=np.clip(np.round(uv*[W,H]).astype(int),[0,0],[W-1,H-1])
rgb=np.asarray(im,dtype=np.int16)
r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
wood=(r>=58)&(r<205)&(r>g+13)&(g>b+4)&(b<145)

# Hand-drawn core polygons, distinct visible parts, excluding broad table/chair seams.
# No claim that these masks cover the whole chair, especially hidden surfaces or legs.
POLY={
 'near_rail':[(125,288),(142,285),(248,346),(255,355),(252,369),(235,358),(141,311),(132,302)],
 'near_slat_left':[(156,331),(174,339),(225,461),(212,459),(199,426)],
 'near_slat_right':[(219,365),(234,373),(287,501),(270,501),(258,472)],
 'near_post_left':[(126,289),(145,305),(202,482),(216,529),(201,523),(162,408)],
 'near_post_right':[(239,373),(256,380),(307,517),(299,527),(279,499)],
 'near_seat':[(212,521),(239,503),(282,482),(303,488),(322,516),(295,547),(255,554),(218,540)],
 'far_rail':[(230,178),(355,146),(363,155),(367,181),(244,212),(237,197)],
 'far_slat_left':[(252,196),(271,189),(290,246),(274,251)],
 'far_slat_right':[(304,178),(325,172),(339,238),(323,244)]
}
colors=[(230,30,50),(35,220,50),(35,85,230),(0,220,205),(220,40,210),
 (240,180,15),(245,75,20),(45,240,240),(155,100,230)]
def poly_mask(poly):
    m=Image.new('1',(W,H),False);ImageDraw.Draw(m).polygon(poly,fill=True)
    return np.asarray(m,dtype=bool)
masks={name:poly_mask(poly) for name,poly in POLY.items()}
sets={name:m[px[:,1],px[:,0]] & wood[px[:,1],px[:,0]] for name,m in masks.items()}

# Floor candidate uses exactly frozen prior ROI, not new independent metric reference.
floor_polys=[[(869,467),(1023,516),(1023,575),(859,575)],
             [(0,562),(118,519),(162,573),(0,575)]]
floor_pixels=np.logical_or.reduce([poly_mask(p) for p in floor_polys])
floor_pts=xyz[floor_pixels[px[:,1],px[:,0]]]
rng=np.random.default_rng(101)
best=np.zeros(len(floor_pts),dtype=bool)
for _ in range(200):
    trio=floor_pts[rng.choice(len(floor_pts),3,replace=False)]
    n=np.cross(trio[1]-trio[0],trio[2]-trio[0])
    a=np.linalg.norm(n)
    if a<1e-7:continue
    n/=a;delta=-n@trio[0]
    inliers=np.abs(floor_pts@n+delta)<.008
    if inliers.sum()>best.sum():best=inliers
f=floor_pts[best]
_,sing,vh=np.linalg.svd(f-f.mean(0),full_matrices=False)
up=vh[-1];up*=1 if up[1]>=0 else -1
floor_delta=-up@f.mean(0); origin=-floor_delta*up
x0=np.array([1.,0.,0.]);x0-=up*(x0@up);x0/=np.linalg.norm(x0)
y0=np.cross(up,x0)
basis=np.array([x0,y0,up])
def frame(pts):
    return (np.asarray(pts)-origin)@basis.T
def linefit(P):
    if len(P)<8:return None
    _,sv,vt=np.linalg.svd(P-P.mean(0),full_matrices=False)
    delta=P-P.mean(0)
    orth=np.linalg.norm(delta-np.outer(delta@vt[0],vt[0]),axis=1)
    return vt[0],orth
def planefit(P):
    if len(P)<8:return None
    _,sv,vt=np.linalg.svd(P-P.mean(0),full_matrices=False)
    return {'rmsDA3':float(sv[-1]/np.sqrt(len(P))),
       'normalVsFloorAbsDot':float(abs(vt[-1]@up)),
       'normalDA3':vt[-1].tolist()}
out=im.copy();draw=ImageDraw.Draw(out)
result={'status':'HUMAN_GUIDED_VISIBLE_PART_MASK_DIAGNOSTIC_NO_FULL_CHAIR_POSE',
 'sourceSha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),
 'glbSha256':hashlib.sha256(raw).hexdigest(),
 'imageSize':[W,H], 'floorPlane':{'normalDA3':up.tolist(),'offset':float(floor_delta),
    'inliers':int(best.sum()),'total':len(floor_pts),
    'rmsDA3':float(sing[-1]/np.sqrt(len(f)))},
 'parts':{}}
refined={}
for idx,(name,poly) in enumerate(POLY.items()):
    mask=sets[name].copy()
    P=xyz[mask]
    # 3D local line gate for elongated rail/slat/post, not for seat polygon.
    removed=0
    if 'seat' not in name:
        fit=linefit(P)
        if fit:
            _,orth=fit
            tol=max(.022,float(np.percentile(orth,70))*1.6)
            accepted=orth<=tol
            if accepted.sum()>=.4*len(P):
                ix=np.flatnonzero(mask)
                mask[ix[~accepted]]=False
                removed=int((~accepted).sum())
    refined[name]=mask
    P=xyz[mask]
    h=frame(P)[:,2]
    l=linefit(P)
    stats={'rawMaskPoints':int(sets[name].sum()),'refinedPoints':int(mask.sum()),
      'removedByLocal3DOutlierGate':removed,'corePolygon':poly,
      'floorRelativeHeightQ05Q50Q95DA3':np.percentile(h,[5,50,95]).tolist(),
      'plane':planefit(P)}
    if l:
        stats['lineDirectionDA3']=l[0].tolist()
        stats['lineVsFloorNormalAbsDot']=float(abs(l[0]@up))
    result['parts'][name]=stats
    col=colors[idx]
    draw.line(poly+[poly[0]],fill=col,width=2)
    Q=px[mask]
    for x,y in Q[::max(1,len(Q)//220)]:
        draw.ellipse((int(x)-1,int(y)-1,int(x)+1,int(y)+1),fill=col)
out.save(HERE/'refined-core-mask-overlay.png')
for prefix in ['near','far']:
    combined=np.logical_or.reduce([mask for name,mask in refined.items() if name.startswith(prefix)])
    result[prefix+'Union']={'uniqueVisiblePoints':int(combined.sum()),
       'floorHeightQ05Q50Q95DA3':np.percentile(frame(xyz[combined])[:,2],[5,50,95]).tolist()}
    pts=xyz[combined]
    with (HERE/(prefix+'-refined-visible-points.ply')).open('w') as fh:
        fh.write('ply\nformat ascii 1.0\nelement vertex '+str(len(pts))+
                 '\nproperty float x\nproperty float y\nproperty float z\nend_header\n')
        for p in pts: fh.write('%.8f %.8f %.8f\n'%tuple(p))
# DA3 self-projection fit, NOT an independently calibrated photographic camera.
depth=-xyz[:,2];valid=depth>1e-5
A=np.column_stack((xyz[valid,0]/depth[valid],np.ones(valid.sum())))
fx,cx=np.linalg.lstsq(A,uv[valid,0]*W,rcond=None)[0]
B=np.column_stack((-xyz[valid,1]/depth[valid],np.ones(valid.sum())))
fy,cy=np.linalg.lstsq(B,uv[valid,1]*H,rcond=None)[0]
p2=np.column_stack((fx*xyz[valid,0]/depth[valid]+cx,
                    -fy*xyz[valid,1]/depth[valid]+cy))
err=np.sqrt(np.mean((p2-uv[valid]*[W,H])**2,axis=0))
result['da3SelfCameraFit']={'fx':float(fx),'fy':float(fy),
    'cx':float(cx),'cy':float(cy),'internalReprojectionRMSPx':err.tolist(),
    'claim':'GLB consistency only; not source physical camera ground truth'}
# How much of the previously selected chair survives tighter masks?
previous_file=HERE.parent/'da3-local-chair-extension-20261120'/'result.json'
previous=json.loads(previous_file.read_text())
result['oldNearCandidateCount']=previous['near_leftUnion']['uniqueVisiblePoints']
result['oldFarCandidateCount']=previous['far_leftUnion']['uniqueVisiblePoints']
for name in ('near_rail','near_slat_left','near_slat_right','near_post_left','near_post_right','near_seat'):
    P=xyz[refined[name]]
    center=np.median(P,axis=0)
    result['parts'][name]['medianDA3']=center.tolist()
result['limits']=[
 'Manual visible-part core masks are NOT automatic semantic segmentation or whole-chair instance masks.',
 'Original broad 2960/1428 points were NOT ground-truth labels; smaller count is not measured accuracy gain.',
 'Planar ground is internally consistent; floor is DA3-relative, not metric.',
 'No source camera intrinsics verified against real-world photo.',
 'No Agent Blender-room registration, final 6D pose, or original 014 A/B claim.',
 'Invisible chair backs/legs are not reconstructed from this input.'
]
result['wallSeconds']=round(time.perf_counter()-t0,3)
OUT.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'status':result['status'],'oldNear':result['oldNearCandidateCount'],
 'nearNew':result['nearUnion']['uniqueVisiblePoints'],'oldFar':result['oldFarCandidateCount'],
 'farNew':result['farUnion']['uniqueVisiblePoints'],'cameraRMS':err.tolist(),
 'seatFloorDot':result['parts']['near_seat']['plane']['normalVsFloorAbsDot'],
 'elapsed':result['wallSeconds']},ensure_ascii=False))
