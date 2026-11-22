#!/usr/bin/env python3
"""CPU-only WAR108 V5 R0/V4B/V5 synchronized QC; no rewriting frozen videos."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import subprocess,hashlib,json
R=Path(__file__).resolve().parent
SOURCE=Path('/mnt/i/BlenderAssets/Incoming/WAR108-r0-close-20261122/roof_approach/R0_roof_approach_GSonly_141f_24fps.mp4')
V4=Path('/home/sean/projects/ComfyUI/output/WAR-108/V4-close-GS-B_explicit/V4_B_explicit_seed34001_00001_.mp4')
V5=R/'h3_v5_output.mp4'
assert all(p.is_file() for p in [SOURCE,V4,V5])
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()=='0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f'
assert hashlib.sha256(V4.read_bytes()).hexdigest()=='aa1b3354ac6ed9f869eac0b3b35a7e7385dcdc6071adb5277d629382ad823301'
assert json.loads((R/'h3_outcome.json').read_text())['status']=='SUCCESS'
checks={}
for label,p in [('GS',SOURCE),('V4B',V4),('V5',V5)]:
 j=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,r_frame_rate,duration','-of','json',str(p)],text=True))
 checks[label]=j['streams'][0]
 assert float(j['streams'][0]['width'])>=960
(R/'qcspec.json').write_text(json.dumps(checks,indent=2))
T=[('0p2',5),('2p1',50),('5p4',130)]
font=ImageFont.load_default()
images=[]
roi_rows=[]
for ti,n in T:
 frames=[]
 for label,p in [('GS',SOURCE),('V4B',V4),('V5',V5)]:
  op=R/f'_qc_{label}_{ti}.png'
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),
    '-vf',f'select=eq(n\\,{n}),scale=960:540','-vsync','0','-frames:v','1',str(op)],check=True,timeout=30)
  f=Image.open(op).convert('RGB')
  assert f.size==(960,540)
  frames.append(f)
 c=Image.new('RGB',(960*3,540+35),'#171717');cr=ImageDraw.Draw(c)
 for idx,(label,frame) in enumerate(zip(('GS source','V4 B prompt','V5 Qwen+H3'),frames)):
  c.paste(frame,(idx*960,35))
  cr.text((idx*960+15,12),label+' @ '+ti,fill='white',font=font)
 images.append(c)
 r=Image.new('RGB',(390*3,265+35),'#171717');rr=ImageDraw.Draw(r)
 for idx,(label,frame) in enumerate(zip(('GS source','V4 B prompt','V5 Qwen+H3'),frames)):
  r.paste(frame.crop((0,170,390,435)),(idx*390,35))
  rr.text((idx*390+10,10),label+' @ '+ti,fill='white',font=font)
 roi_rows.append(r)
contact=Image.new('RGB',(2880,(540+35)*3),'#171717')
for idx,x in enumerate(images):contact.paste(x,(0,idx*575))
contact.resize((1920,1150)).save(R/'V5_contact_three_times.jpg',quality=88)
rois=Image.new('RGB',(1170,300*3),'#171717')
for idx,x in enumerate(roi_rows):rois.paste(x,(0,idx*300))
rois.save(R/'V5_ROI_three_times.jpg',quality=92)
out=R/'V5_triple_synced.mp4'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(SOURCE),'-i',str(V4),'-i',str(V5),
 '-filter_complex','[0:v]scale=640:360,setsar=1[a];[1:v]scale=640:360,setsar=1[b];[2:v]scale=640:360,setsar=1[c];[a][b][c]hstack=inputs=3,format=yuv420p[v]',
 '-map','[v]','-an','-c:v','libx264','-crf','28','-preset','veryfast','-movflags','+faststart',str(out)],check=True,timeout=120)
print('V5_QC_MEDIA_OK',json.dumps({p.name:p.stat().st_size for p in [R/'V5_contact_three_times.jpg',R/'V5_ROI_three_times.jpg',out]}))
