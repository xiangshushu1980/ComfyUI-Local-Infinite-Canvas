#!/usr/bin/env python3
"""Append G2 to existing authorized WAR-108 canvas without modifying Golden Baselines."""
from pathlib import Path
import requests,json,hashlib,base64,subprocess,time
BASE=Path(__file__).resolve().parent
CANVAS_ID='xLMUasAgHWezkFDYIm0_2'
config=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=config['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':config['token']}
def call(name,data):
 r=requests.post(URL,headers=HEAD,json={'name':name,'input':data},timeout=120);r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 if not s.get('hasCanvas') or s.get('projectId')!=CANVAS_ID or not s.get('clientId'):raise RuntimeError('No active intended canvas')
 return s
def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
 return h.hexdigest()
def video(suffix,title,path,x,y):
 out=BASE/('canvas_'+suffix+'.mp4')
 if not out.exists():subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-an','-vf','scale=800:-2','-c:v','libx264','-preset','veryfast','-crf','31','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],check=True,timeout=90)
 b=out.read_bytes();assert len(b)<5_000_000
 return {'type':'add_node','nodeType':'video','id':'war108-G2-'+suffix,'title':title,'x':x,'y':y,'width':650,'height':366,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(b).decode(),'naturalWidth':800,'naturalHeight':450,'mimeType':'video/mp4','sourceSha256':sha(path),'issueId':'WAR-108','stageId':'G2-GENERIC-REINTERPRETATION'}}
def main():
 outcome=json.loads((BASE/'outcome.json').read_text());assert outcome['status']=='SUCCESS_HISTORY'
 g2=Path(outcome['video']);g1=Path('/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4')
 compare=BASE/'G1_vs_G2_comparison.mp4';assert g1.is_file() and g2.is_file() and compare.is_file()
 s=state(); old={n['id'] for n in s.get('nodes') or []}
 title={'type':'add_node','nodeType':'text','id':'war108-G2-title','title':'WAR-108｜G2 通用场景再诠释（待用户审阅）','x':0,'y':2920,'width':2000,'height':310,'metadata':{'content':'G1 成功基线 vs G2 通用场景补全。G2 仅改 Subject 3 的 partially_preserved 语义：参考同一庭院并自然补全为真实实拍环境。不针对具体缺陷、不添加环境风动。其余输入/seed=34001/8steps/141f/人物与镜头提示词全部固定。尚未进行用户视觉验收。','fontSize':24,'issueId':'WAR-108','stageId':'G2-GENERIC-REINTERPRETATION'}}
 ops=[title,video('g1','G1｜成功 Golden Baseline',g1,0,3300),video('g2','G2｜通用补全候选',g2,670,3300),video('compare','G1 / G2｜同步对照',compare,1340,3300)]
 missing=[o for o in ops if o['id'] not in old]
 if missing:call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':120,'y':2780,'k':0.65}}]})
 s2=state();ids={n['id'] for n in s2.get('nodes') or []}
 assert all(o['id'] in ids for o in ops)
 receipt={'canvasId':CANVAS_ID,'before':len(old),'after':len(ids),'ids':[o['id'] for o in ops],'status':'PASS_READBACK','at':time.time()}
 (BASE/'canvas_receipt.json').write_text(json.dumps(receipt,indent=2,ensure_ascii=False))
 print(json.dumps(receipt,ensure_ascii=False))
if __name__=='__main__':main()
