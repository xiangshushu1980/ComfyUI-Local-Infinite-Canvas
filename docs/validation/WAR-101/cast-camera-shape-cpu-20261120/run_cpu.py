#!/usr/bin/env python3
"""WAR-101 CAST-inspired CPU-only synthetic camera/shape ablation.
No ML, Blender process, GPU, cloud, or production code.
Produces an explicit synthetic perspective camera and 3D geometry evidence.
"""
from __future__ import annotations
import hashlib, json, math, time
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT=Path(__file__).resolve().parent
W,H=360,240
TRUE_FOV=58.0
GT=dict(x=-0.23,z=4.45,yaw=30.0,scale=1.0)
EYE=np.array([0.,1.15,0.])
LOOK=np.array([0.,0.56,4.45])
FW=(LOOK-EYE);FW/=np.linalg.norm(FW)
RIGHT=np.array([1.,0.,0.])
UP=np.cross(FW,RIGHT)
MASK0=np.zeros((H,W),dtype=bool)

def camera(fov):
    fx=(W/2)/math.tan(math.radians(fov)/2)
    return dict(W=W,H=H,fx=fx,fy=fx,cx=W/2,cy=H/2,
                fov_x_deg=fov,coordinate='world right/up/forward; image u right/v down',
                eye=EYE.tolist(),target=LOOK.tolist(),metric='synthetic arbitrary units')

def boxes(kind):
    # A synthetic asymmetric chair made of a seat, legs and a recognizable backrest.
    b=[]
    def a(x,y,z,sx,sy,sz):b.append(((x,y,z),(sx,sy,sz)))
    a(0,.53,0,.84,.11,.76)
    for x in (-.35,.35):
        for z in (-.30,.30): a(x,.25,z,.08,.50,.08)
    if kind=='slats':
        for x in (-.375,.375):a(x,.97,.335,.075,.80,.08)
        for y in (.84,1.30):a(0,y,.335,.83,.075,.075)
        for x in (-.16,.10):a(x,1.08,.335,.047,.39,.065)
    elif kind=='panel':
        for x in (-.375,.375):a(x,.97,.335,.075,.80,.08)
        a(0,1.07,.335,.83,.50,.08)
    elif kind=='low':
        for x in (-.375,.375):a(x,.87,.335,.095,.61,.08)
        a(0,1.13,.335,.83,.11,.09)
    else:raise ValueError(kind)
    return b

def table_boxes():
    return [((.60,.66,3.83),(1.17,.11,.86)),
            ((.14,.34,3.54),(.07,.65,.07)),
            ((1.02,.34,3.54),(.07,.65,.07))]

def make_verts(center, size):
    x,y,z=center; sx,sy,sz=np.array(size)*.5
    return np.array([(x+i*sx,y+j*sy,z+k*sz)
        for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                      (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]],dtype=float)

FACES=((0,1,2,3),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(0,3,7,4))
def project(verts,fov):
    f=camera(fov)['fx']
    rel=verts-EYE
    z=rel@FW
    if np.any(z<=0.02):return None
    u=f*(rel@RIGHT)/z+W/2
    v=H/2-f*(rel@UP)/z
    return np.column_stack((u,v))

def chair_mask(kind,pose,fov):
    im=Image.new('L',(W,H),0); dr=ImageDraw.Draw(im)
    a=math.radians(pose['yaw']); ca,sa=math.cos(a),math.sin(a)
    for center,size in boxes(kind):
        verts=make_verts(center,size)*pose['scale']
        x,z=verts[:,0].copy(),verts[:,2].copy()
        verts[:,0]=ca*x+sa*z+pose['x']
        verts[:,2]=-sa*x+ca*z+pose['z']
        uv=project(verts,fov)
        if uv is not None:
            for face in FACES:
                dr.polygon([tuple(uv[k]) for k in face], fill=255)
    return np.array(im,dtype=np.uint8)>0

def occluder_mask():
    im=Image.new('L',(W,H),0);dr=ImageDraw.Draw(im)
    for center,size in table_boxes():
        uv=project(make_verts(center,size),TRUE_FOV)
        if uv is not None:
            for face in FACES:dr.polygon([tuple(uv[k]) for k in face],fill=255)
    return np.array(im,dtype=np.uint8)>0

OCC=occluder_mask()
TARGET=chair_mask('slats',GT,TRUE_FOV) & ~OCC

def visible(kind,pose,fov):
    return chair_mask(kind,pose,fov)&~OCC

def iou(a,b):
    return float(np.count_nonzero(a&b)/max(1,np.count_nonzero(a|b)))

eval_count=0
def score(kind,pose,fov):
    global eval_count
    eval_count+=1
    return iou(TARGET,visible(kind,pose,fov))

def optimize(kind,fov,init,rounds=3):
    p=dict(init);best=score(kind,p,fov)
    base=(.25,.42,19.0,.13)
    for level in range(rounds):
        steps=tuple(v*(.5**level) for v in base)
        for sweep in range(7):
            improved=False
            for key,step in zip(('x','z','yaw','scale'),steps):
                options=[]
                for delta in (-step,step):
                    v=p[key]+delta
                    if key=='z' and not(3.2<=v<=5.9):continue
                    if key=='scale' and not(.68<=v<=1.38):continue
                    if key=='yaw' and not(-120<=v<=120):continue
                    q=dict(p);q[key]=v
                    options.append((score(kind,q,fov),q))
                if options:
                    bq=max(options,key=lambda a:a[0])
                    if bq[0]>best+1e-8:
                        best,p=bq;improved=True
            if not improved:break
    return p,best

def save_rgb(name, chairmask, pred=None, occluder=True):
    im=np.empty((H,W,3),dtype=np.uint8)
    im[:]=[237,241,244]
    if pred is not None:
        im[chairmask & pred]=[57,150,91]
        im[chairmask & ~pred]=[207,74,68]
        im[pred & ~chairmask]=[71,112,203]
    else: im[chairmask]=[172,114,55]
    if occluder:im[OCC]=[100,122,142]
    Image.fromarray(im).save(OUT/name)

def run():
    t0=time.perf_counter()
    save_rgb('01_synthetic_reference.png', TARGET)
    Image.fromarray((TARGET*255).astype('uint8')).save(OUT/'02_visible_chair_mask.png')
    Image.fromarray((OCC*255).astype('uint8')).save(OUT/'03_occluder_mask.png')
    # Camera-only ablation: freeze 3D shape and pose, alter only FOV.
    camera_only=[]
    for fov in (46.,52.,58.,64.,70.):
        m=visible('slats',GT,fov);v=iou(TARGET,m)
        camera_only.append(dict(fov=fov,fixed_pose_iou=v))
        save_rgb('fov_%02d_overlay.png'%int(fov),TARGET,m,occluder=False)
    # Shape-only control: freeze same GT pose and true camera.
    shape_only=[]
    for kind in ('slats','panel','low'):
        v=score(kind,GT,TRUE_FOV)
        shape_only.append(dict(kind=kind,fixed_camera_pose_iou=v))
        save_rgb('shape_%s_overlay.png'%kind,TARGET,visible(kind,GT,TRUE_FOV),occluder=False)
    # Pose recovery: set an intentional initial offset, multi-start for yaw ambiguity.
    start=dict(x=GT['x']-.22,z=GT['z']+.36,yaw=-8.,scale=.88)
    rows=[]
    for fov in (46.,58.,70.):
        for kind in ('panel','slats'):
            best=None
            for initial_yaw in (-30.,20.,65.):
                candidate=dict(start,yaw=initial_yaw)
                pose,fit=optimize(kind,fov,candidate)
                if best is None or fit>best[1]:best=(pose,fit)
            pose,fit=best
            row=dict(fov=fov,kind=kind,mask_iou=fit,pose=pose,
                yaw_abs_error_deg=abs(pose['yaw']-GT['yaw']),
                scale_abs_error=abs(pose['scale']-GT['scale']),
                z_abs_error=abs(pose['z']-GT['z']))
            rows.append(row)
            save_rgb('fit_fov%02d_%s.png'%(int(fov),kind),TARGET,visible(kind,pose,fov),occluder=False)
    # A practical alternating geometry/pose proposal: first fit wrong shape, replace
    # geometry with best candidate under existing pose; then refit and repeat.
    init_p=next(row['pose'] for row in rows if row['fov']==TRUE_FOV and row['kind']=='panel')
    p=dict(init_p);shape='panel';trace=[]
    for iteration in range(4):
        alternatives=[(score(k,p,TRUE_FOV),k) for k in ('panel','low','slats')]
        _,shape=max(alternatives)
        p,fit=optimize(shape,TRUE_FOV,p,rounds=4)
        trace.append(dict(iteration=iteration,chosen_shape=shape,score=fit,pose=dict(p),
                          alternatives_at_before_pose={k:float(v) for v,k in alternatives}))
        if iteration>0 and trace[-1]['chosen_shape']==trace[-2]['chosen_shape'] and abs(trace[-1]['score']-trace[-2]['score'])<.001:
            break
    save_rgb('04_alternating_final.png',TARGET,visible(shape,p,TRUE_FOV),occluder=False)
    # Fair control from identical starting pose and optimizer budget.
    panel_only_pose,panel_only_iou=optimize('panel',TRUE_FOV,init_p,rounds=4)
    slats_only_pose,slats_only_iou=optimize('slats',TRUE_FOV,init_p,rounds=4)
    fair_control=dict(starting_pose=init_p,rounds=4,
        fixed_wrong_shape=dict(shape='panel',iou=panel_only_iou,pose=panel_only_pose),
        fixed_true_shape_oracle=dict(shape='slats',iou=slats_only_iou,pose=slats_only_pose),
        alternating=dict(shape=shape,iou=trace[-1]['score'],pose=p),
        note='Alternation selecting correct shape does not by itself prove an improvement over an oracle true-shape optimizer')
    output=dict(experiment='WAR-101 CAST-inspired Camera-Pose-Shape CPU synthetic A/B',
                truth=dict(camera=camera(TRUE_FOV),chair_shape='slats',pose=GT,
                   occluder='known fixed synthetic table nearer than chair'),
                case_definition=dict(camera_only='same mesh/pose vary fov',shape_only='same K/pose vary mesh',
                     pose_fit='same image visible mask: fixed shape and FOV, optimize x,z,yaw,scale',
                     alternation='best mesh candidate at current pose, then reoptimize pose; repeated',
                     evaluation='image silhouette IoU; no world 3D GT inference from source image'),
                camera_only=camera_only,shape_only=shape_only,pose_recovery=rows,
                alternation_trace=trace,fair_control=fair_control,counters=dict(objective_evaluations=eval_count,
                          wall_seconds=round(time.perf_counter()-t0,3)),
                reproducibility='python3 run_cpu.py; requires numpy and Pillow; no randomness',
                limitations=['synthetic cuboids, not Blender and not CAST ObjectGen/AlignGen',
                  '2D mask is not independent real-world 3D ground truth',
                  'scale/Z gauge ambiguous in monocular image',
                  'occluder represented by fixed nearer-table screen mask, not exact per-triangle z-buffer',
                  'discrete local optimizer and shape candidate set are not exhaustive',
                  'metric truth exists only by synthetic design'])
    (OUT/'result.json').write_text(json.dumps(output,ensure_ascii=False,indent=2))
    hashes={}
    for fp in OUT.iterdir():
        if fp.is_file() and fp.name not in ('sha256.json','run.log'):
            hashes[fp.name]=hashlib.sha256(fp.read_bytes()).hexdigest()
    (OUT/'sha256.json').write_text(json.dumps(hashes,indent=2))
    print(json.dumps(dict(camera_only=camera_only,shape_only=shape_only,
                          pose_recovery=rows,alternation_trace=trace,
                          fair_control=fair_control,counters=output['counters']),ensure_ascii=False,indent=2))
if __name__=='__main__':run()
