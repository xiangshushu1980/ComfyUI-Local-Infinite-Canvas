from pathlib import Path
import sys,json,hashlib
from PIL import Image,ImageDraw
import numpy as np
p=Path('docs/validation/WAR-186');r=p/'r2g-run/E3';s=p/'r2g-prep/E3-input'
result=json.loads((r/'result.json').read_text());assert result['success']
f=r/result['output'][0]['file'];assert hashlib.sha256(f.read_bytes()).hexdigest()==result['output'][0]['sha256']
im=Image.open(f).convert('RGB');assert im.size==(4608,2048),im.size
out=im.crop((256,0,4352,2048));out.save(r/'erp-4k.png')
sys.path.insert(0,str(p/'r2f-prep'));from projection_base import cut
a=np.array(Image.open(p/'r2e-run/review-cpu/direct-blend-erp.png').convert('RGB'));b=np.array(out);base=np.array(Image.open(s/'lanczos-4k.png').convert('RGB'))
sheet=Image.new('RGB',(1500,1080),(24,24,24));d=ImageDraw.Draw(sheet)
for i,(label,arr) in enumerate([('2K source',a),('Lanczos only',base),('SeedVR2 4K',b)]):
 for j,(name,yaw,pitch,fov) in enumerate([('table',65,-25,75),('table close',65,-25,40),('seam',180,0,75)]):
  v=Image.fromarray(cut(arr,1200,800,yaw,pitch,fov));v.save(r/(str(i)+'-'+name+'.png'));v.thumbnail((490,320));x=i*500;y=j*360;sheet.paste(v,(x+5,y+25));d.text((x+5,y+5),label+' '+name,fill='white')
sheet.save(r/'review.jpg',quality=92)
def edge(x):return float(np.abs(x[:,0].astype(float)-x[:,-1].astype(float)).mean())
(r/'upscale-report.json').write_text(json.dumps({'output_dimensions':out.size,'output_sha256':hashlib.sha256((r/'erp-4k.png').read_bytes()).hexdigest(),'edge_rgb_mae_source':edge(a),'edge_rgb_mae_lanczos':edge(base),'edge_rgb_mae_seedvr2':edge(b),'source_padding':128,'final_crop':256,'visual_review':'pending'},indent=2))
print('E3 output verified and comparison prepared')
