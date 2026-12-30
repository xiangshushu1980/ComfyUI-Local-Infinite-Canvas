"""CPU only; candidate projection. No model imports, no network, no GPU."""
import json, math, argparse
from pathlib import Path
import numpy as np
from PIL import Image
ap=argparse.ArgumentParser(); ap.add_argument('source',type=Path); ap.add_argument('output_dir',type=Path); ap.add_argument('--fov',type=float,default=75.0); args=ap.parse_args()
P=args.output_dir; P.mkdir(parents=True,exist_ok=False)
W,H=2048,1024
FOV=args.fov
assert 0<FOV<180
im=np.asarray(Image.open(args.source).convert('RGB'),dtype=np.float32)
ih,iw=im.shape[:2]
f=iw/(2*math.tan(math.radians(FOV)/2))
def sample(a,x,y,wrap=False):
    h,w=a.shape[:2]
    if wrap: x=x%w
    else: x=np.clip(x,0,w-1)
    y=np.clip(y,0,h-1)
    x0=np.floor(x).astype(int); y0=np.floor(y).astype(int)
    x1=(x0+1)%w if wrap else np.minimum(x0+1,w-1)
    y1=np.minimum(y0+1,h-1)
    dx=(x-x0)[...,None]; dy=(y-y0)[...,None]
    return (a[y0,x0]*(1-dx)+a[y0,x1]*dx)*(1-dy)+(a[y1,x0]*(1-dx)+a[y1,x1]*dx)*dy
lon=(np.arange(W)+.5)/W*2*np.pi-np.pi
lat=np.pi/2-(np.arange(H)+.5)/H*np.pi
L,B=np.meshgrid(lon,lat)
z=np.cos(B)*np.cos(L)
x=np.cos(B)*np.sin(L); y=np.sin(B)
with np.errstate(divide='ignore',invalid='ignore'):
    u=f*x/z+(iw-1)/2; v=-f*y/z+(ih-1)/2
mask=(z>0)&(u>=0)&(u<=iw-1)&(v>=0)&(v<=ih-1)
out=np.full((H,W,3),(0,255,0),dtype=np.uint8)
out[mask]=np.round(sample(im,u[mask],v[mask])).astype(np.uint8)
Image.fromarray(out).save(P/'B2-projection.png')
Image.fromarray((~mask*255).astype(np.uint8)).save(P/'B2-unknown-mask.png')
# Reproject central original field to check axis, approximate resampling only.
U,V=np.meshgrid(np.arange(iw),np.arange(ih))
xx=(U-(iw-1)/2)/f; yy=-(V-(ih-1)/2)/f
a=np.arctan2(xx,1); b=np.arctan2(yy,np.sqrt(1+xx**2))
px=(a+np.pi)/(2*np.pi)*W-.5; py=(np.pi/2-b)/np.pi*H-.5
back=sample(out.astype(np.float32),px,py,wrap=True)
Image.fromarray(np.clip(np.round(back),0,255).astype(np.uint8)).save(P/'B2-roundtrip.png')
inside=(U>iw*.05)&(U<iw*.95)&(V>ih*.05)&(V<ih*.95)
metrics={'width':W,'height':H,'source_width':iw,'source_height':ih,'assumed_horizontal_fov_deg':FOV,'assumed_pitch_deg':0,'yaw_zero':'ERP center, positive toward right','mask_white':'unknown','green_rgb':[0,255,0],'known_fraction':float(mask.mean()),'interior_roundtrip_mae_rgb_0_255':float(np.abs(back-im)[inside].mean()),'left_right_edge_unknown':bool((~mask[:,0]).all() and (~mask[:,-1]).all()),'note':'CPU geometry/resampling check only; unknown FOV, not upstream workflow equivalence or GPU validation'}
(P/'cpu-projection-report.json').write_text(json.dumps(metrics,indent=2)+'\n')
print(json.dumps(metrics,indent=2))
