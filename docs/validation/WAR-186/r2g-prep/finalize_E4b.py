from pathlib import Path
import sys,json,hashlib
from PIL import Image,ImageDraw
import numpy as np
p=Path('docs/validation/WAR-186');r=p/'r2g-e4b-run/E4b'
res=json.loads((r/'result.json').read_text());assert res['success']
f=r/res['output'][0]['file'];assert hashlib.sha256(f.read_bytes()).hexdigest()==res['output'][0]['sha256']
im=Image.open(f).convert('RGB');assert im.size==(9216,4096),im.size
out=im.crop((512,0,8704,4096));out.save(r/'erp-8k.png')
sys.path.insert(0,str(p/'r2f-prep'));from projection_base import cut
sources=[('2K source',p/'r2e-run/review-cpu/direct-blend-erp.png'),('Kandinsky 4K',p/'r2g-e4-run/E4/erp-4k.png'),('Kandinsky 8K',r/'erp-8k.png')]
sheet=Image.new('RGB',(1800,1300),(24,24,24));d=ImageDraw.Draw(sheet)
detail=Image.new('RGB',(1500,600),(24,24,24));dd=ImageDraw.Draw(detail)
report={}
for i,(label,path) in enumerate(sources):
 a=np.array(Image.open(path).convert('RGB'))
 report[label]={'width':a.shape[1],'height':a.shape[0],'edge_mae_rgb':float(np.abs(a[:,0].astype(float)-a[:,-1].astype(float)).mean())}
 for j,(name,yaw,pitch,fov) in enumerate([('table',65,-25,75),('close',65,-25,40),('seam',180,0,75)]):
  v=Image.fromarray(cut(a,1200,800,yaw,pitch,fov));v.save(r/(str(i)+'-'+name+'.png'))
  if name=='close':
   k=v.crop((350,240,850,800));detail.paste(k,(i*500,25));dd.text((i*500+4,5),label,fill='white')
  v.thumbnail((590,393));x=i*600;y=j*430;sheet.paste(v,(x+5,y+25));d.text((x+5,y+5),label+' '+name,fill='white')
sheet.save(r/'comparison.jpg',quality=94);detail.save(r/'detail.jpg',quality=95)
report.update({'output_sha256':hashlib.sha256((r/'erp-8k.png').read_bytes()).hexdigest(),'source_padding':128,'output_crop_each_side':512})
(r/'upscale-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
