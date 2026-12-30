"""Offline fixed-center perspective extraction and direct alpha compositing."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from projection_base import cut,camera,bilinear
CFG={
 'D1':dict(yaw=180,pitch=0,hfov=90,w=1200,h=960,polygon=[(475,0),(725,0),(725,959),(475,959)],feather=18),
 'D2':dict(yaw=65,pitch=-25,hfov=112,w=1200,h=960,polygon=[(250,320),(545,320),(580,390),(790,410),(910,560),(1050,930),(90,930),(80,750),(145,535),(225,440)],feather=16),
 'D3':dict(yaw=180,pitch=0,hfov=90,w=1200,h=960,polygon=[(100,115),(405,115),(405,410),(100,410)],feather=16)}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def composite(a,new,alpha,c):
 H,W=a.shape[:2];h,w=new.shape[:2];f,t,p=camera(w,h,c['yaw'],c['pitch'],c['hfov'])
 L,B=np.meshgrid((np.arange(W)+.5)/W*2*np.pi-np.pi,np.pi/2-(np.arange(H)+.5)/H*np.pi)
 X=np.cos(B)*np.sin(L);Y=np.sin(B);Z=np.cos(B)*np.cos(L)
 x=X*np.cos(t)-Z*np.sin(t);z=X*np.sin(t)+Z*np.cos(t)
 y=Y*np.cos(p)-z*np.sin(p);z=Y*np.sin(p)+z*np.cos(p)
 with np.errstate(divide='ignore',invalid='ignore'):
  u=f*x/z+(w-1)/2;v=-f*y/z+(h-1)/2
 valid=(z>0)&(u>=0)&(u<=w-1)&(v>=0)&(v<=h-1)
 m=np.zeros((H,W),np.float32);m[valid]=bilinear(alpha,u[valid],v[valid]);idx=m>0
 out=a.copy();b=bilinear(new,u[idx],v[idx]);wgt=m[idx,None]
 out[idx]=np.uint8(np.clip(np.round(a[idx]*(1-wgt)+b*wgt),0,255))
 assert np.array_equal(out[~idx],a[~idx])
 return out,m
def main():
 ap=argparse.ArgumentParser();ap.add_argument('group',choices=CFG);ap.add_argument('source',type=Path);ap.add_argument('out',type=Path);ap.add_argument('--edited',type=Path);args=ap.parse_args()
 c=CFG[args.group];args.out.mkdir(parents=True,exist_ok=False)
 a=np.asarray(Image.open(args.source).convert('RGB'));w,h=c['w'],c['h']
 old=cut(a,w,h,c['yaw'],c['pitch'],c['hfov']);Image.fromarray(old).save(args.out/'cutout.png')
 mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon(c['polygon'],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(c['feather']));mask.save(args.out/'mask.png');alpha=np.asarray(mask,dtype=np.float32)/255
 overlay=np.uint8(old*(1-alpha[...,None]*.3)+np.array([30,180,120])*alpha[...,None]*.3)
 Image.fromarray(overlay).save(args.out/'mask-preview.png')
 new=np.array(Image.open(args.edited).convert('RGB')) if args.edited else old.copy()
 assert new.shape==old.shape
 if not args.edited:
  x,y=np.unravel_index(np.argmax(alpha),alpha.shape);new[max(0,x-20):x+20,max(0,y-20):y+20]=[255,0,180]
 out,m=composite(a,new,alpha,c)
 Image.fromarray(np.uint8(m*255)).save(args.out/'erp-mask.png')
 Image.fromarray(out).save(args.out/('edited-erp.png' if args.edited else 'synthetic-erp.png'))
 Image.fromarray(cut(out,w,h,c['yaw'],c['pitch'],c['hfov'])).save(args.out/'roundtrip.png')
 report={'group':args.group,'source_sha256':sha(args.source),'edited_sha256':sha(args.edited) if args.edited else None,'camera':c,'outside_exact':True,'support_fraction':float(np.mean(m>0)),'changed_fraction':float(np.mean(np.any(out!=a,axis=-1))),'support_pixels_left_edge':int(np.count_nonzero(m[:,0])),'support_pixels_right_edge':int(np.count_nonzero(m[:,-1])),'synthetic_only':args.edited is None}
 (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
if __name__=='__main__':main()
