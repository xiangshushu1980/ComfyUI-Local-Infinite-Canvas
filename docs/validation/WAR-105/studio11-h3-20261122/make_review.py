"""Create 3-column Blender / H3 dusk / H3 marble contact sheets after success."""
from pathlib import Path
import subprocess,io,json,hashlib
from PIL import Image,ImageDraw,ImageFont
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/studio11-h3-20261122')
ASSET=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-h3-20261122')
MOVIES=[
 ('Blender 3DGS source',ASSET/'Studio11_Blender_GS_141f_24fps.mp4'),
 ('H3 A: dusk',ROOT/'A_dusk'/'A_dusk_H3.mp4'),
 ('H3 B: marble table',ROOT/'B_marble_table'/'B_marble_table_H3.mp4'),
]
TIMES=[0.2,1.4,2.6,3.8,5.4]
def extract(p,t):
 r=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True,timeout=45,check=True)
 return Image.open(io.BytesIO(r.stdout)).convert('RGB')
for _,p in MOVIES:assert p.is_file() and p.stat().st_size>100000,p
canvas=Image.new('RGB',(3*555,5*337),'#e7e9ec')
draw=ImageDraw.Draw(canvas)
for row,t in enumerate(TIMES):
 for col,(label,mov) in enumerate(MOVIES):
  im=extract(mov,t)
  im.thumbnail((548,308))
  x=col*555+(555-im.width)//2;y=row*337
  canvas.paste(im,(x,y))
  draw.text((col*555+6,y+312),f'{label} | {t:.1f}s',fill='#111111')
out=ROOT/'Blender_A_dusk_B_marble_5times.jpg'
canvas.save(out,quality=88,subsampling=0)
print('CONTACT',out,out.stat().st_size,flush=True)
# 3-way synced review video, silent all tracks
name=ROOT/'Blender_H3A_H3B_synced.mp4'
cmd=['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(MOVIES[0][1]),'-i',str(MOVIES[1][1]),'-i',str(MOVIES[2][1]),'-filter_complex','[0:v]scale=640:360:flags=lanczos[v0];[1:v]scale=640:360:flags=lanczos[v1];[2:v]scale=640:360:flags=lanczos[v2];[v0][v1][v2]hstack=inputs=3[v]','-map','[v]','-r','24','-frames:v','141','-an','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p',str(name)]
subprocess.run(cmd,check=True,timeout=210)
print('VIDEO',name,name.stat().st_size,flush=True)
