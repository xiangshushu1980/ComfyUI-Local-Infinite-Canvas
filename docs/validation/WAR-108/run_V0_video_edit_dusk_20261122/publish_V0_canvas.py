#!/home/sean/projects/ComfyUI/venv/bin/python
"""Publish WAR-108 V0 approved validation videos in separate section, no old nodes changed."""
from pathlib import Path
import requests,json,hashlib,base64,subprocess,time
BASE=Path(__file__).resolve().parent
CANVAS_ID='xLMUasAgHWezkFDYIm0_2'
config=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=config['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':config['token']}
def call(name,data):
 r=requests.post(URL,headers=HEAD,json={'name':name,'input':data},timeout=120)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 if not s.get('hasCanvas') or s.get('projectId')!=CANVAS_ID or not s.get('clientId'):
  raise RuntimeError('Wrong/no active WAR-108 canvas')
 return s
def sha(path):
 h=hashlib.sha256()
 with Path(path).open('rb') as f:
  for block in iter(lambda:f.read(1048576),b''):h.update(block)
 return h.hexdigest()
def video(suffix,title,path,x,y):
 out=BASE/('canvas_'+suffix+'.mp4')
 if not out.exists():
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-an','-vf','scale=800:-2','-c:v','libx264','-preset','veryfast','-crf','31','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],check=True,timeout=90)
 b=out.read_bytes();assert len(b)<5000000
 return {'type':'add_node','nodeType':'video','id':'war108-V0-'+suffix,'title':title,'x':x,'y':y,'width':650,'height':366,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(b).decode(),'naturalWidth':800,'naturalHeight':450,'mimeType':'video/mp4','sourceSha256':sha(path),'issueId':'WAR-108','stageId':'V0-VIDEO-EDIT-DUSK'}}
def main():
 outcome=json.loads((BASE/'outcome.json').read_text());assert outcome['status']=='SUCCESS_HISTORY'
 source=Path(json.loads((BASE/'execution_freeze.json').read_text())['sourceVideo'])
 v0=Path(outcome['video']);compare=BASE/'G1_vs_V0.mp4'
 assert source.is_file() and v0.is_file() and compare.is_file()
 s=state();old={n['id'] for n in s.get('nodes') or []}
 title={'type':'add_node','nodeType':'text','id':'war108-V0-title','title':'WAR-108 | V0 Video Editing — 白天→蓝调黄昏','x':0,'y':5500,'width':2000,'height':260,'metadata':{'content':'V0：使用已认可 G1 真人成片直接作为 Video1 编辑源，不输入原灰模和高斯 Picture3；官方 [video editing] 六段式，仅要求白天变蓝调黄昏、保持花园结构与人物运动。该区显示源片、H3 新片及同步对照；是否通过以人工视觉/QC 为准。','fontSize':23,'issueId':'WAR-108','stageId':'V0-VIDEO-EDIT-DUSK'}}
 ops=[title,video('source','G1 | 原始白天真人成片',source,0,5820),video('edited','V0 | 视频编辑蓝调黄昏',v0,670,5820),video('comparison','G1 / V0 | 同步并排',compare,1340,5820)]
 missing=[o for o in ops if o['id'] not in old]
 if missing:call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':120,'y':5500,'k':0.65}}]})
 s2=state();ids={n['id'] for n in s2.get('nodes') or []}
 assert all(o['id'] in ids for o in ops)
 receipt={'canvasId':CANVAS_ID,'before':len(old),'after':len(ids),'nodeIds':[o['id'] for o in ops],'status':'PASS_READBACK','at':time.time()}
 (BASE/'canvas_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(receipt,ensure_ascii=False))
if __name__=='__main__':main()
