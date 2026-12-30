import json,subprocess,re
from pathlib import Path
from PIL import Image,ImageDraw
o=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan/p2/e3-handoff-20261107')
m=json.loads((o/'MANIFEST.json').read_text())
for k in ('E3-D','E3-M'):
 videos=m['runs'][k].get('videos',[])
 if not videos:
  print('NOT_READY',k,flush=True);continue
 p=Path(videos[0]['path']);out=o/k;out.mkdir(exist_ok=True)
 thumbs=[]
 for i in range(24):
  sec=i/3
  dest=out/f'frame-{i:02d}-{sec:.3f}.jpg'
  rr=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(sec),'-i',str(p),'-frames:v','1','-q:v','3','-y',str(dest)],capture_output=True,text=True)
  if rr.returncode or not dest.exists():continue
  im=Image.open(dest).convert('RGB');im.thumbnail((400,225));thumbs.append((sec,im.copy()))
 sheet=Image.new('RGB',(400*4,250*6),(22,22,22));draw=ImageDraw.Draw(sheet)
 for i,(t,im) in enumerate(thumbs):
  x=i%4*400;y=i//4*250;sheet.paste(im,(x,y));draw.text((x+10,y+227),f'{k}  {t:.2f}s',fill='white')
 sheet.save(out/'contact-sheet.jpg',quality=90)
 a=out/'audio.wav'
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-vn','-ac','1','-ar','16000','-y',str(a)],capture_output=True)
 rc=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-vf',"select='gt(scene,0.3)',showinfo",'-an','-f','null','-'],capture_output=True,text=True)
 cuts=[float(x) for x in re.findall(r'pts_time:([0-9.]+)',rc.stderr)]
 (out/'scene-cuts.json').write_text(json.dumps({'threshold':0.3,'times_s':cuts},indent=2))
 try:
  from faster_whisper import WhisperModel
  w=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True)
  ss,info=w.transcribe(str(a),language='zh',beam_size=5,word_timestamps=True,vad_filter=False)
  segments=[{'start':s.start,'end':s.end,'text':s.text,'words':[{'start':v.start,'end':v.end,'text':v.word} for v in (s.words or [])]} for s in ss]
  (out/'asr.json').write_text(json.dumps({'segments':segments,'method':'faster-whisper-small CPU (ASR estimate, not human listening)'},ensure_ascii=False,indent=2))
  print('ASR',k,segments,flush=True)
 except Exception as e:print('ASR_ERROR',k,repr(e),flush=True)
 print('QC_READY',k,'cuts',cuts,'images',len(thumbs),flush=True)
