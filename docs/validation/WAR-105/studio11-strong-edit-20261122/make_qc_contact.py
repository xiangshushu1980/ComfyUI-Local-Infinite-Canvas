"""Create 5 timestamp multi-video QC contacts (not HTML); preserve output evidence."""
from pathlib import Path
import subprocess,io,sys
from PIL import Image,ImageDraw
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/studio11-strong-edit-20261122')
ASSET=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122')
VIDEO={
 'Blender source':ASSET/'Studio11_StrongTruckDolly_141f_24fps.mp4',
 'A · wabi sabi':BASE/'A_wabisabi/A_wabisabi_H3.mp4',
 'B · coffee bar':BASE/'B_coffee_bar/B_coffee_bar_H3.mp4',
 'C · cyberpunk':BASE/'C_cyberpunk/C_cyberpunk_H3.mp4',
}
N=int(sys.argv[1]) if len(sys.argv)>1 else 4
assert N in [2,3,4]
entries=list(VIDEO.items())[:N]
for n,p in entries:assert p.is_file(),(n,p)
times=[0.2,1.4,2.6,3.8,5.4]
w,h=480,290
contact=Image.new('RGB',(N*w,len(times)*h),'#eff0f3')
d=ImageDraw.Draw(contact)
for ri,t in enumerate(times):
 for ci,(name,p) in enumerate(entries):
  raw=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True,timeout=45,check=True)
  im=Image.open(io.BytesIO(raw.stdout)).convert('RGB')
  im.thumbnail((w-8,h-22))
  x=ci*w+(w-im.width)//2;y=ri*h+2
  contact.paste(im,(x,y))
  d.text((ci*w+6,ri*h+h-19),f'{name} | {t:.1f}s',fill='#161b22')
out=BASE/(f'ABCD_{N}cols_5times.jpg')
contact.save(out,quality=87)
print('QC_CONTACT',out,out.stat().st_size,flush=True)
