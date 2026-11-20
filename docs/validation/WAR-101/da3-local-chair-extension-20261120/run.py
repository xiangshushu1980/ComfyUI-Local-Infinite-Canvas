#!/usr/bin/env python3
"""Independent local CPU check: multi-part DA3 point extraction for occluded vs visible chairs.
Manual polygon ROIs are intentionally approximate; NOT a complete instance segmentation/pose estimate.
"""
import json,struct,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
here=Path(__file__).resolve().parent
assert not (here/'result.json').exists(), 'Frozen output exists; run in a fresh isolated directory'
base=here.parents[1]/'WAR-96'/'experiment-012-dining-props'
src=base/'qwen_source.png'; glb=base/'da3_run_01/surface.glb'
original=here.parents[0]/'da3-local-chair-spike-20261120'/'result.json'
assert original.exists()
im=Image.open(src).convert('RGB'); w,h=im.size
raw=glb.read_bytes(); assert raw[:4]==b'glTF'
n=struct.unpack_from('<I',raw,12)[0]; data=json.loads(raw[20:20+n])
off=20+n+8
a=data['accessors']; views=data['bufferViews']; attrib=data['meshes'][0]['primitives'][0]['attributes']
def read(key,dims):
 x=a[attrib[key]]; view=views[x['bufferView']]
 return np.frombuffer(raw,dtype='<f4',count=x['count']*dims,
  offset=off+view['byteOffset']+x.get('byteOffset',0)).reshape(-1,dims).astype('float64')
xyz=read('POSITION',3);uv=read('TEXCOORD_0',2)
px=np.clip(np.round(uv*np.array([w,h])).astype(int),[0,0],[w-1,h-1])
rgb=np.asarray(im,dtype=np.int16);r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
wood=(r>=58)&(r<205)&(r>g+13)&(g>b+4)&(b<145)
# Regions are hand-drawn approximate visible chair parts; no overlap is assumed with other objects.
roi={
 "far_left_backrail":[(226,174),(353,143),(363,151),(369,181),(240,213),(229,188)],
 "far_left_vertical_A":[(251,192),(272,185),(293,248),(271,258)],
 "far_left_vertical_B":[(304,176),(326,169),(342,239),(319,247)],
 "far_left_side_post":[(347,152),(366,145),(376,220),(357,229)],
 "near_left_backrail":[(124,285),(142,282),(248,345),(260,376),(237,371),(133,306)],
 "near_left_back_slat_A":[(151,319),(172,324),(246,489),(218,491)],
 "near_left_back_slat_B":[(217,355),(238,361),(294,516),(269,518)],
 "near_left_seat_candidate":[(212,518),(332,466),(370,522),(274,563)]
}
out=im.copy(); draw=ImageDraw.Draw(out)
palette=[(235,34,45),(0,212,255),(255,0,180),(36,110,255),(255,180,10),(44,215,41),(180,35,255),(255,255,0)]
res={'status':'CPU_MULTI_ROI_PARTIAL_VISIBLE_GEOMETRY_NOT_FULL_CHAIR_POSE',
'sourceSha256':hashlib.sha256(src.read_bytes()).hexdigest(),
'glbSha256':hashlib.sha256(glb.read_bytes()).hexdigest(),
'originalRailPoints':json.loads(original.read_text())['selectedVisibleChairRailVertices'],
'cameraCoordinateUnits':'DA3-relative unknown scale, NOT metric room coordinates',
'regions':{},'limitations':[]}
sets={}
for idx,(name,poly) in enumerate(roi.items()):
 mask=Image.new('1',(w,h),False);ImageDraw.Draw(mask).polygon(poly,fill=True)
 mask=np.asarray(mask,dtype=bool)
 sel=mask[px[:,1],px[:,0]] & wood[px[:,1],px[:,0]]
 pts=xyz[sel]; q=px[sel]
 sets[name]=sel
 color=palette[idx]
 # outline and sparse samples, independent RGB overlay
 draw.line(poly+[poly[0]],fill=color,width=2)
 for x,y in q[::max(1,len(q)//250)]:
  draw.ellipse((int(x)-1,int(y)-1,int(x)+1,int(y)+1),fill=color)
 entry={'selectedVisiblePointCount':int(len(pts)),'roiPolygon':poly,
 'pixelBoundsOfSelected':(q.min(axis=0).tolist()+q.max(axis=0).tolist()) if len(q) else None,
 'medianDa3XYZ':np.median(pts,axis=0).tolist() if len(pts) else None,
 'da3XYZRangeP05P95':np.percentile(pts,[5,95],axis=0).tolist() if len(pts) else None}
 res['regions'][name]=entry
# Aggregate unique points per chair, maintaining separate visible subset only
for prefix in ('far_left','near_left'):
 ss=[v for k,v in sets.items() if k.startswith(prefix)]
 union=np.logical_or.reduce(ss);pts=xyz[union]
 res[prefix+'Union']={'uniqueVisiblePoints':int(len(pts)), 'roiCount':len(ss),
                      'cameraRelativeBoundingP05P95':np.percentile(pts,[5,95],axis=0).tolist()}
 with (here/(prefix+'-visible-points.ply')).open('w') as f:
  f.write('ply\nformat ascii 1.0\nelement vertex '+str(len(pts))+'\nproperty float x\nproperty float y\nproperty float z\nend_header\n')
  for x,y,z in pts: f.write('%.8f %.8f %.8f\n'%(x,y,z))
# Candidate orientation from the visible near-left chair is a local *frame*,
# not a validated 6D chair pose, room-transform or fitted Blender object.
diag={}
axes={}
for name,sel in sets.items():
 pts=xyz[sel]
 if len(pts)<10: continue
 cen=pts.mean(axis=0)
 u,sv,vh=np.linalg.svd(pts-cen,full_matrices=False)
 diag[name]={'pcaSingularValues':sv.tolist(),
 'planeFitRmsDa3Units':float(sv[-1]/np.sqrt(len(pts))),
 'lineFitRmsDa3Units':float(np.linalg.norm(sv[1:])/np.sqrt(len(pts)))}
 axes[name]=vh
seat=axes['near_left_seat_candidate'][-1]
rail=axes['near_left_backrail'][0]
rail=rail-seat*np.dot(rail,seat)
rail/=np.linalg.norm(rail)
slatA=axes['near_left_back_slat_A'][0]
slatB=axes['near_left_back_slat_B'][0]
frameForward=np.cross(seat,rail)
frameForward/=np.linalg.norm(frameForward)
res['localProxyAxisDiagnostic']={'candidateWidthDirectionDa3Camera':rail.tolist(),
 'candidateSeatNormalDa3Camera':seat.tolist(),
 'candidateForwardDa3Camera':frameForward.tolist(),
 'absRailVsSeatNormalDot':float(abs(np.dot(axes['near_left_backrail'][0],seat))),
 'absSlatAVsSeatNormalDot':float(abs(np.dot(slatA,seat))),
 'absSlatBVsSeatNormalDot':float(abs(np.dot(slatB,seat))),
 'pointOnlyHypothesis':'orientation axes are undirected and based on ROIs; NOT a rigid chair registration or reliable physical heading',
 'perPartPCA':diag}
res['limitations']=[
'Human-drawn broad part polygons with a brown-color filter; these are NOT validated instance masks and may mix table or wall samples.',
'No claim of full chair segmentation, recovering unseen legs/seat/backs, complete mesh orientation, or metric depth.',
'All coordinates are DA3 camera-relative and NOT calibrated against WAR-96 Blender room or independent source camera.',
'No final chair pose optimization or comparison against Agent baseline; no Blender/GPU/Comfy/UI/production changes.',
'UV→pixel correspondence alone proves only DA3 GLB internal mapping, not reconstruction accuracy.'
]
out.save(here/'multi-part-visible-geometry-overlay.png')
(here/'result.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':res['status'],'far':res['far_leftUnion']['uniqueVisiblePoints'],'near':res['near_leftUnion']['uniqueVisiblePoints'],'regionCount':len(roi),'perRegion':{k:v['selectedVisiblePointCount'] for k,v in res['regions'].items()}},ensure_ascii=False))
