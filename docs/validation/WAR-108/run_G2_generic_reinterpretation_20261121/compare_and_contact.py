#!/usr/bin/env python3
from pathlib import Path
import json,subprocess,hashlib,time,base64,requests
BASE=Path(__file__).resolve().parent
G1=BASE.parent/'run_gaussian_official_six_part_20261121'
OUT=json.loads((BASE/'outcome.json').read_text()); assert OUT['status']=='SUCCESS_HISTORY'
G2=Path(OUT['video']); assert G2.is_file()
G1VIDEO=Path('/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4')
assert G1VIDEO.is_file()
def sh(cmd):subprocess.run(cmd,check=True,timeout=120)
def hashfile(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
COMPARE=BASE/'G1_vs_G2_comparison.mp4'
sh(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(G1VIDEO),'-i',str(G2),'-filter_complex',"[0:v]scale=640:360,drawtext=text='G1 GOLDEN BASELINE':x=15:y=12:fontsize=22:fontcolor=black:box=1:boxcolor=white@0.85[a];[1:v]scale=640:360,drawtext=text='G2 GENERIC REINTERPRETATION':x=15:y=12:fontsize=22:fontcolor=black:box=1:boxcolor=white@0.85[b];[a][b]hstack=inputs=2[v]",'-map','[v]','-an','-r','24','-t','5.875','-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',str(COMPARE)])
for name,path in [('g1',G1VIDEO),('g2',G2)]:
 sh(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-vf','fps=1,scale=480:-2,tile=3x2','-frames:v','1',str(BASE/(name+'_contact.jpg'))])
info={'G1':{'path':str(G1VIDEO),'sha256':hashfile(G1VIDEO)},'G2':{'path':str(G2),'sha256':hashfile(G2)},'comparison':{'path':str(COMPARE),'sha256':hashfile(COMPARE)}}
(BASE/'comparison_receipt.json').write_text(json.dumps(info,ensure_ascii=False,indent=2))
print(json.dumps(info,ensure_ascii=False,indent=2))
