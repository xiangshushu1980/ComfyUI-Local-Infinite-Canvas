"""Read-only DA3 GLB vertex/UV ROI diagnostics. No metric scale or semantic inference."""
import json,struct,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[1]
N=R/'native_run_01'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
p=N/'surface.glb'
data=p.read_bytes()
assert data[:4]==b'glTF' and struct.unpack_from('<I',data,4)[0]==2
L,T=struct.unpack_from('<I4s',data,12); assert T==b'JSON'
j=json.loads(data[20:20+L])
off=20+L;blen,btyp=struct.unpack_from('<I4s',data,off);assert btyp==b'BIN\x00'
binblob=memoryview(data)[off+8:off+8+blen]
def accessor(idx):
 a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126
 dims={'VEC2':2,'VEC3':3}[a['type']]
 start=v.get('byteOffset',0)+a.get('byteOffset',0)
 stride=v.get('byteStride',4*dims)
 return np.array([np.frombuffer(binblob,offset=start+i*stride,count=dims,dtype='<f4') for i in range(a['count'])])
pr=j['meshes'][0]['primitives'][0]
xyz=accessor(pr['attributes']['POSITION'])
uv=accessor(pr['attributes']['TEXCOORD_0'])
im=np.asarray(Image.open(N.parent.parent/'controlled-x2/native_run_01/output-00.png'))
W,H=im.shape[1],im.shape[0]
xy=uv * [W-1,H-1]
depth=np.asarray(Image.open(N/'depth.png').convert('L'))
conf=np.asarray(Image.open(N/'confidence.png').convert('L'))
rois={
 'floor_central':[590,405,785,535],
 'floor_left':[285,430,405,540],
 'north_wall':[605,95,775,245],
 'east_wall':[817,185,874,327],
 'table_clean_top':[418,275,463,293],
 'table_front':[350,309,559,330],
 'paper_stack':[345,270,410,297],
 'blue_folder':[463,270,525,299],
 'key_K':[537,269,559,296],
 'door_panel':[908,206,968,426],
 'chair_back':[431,322,514,379],
}
def fitplane(q):
 if len(q)<10:return None
 center=np.median(q,axis=0)
 dd=np.linalg.norm(q-center,axis=1)
 trim=q[dd<=np.percentile(dd,92)]
 c=np.mean(trim,axis=0)
 _,_,vh=np.linalg.svd(trim-c,full_matrices=False)
 n=vh[-1]
 err=np.abs((trim-c)@n)
 return {'normal':[round(float(t),5) for t in n],'median_abs_plane_residual':round(float(np.median(err)),5),'p90_plane_residual':round(float(np.percentile(err,90)),5)}
rec={}
norm={}
for name,(x1,y1,x2,y2) in rois.items():
 mask=(xy[:,0]>=x1)&(xy[:,0]<x2)&(xy[:,1]>=y1)&(xy[:,1]<y2)
 points=xyz[mask]
 dt=depth[y1:y2,x1:x2]
 cf=conf[y1:y2,x1:x2]
 plane=fitplane(points) if name in ['floor_central','floor_left','north_wall','east_wall','table_clean_top','door_panel'] else None
 if plane:norm[name]=np.array(plane['normal'])
 rec[name]={'roi_xyxy':[x1,y1,x2,y2],'roi_pixel_count':(x2-x1)*(y2-y1),'glb_vertex_count':len(points),
            'glb_vertices_per_100px':round(100*len(points)/((x2-x1)*(y2-y1)),2),
            'bounds_da3_units':np.round(np.stack((np.min(points,axis=0),np.max(points,axis=0))),5).tolist() if len(points) else None,
            'median_position_da3_units':np.round(np.median(points,axis=0),5).tolist() if len(points) else None,
            'depth_gray_median':round(float(np.median(dt)),2),'depth_gray_p10_p90':np.percentile(dt,[10,90]).round(2).tolist(),
            'confidence_gray_median':round(float(np.median(cf)),2),
            'plane':plane}
angles={}
for a,b in [('floor_central','north_wall'),('floor_central','east_wall'),('north_wall','east_wall'),('table_clean_top','floor_central'),('floor_central','floor_left')]:
 if a in norm and b in norm:
  dp=np.clip(abs(norm[a]@norm[b]),0,1)
  angles[f'{a}_vs_{b}']=round(float(np.degrees(np.arccos(dp))),2)
out={'source_sha256':sha(N.parent.parent/'controlled-x2/native_run_01/output-00.png'),
    'glb_sha256':sha(p),'purpose':'Diagnostic only; manual pixel ROIs; single-view DA3 uncalibrated coordinates',
    'mesh':{'vertices':len(xyz),'triangles':j['accessors'][pr['indices']]['count']//3,
            'bounds':np.array([xyz.min(axis=0),xyz.max(axis=0)]).round(5).tolist(),
            'uv_range':np.array([uv.min(axis=0),uv.max(axis=0)]).round(5).tolist(),
            'has_camera':bool(j.get('cameras'))},
    'rois':rec,'unsigned_plane_angles_deg':angles,
    'limitations':['ROI rectangles selected manually from original X2 pixels','confidence is relative, not calibrated probability',
                   'GLB geometry is a single image visible surface, no hidden sides/known metric scale',
                   'surface-plane estimates can mix objects and boundary pixels',
                   'part coordinates from mono model are not a calibrated shared camera frame']}
target=R/'roi-glb-analysis.json'
assert not target.exists()
target.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('REPORT',target,'SHA256',sha(target),'mesh',out['mesh'])
print('ANGLES',angles)
for k,v in rec.items():print('ROI',k,'count',v['glb_vertex_count'],'depth',v['depth_gray_median'],'confidence',v['confidence_gray_median'],'plane',v['plane'])
