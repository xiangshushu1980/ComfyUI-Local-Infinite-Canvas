#!/usr/bin/env python3
"""WAR-101 CPU: fit existing WAR-96 014 chair PROXY shape to DA3 visible chair anchors.
No source/production writes. This is a conditional geometry proof, NOT verified Agent A/B.
"""
import json, hashlib, time, math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
H=Path(__file__).resolve().parent
BASE=H.parents[1]/'WAR-96'/'experiment-012-dining-props'
j=json.loads((H/'result.json').read_text())
assert j['sourceSha256']==hashlib.sha256((BASE/'qwen_source.png').read_bytes()).hexdigest()
assert not (H/'proxy-pose-result.json').exists()
t0=time.perf_counter()
n=np.asarray(j['floorPlane']['normalDA3'])
d=float(j['floorPlane']['offset'])
O=-d*n
e1=np.array([1.,0.,0.]);e1-=n*(e1@n);e1/=np.linalg.norm(e1)
e2=np.cross(n,e1);basis=np.array([e1,e2,n])
def into(p):
    return (np.asarray(p)-O)@basis.T
def back(p):
    return np.asarray(p)@basis+O
camera=j['da3SelfCameraFit']
fx,fy,cx,cy=[camera[k] for k in ('fx','fy','cx','cy')]
def proj(p):
    p=np.asarray(p)
    z=np.maximum(-p[...,2],1e-7)
    return np.stack([fx*p[...,0]/z+cx,-fy*p[...,1]/z+cy],axis=-1)
names=['near_rail','near_post_left','near_post_right']
observed=np.stack([into(j['parts'][k]['medianDA3']) for k in names])
# Exact dimensions/centers of WAR-96 blender_build_layered_from_proposal.make_chair:
# seat (0,0,.47), back (0,-.29,.79) size(.48,.08,.54), 4 legs.
# Corresponding near-chair rail/post visible anchor points are APPROXIMATE SURFACE ANCHORS,
# not exact matches to original solid back slab (input is a slatted chair).
model=np.array([[0,-.29,1.02],[-.20,-.29,.78],[+.20,-.29,.78]])
weights=np.array([1.0,.7,.7]);weights/=weights.sum()
def rotate_xy(v,theta):
    c=np.cos(theta);s=np.sin(theta)
    return np.stack([c*v[...,0]-s*v[...,1],s*v[...,0]+c*v[...,1]],axis=-1)
def predict(theta,scale,basexy,points):
    xy=scale*rotate_xy(np.asarray(points)[...,:2],theta)+np.asarray(basexy)
    z=scale*np.asarray(points)[...,2]
    return np.concatenate([xy,np.asarray(z)[...,None]],axis=-1)
def score(P,target=observed):
    # error in DA3-relative units, unweighted 3D distance per anchor
    return np.linalg.norm(P-target,axis=-1)
# Seed: rail height gives scale, paired posts give horizontal heading.
theta0=np.arctan2(observed[2,1]-observed[1,1],
                   observed[2,0]-observed[1,0])
scale0=float(observed[0,2]/model[0,2])
seedxy=observed[0,:2]-scale0*rotate_xy(model[0,:2],theta0)
seed=predict(theta0,scale0,seedxy,model)
# Grid search over yaw, uniform scale; solve optimal XY translation analytically.
# Height anchors are part of the score; floor z=0 remains hard constrained.
ths=np.deg2rad(np.arange(-180,180,1,dtype=float))
scs=np.linspace(.28,.60,161)
TH,SC=np.meshgrid(ths,scs,indexing='ij')
xy=np.stack([SC[...,None]*(np.cos(TH)[...,None]*model[None,None,:,0]-
                          np.sin(TH)[...,None]*model[None,None,:,1]),
             SC[...,None]*(np.sin(TH)[...,None]*model[None,None,:,0]+
                          np.cos(TH)[...,None]*model[None,None,:,1])],axis=-1)
basexy=np.sum(weights[None,None,:,None]*(observed[None,None,:,:2]-xy),axis=2)
xyzfit=np.concatenate([xy+basexy[:,:,None,:],
              SC[:,:,None,None]*np.broadcast_to(model[None,None,:,2,None],(len(ths),len(scs),len(model),1))],axis=-1)
loss=np.sum(weights[None,None,:]*np.sum((xyzfit-observed[None,None,:,:])**2,axis=-1),axis=2)
ii,jj=np.unravel_index(np.argmin(loss),loss.shape)
theta1=float(TH[ii,jj]);scale1=float(SC[ii,jj])
bestxy=basexy[ii,jj];fitted=xyzfit[ii,jj]
# Secondary mirror solution is meaningful because single-view rear/front ambiguous.
mirrortheta=(theta1+np.pi+np.pi)%(2*np.pi)-np.pi
mirrorxy=observed[0,:2]-scale1*rotate_xy(model[0,:2],mirrortheta)
mirror=predict(mirrortheta,scale1,mirrorxy,model)
# Holdout: visible seat patch is not entire seat centroid; test as weak diagnostic only.
seat=into(j['parts']['near_seat']['medianDA3'])
def seat_error(theta,s,xy):
    pred=predict(theta,s,xy,[[0,0,.47]])[0]
    return {'DA3CenterDistance':float(np.linalg.norm(seat-pred)),
      'XYDistanceDA3':float(np.linalg.norm(seat[:2]-pred[:2])),
      'heightErrorDA3':float(abs(seat[2]-pred[2])),
      'projectedCenterDistancePx':float(np.linalg.norm(proj(back(seat))-proj(back(pred)))),
      'predictedProxySeatCameraXYZ':back(pred).tolist()}
def matrix_info(theta,scale,xy):
    return {'rootDA3FloorFrame':list(map(float,[*xy,0])),
      'yawDegInDA3FloorFrame':float(np.rad2deg(theta)),
      'uniformScaleInDA3RelativeUnitsPerProxyMeter':float(scale)}
# Make actual geometric representation of the same proxy (each component separate OBJ 'o').
def boxes():
    yield ('seat',(0,0,.47),(.48,.52,.09))
    yield ('back',(0,-.29,.79),(.48,.08,.54))
    for xi in (-.165,.165):
        for yi in (-.185,.185):
            yield ('leg_%s_%s'%('L' if xi<0 else 'R','B' if yi<0 else 'F'),
                   (xi,yi,.22),(.045,.045,.43))
edge=[(0,1),(1,2),(2,3),(3,0),(4,5),(5,6),(6,7),(7,4),(0,4),(1,5),(2,6),(3,7)]
face=[(1,2,3,4),(5,6,7,8),(1,2,6,5),(2,3,7,6),(3,4,8,7),(4,1,5,8)]
def cube_vertices(center,size):
    a,b,c=np.asarray(size)/2
    return np.asarray([[-a,-b,-c],[a,-b,-c],[a,b,-c],[-a,b,-c],
                       [-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c]])+np.asarray(center)
def overlay_and_export(label,theta,scale,root):
    im=Image.open(BASE/'qwen_source.png').convert('RGB')
    dr=ImageDraw.Draw(im)
    out=['# WAR-101 visible-guide proxy: SAME 014 chair dimensions, DA3-relative frame, NOT metric.']
    count=0
    for name,center,size in boxes():
        v=cube_vertices(center,size)
        P=back(predict(theta,scale,root,v))
        uv=proj(P)
        out.append('o chair_left_near_'+name)
        for vert in P:out.append('v '+' '.join('%.9f'%float(x) for x in vert))
        for ff in face:
            out.append('f '+' '.join(str(count+k) for k in ff))
        count+=8
        c=(255,30,35) if name=='back' else ((0,216,255) if name=='seat' else (245,190,25))
        for a,b in edge:
            dr.line([tuple(map(float,uv[a])),tuple(map(float,uv[b]))],fill=c,width=2)
    for name,p in zip(names,observed):
        u=proj(back(p));x,y=map(int,u)
        dr.ellipse([x-5,y-5,x+5,y+5],outline=(20,240,20),width=2)
    for p in [seat]:
        x,y=map(int,proj(back(p)));dr.ellipse([x-5,y-5,x+5,y+5],outline=(255,0,255),width=2)
    dr.text((10,10),label+'  red=back cyan=seat gold=legs green=observed anchors magenta=seat patch',
            fill=(12,12,12),stroke_width=2,stroke_fill=(245,245,245))
    im.save(H/(label+'-proxy-source-view-overlay.png'))
    (H/(label+'-chair-proxy.obj')).write_text('\n'.join(out)+'\n')
    return int(count)
countA=overlay_and_export('A-rail-init',theta0,scale0,seedxy)
countB=overlay_and_export('B-geometry-fit',theta1,scale1,bestxy)
res={'status':'CONDITIONAL_DA3_PROXY_ANCHOR_FIT_NOT_ORIGINAL_AGENT_AB',
 'inputResultSha256':hashlib.sha256((H/'result.json').read_bytes()).hexdigest(),
 'method':'Fixed source DA3 camera; 014 chair-proxy dimensions; floor-hard-constraint; fit 3 visible local anchors by yaw, scale, XY translation; seat patch held out.',
 'original014AgentBaselineComparable':False,
 'whyNot':'Original 014 camera is a different manually positioned Blender camera, Agent room <-> DA3 source room similarity/calibration is unproven; do not call this superior to Agent.',
 'anchorNames':names,'observedAnchorDA3FloorFrame':observed.tolist(),
 'proxyAnchorLocalMeterAssumptions':model.tolist(),
 'A':{'pose':matrix_info(theta0,scale0,seedxy),
      'anchorRMSEDA3':float(np.sqrt(np.mean(score(seed)**2))),
      'anchorErrorPerPartDA3':score(seed).tolist(),
      'heldOutSeatPatch':seat_error(theta0,scale0,seedxy)},
 'B':{'pose':matrix_info(theta1,scale1,bestxy),
      'anchorRMSEDA3':float(np.sqrt(np.mean(score(fitted)**2))),
      'anchorErrorPerPartDA3':score(fitted).tolist(),
      'heldOutSeatPatch':seat_error(theta1,scale1,bestxy)},
 'mirrorAlternative':{'pose':matrix_info(mirrortheta,scale1,mirrorxy),
      'anchorRMSEDA3':float(np.sqrt(np.mean(score(mirror)**2)))},
 'meshComponents':6,'meshVerticesEachExport':countB,
 'sourceCameraIsDA3SelfFitNotRealMetric':True,'floorIsDA3RelativeNotMetric':True,
 'limitations':['No original 014 comparison due missing camera/world registration',
 'Solid proxy back differs from reference slatted chair, so silhouette IoU is not an isolated pose metric',
 'Three anchors are visible partial surfaces, not independent 3D geometry truth',
 'Seat patch is not full seat center; its holdout error is diagnostic only',
 'DA3 depth can warp, hidden legs and true physical scale unresolved',
 'OBJ is composed of separate named components, but Blender re-import/edit not yet tested'] }
res['wallSeconds']=round(time.perf_counter()-t0,3)
(H/'proxy-pose-result.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':res['status'],'A_RMSE':res['A']['anchorRMSEDA3'],
 'B_RMSE':res['B']['anchorRMSEDA3'],'A_seat_px':res['A']['heldOutSeatPatch']['projectedCenterDistancePx'],
 'B_seat_px':res['B']['heldOutSeatPatch']['projectedCenterDistancePx'],
 'bestPose':res['B']['pose'],'duration':res['wallSeconds']},ensure_ascii=False))
