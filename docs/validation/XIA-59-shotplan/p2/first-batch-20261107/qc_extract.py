import json,subprocess,os,hashlib
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
root=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan/p2/first-batch-20261107')
m=json.loads((root/'MANIFEST.json').read_text())
for k in ['E2-A','E2-B']:
 r=m['runs'][k];v=r.get('videos',[])
 if not v:print('NO_VIDEO',k);continue
 p=Path(v[0]['path']); qc=root/k;qc.mkdir(exist_ok=True)
 thumb=[]
 for i in range(16):
  t=i*0.5
  dst=qc/f'frame-{i:02d}-{t:04.1f}s.jpg'
  c=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(p),'-frames:v','1','-q:v','3','-y',str(dst)],capture_output=True,text=True)
  if c.returncode!=0:print('FRAME_ERROR',k,t,c.stderr[:250]);continue
  im=Image.open(dst).convert('RGB');im.thumbnail((480,270));thumb.append((t,im.copy()))
 montage=Image.new('RGB',(480*4,300*4),(30,30,30));dr=ImageDraw.Draw(montage)
 for i,(t,im) in enumerate(thumb):
  x=(i%4)*480;y=(i//4)*300;montage.paste(im,(x,y));dr.text((x+12,y+272),f'{k}  {t:.1f}s',fill='white')
 montage.save(qc/'contact-sheet.jpg',quality=90)
 a=qc/'audio.wav';subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-vn','-ac','1','-ar','16000','-y',str(a)],capture_output=True)
 try:
  from faster_whisper import WhisperModel
  model=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True)
  segments,info=model.transcribe(str(a),language='zh',beam_size=5,word_timestamps=True,vad_filter=False)
  trs=[{'start':x.start,'end':x.end,'text':x.text,'words':[{'start':w.start,'end':w.end,'word':w.word} for w in (x.words or [])]} for x in segments]
  (qc/'asr.json').write_text(json.dumps({'language':info.language,'segments':trs,'method':'faster-whisper-small cpu; ASR estimate not human listening'},ensure_ascii=False,indent=2))
  print('ASR',k,json.dumps(trs,ensure_ascii=False),flush=True)
 except Exception as e:print('ASR_ERROR',k,repr(e),flush=True)
 print('QC_ARTIFACTS',k,str(qc/'contact-sheet.jpg'),str(a),flush=True)
