import numpy as np, math, json
from pathlib import Path
from PIL import Image,ImageDraw
P=Path(__file__).parent
views=[('front',0,0),('right',90,0),('back-seam',180,0),('left',-90,0),('up',0,60),('down',0,-60),('window',45,0)]
def render(a,yaw,pitch,w=1200,h=800,fov=75):
 H,W=a.shape[:2]; f=w/(2*math.tan(math.radians(fov)/2))
 x,y=np.meshgrid((np.arange(w)-(w-1)/2)/f,-(np.arange(h)-(h-1)/2)/f)
 p=math.radians(pitch);t=math.radians(yaw)
 Y=y*math.cos(p)+math.sin(p); Z=math.cos(p)-y*math.sin(p)
 X=x*math.cos(t)+Z*math.sin(t); Z=Z*math.cos(t)-x*math.sin(t)
 lon=np.arctan2(X,Z);lat=np.arctan2(Y,np.sqrt(X*X+Z*Z))
 u=((lon+np.pi)/(2*np.pi)*W-.5)%W;v=np.clip((np.pi/2-lat)/np.pi*H-.5,0,H-1)
 u0=np.floor(u).astype(int);v0=np.floor(v).astype(int);u1=(u0+1)%W;v1=np.minimum(v0+1,H-1)
 dx=(u-u0)[...,None];dy=(v-v0)[...,None]
 b=(a[v0,u0]*(1-dx)+a[v0,u1]*dx)*(1-dy)+(a[v1,u0]*(1-dx)+a[v1,u1]*dx)*dy
 return Image.fromarray(np.uint8(np.clip(np.round(b),0,255)))
for name in ['A0','A1','A2','A3']:
 d=P/name; src=d/'output-9-0.png'
 if not src.exists() or not (d/'result.json').exists():continue
 a=np.asarray(Image.open(src).convert('RGB'),dtype=np.float32)
 if (d/'views'/'contact.jpg').exists(): continue
 v=d/'views';v.mkdir(exist_ok=True)
 sheet=Image.new('RGB',(900,764),(30,30,30));draw=ImageDraw.Draw(sheet)
 full=Image.fromarray(a.astype(np.uint8));full.thumbnail((600,300));sheet.paste(full,(150,0))
 for i,(label,yaw,pitch) in enumerate(views):
  im=render(a,yaw,pitch);im.save(v/(label+'.png'));im.thumbnail((300,200))
  x=(i%3)*300;y=304+(i//3)*150
  im=im.resize((216,144));sheet.paste(im,(x+42,y));draw.text((x+3,y+3),label,fill='white')
 sheet.save(v/'contact.jpg',quality=80)
 print(name,a.shape, 'views ready')
