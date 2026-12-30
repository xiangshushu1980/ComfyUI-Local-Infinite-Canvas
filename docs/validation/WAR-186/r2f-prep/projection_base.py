"""CPU-only fixed-origin extraction and feathered spherical patch.
Positive pitch upward; yaw toward ERP right. Same rotation as prior renderer.
No depth or camera translation. Strictly preserve pixels outside patch support.
"""
import math, json, hashlib, argparse
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
def bilinear(a,u,v,wrap=False):
 h,w=a.shape[:2]; u=u%w if wrap else np.clip(u,0,w-1);v=np.clip(v,0,h-1)
 i=np.floor(u).astype(int);j=np.floor(v).astype(int);i1=(i+1)%w if wrap else np.minimum(i+1,w-1);j1=np.minimum(j+1,h-1)
 dx=u-i;dy=v-j
 if a.ndim==3:dx=dx[...,None];dy=dy[...,None]
 return a[j,i]*(1-dx)*(1-dy)+a[j,i1]*dx*(1-dy)+a[j1,i]*(1-dx)*dy+a[j1,i1]*dx*dy
def camera(w,h,yaw,pitch,fov):
 f=w/(2*math.tan(math.radians(fov)/2)); t,p=map(math.radians,(yaw,pitch));return f,t,p
def cut(a,w,h,yaw,pitch,fov):
 H,W=a.shape[:2];f,t,p=camera(w,h,yaw,pitch,fov)
 x,y=np.meshgrid((np.arange(w)-(w-1)/2)/f,-(np.arange(h)-(h-1)/2)/f)
 Y=y*np.cos(p)+np.sin(p);Z=np.cos(p)-y*np.sin(p)
 X=x*np.cos(t)+Z*np.sin(t);Z=Z*np.cos(t)-x*np.sin(t)
 lon=np.arctan2(X,Z);lat=np.arctan2(Y,np.hypot(X,Z))
 return np.uint8(np.clip(np.round(bilinear(a,(lon+np.pi)/(2*np.pi)*W-.5,(np.pi/2-lat)/np.pi*H-.5,True)),0,255))
def paste(a,old,new,alpha,yaw,pitch,fov):
 H,W=a.shape[:2];h,w=old.shape[:2];f,t,p=camera(w,h,yaw,pitch,fov)
 lon=(np.arange(W)+.5)/W*2*np.pi-np.pi;lat=np.pi/2-(np.arange(H)+.5)/H*np.pi
 L,B=np.meshgrid(lon,lat);X=np.cos(B)*np.sin(L);Y=np.sin(B);Z=np.cos(B)*np.cos(L)
 x=X*np.cos(t)-Z*np.sin(t);z=X*np.sin(t)+Z*np.cos(t)
 y=Y*np.cos(p)-z*np.sin(p);z=Y*np.sin(p)+z*np.cos(p)
 with np.errstate(divide='ignore',invalid='ignore'):
  u=f*x/z+(w-1)/2;v=-f*y/z+(h-1)/2
 valid=(z>0)&(u>=0)&(u<=w-1)&(v>=0)&(v<=h-1)
 out=a.copy();m=np.zeros((H,W),np.float32)
 m[valid]=bilinear(alpha,u[valid],v[valid])
 valid=m>0
 delta=bilinear(new.astype(np.float32)-old.astype(np.float32),u[valid],v[valid])
 out[valid]=np.uint8(np.clip(np.round(a[valid].astype(np.float32)+delta*m[valid,None]),0,255))
 return out,m
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(a,p):Image.fromarray(a).save(p)
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('out',type=Path);ap.add_argument('--edited',type=Path);args=ap.parse_args()
 args.out.mkdir(exist_ok=False,parents=True);a=np.array(Image.open(args.source).convert('RGB'))
 # wider view to contain complete table, all chairs, floor and intended relocation.
 w,h,yaw,pitch,fov=1200,960,65,-25,112
 old=cut(a,w,h,yaw,pitch,fov);save(old,args.out/'cutout.png')
 # preliminary polygon; inspect before accepting for actual generative edit
 mask=Image.new('L',(w,h));d=ImageDraw.Draw(mask)
 d.polygon([(275,320),(545,320),(580,390),(790,410),(910,560),(1000,900),(190,930),(160,790),(250,580),(225,440)],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(16));alpha=np.array(mask,dtype=np.float32)/255
 mask.save(args.out/'patch-mask.png')
 overlay=np.uint8(old*(1-alpha[...,None]*.30)+np.array([30,180,120])*alpha[...,None]*.30)
 save(overlay,args.out/'mask-preview.png')
 same,m=paste(a,old,old,alpha,yaw,pitch,fov);assert np.array_equal(a,same)
 save(np.uint8(m*255),args.out/'erp-mask.png')
 if args.edited:
  new=np.asarray(Image.open(args.edited).convert('RGB'));assert new.shape==old.shape
 else:
  # geometric test only: artificial magenta square, not a candidate scene
  new=old.copy();new[h//2-50:h//2+50,w//2-50:w//2+50]=[255,0,180]
 edited,m=paste(a,old,new,alpha,yaw,pitch,fov)
 assert np.array_equal(a[m==0],edited[m==0])
 changes=np.any(edited!=a,axis=-1)
 save(edited,args.out/('edited-erp.png' if args.edited else 'synthetic-test-erp.png'))
 save(cut(edited,w,h,yaw,pitch,fov),args.out/('edited-roundtrip.png' if args.edited else 'synthetic-test-roundtrip.png'))
 report={'source_sha256':sha(args.source),'camera':{'yaw':yaw,'pitch':pitch,'hfov':fov,'width':w,'height':h},'no_op_exact':True,'outside_mask_exact':True,'mask_fraction':float(np.mean(m>0)),'changed_fraction':float(changes.mean()),'synthetic_only':args.edited is None,'method':'delta feathered blend; resampling may affect texture inside support; no 3D guarantee'}
 (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
