#!/home/sean/projects/ComfyUI/venv/bin/python
"""Publish WAR-108 Video Editing V0-V3 to user's currently connected target canvas, idempotently."""
from pathlib import Path
import json,hashlib,base64,subprocess,requests,time
ROOT=Path(__file__).resolve().parent
CANVAS='xLMUasAgHWezkFDYIm0_2'
conf=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=conf['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':conf['token']}
CONFIG=[
 ('V0','run_V0_video_edit_dusk_20261122','黄昏光照 — 成功','G1_vs_V0.mp4',5500),
 ('V1','run_V1_daylight_surface_edit_20261122','白天材质重绘 — 未观察到明显变化','G1_vs_V1.mp4',6800),
 ('V2','run_V2_flowering_shrub_swap_20261122','粉红花→白色花簇 — 变化明显，范围有漂移','G1_vs_V2.mp4',8100),
 ('V3','run_V3_image_guided_white_flowers_20261122','图片引导花丛修改 — 以实验报告为准','G1_vs_V3.mp4',9400),
]
def call(name,input):
 r=requests.post(URL,headers=HEAD,json={'name':name,'input':input},timeout=125);r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 if not s.get('hasCanvas') or s.get('projectId')!=CANVAS or not s.get('clientId'):
  raise RuntimeError('Wrong/no connected WAR-108 canvas; do not publish')
 return s
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
def vid(base,name,path,title,x,y,stage):
 small=base/('canvas_'+name+'.mp4')
 if not small.exists():
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-an','-vf','scale=800:-2','-c:v','libx264','-preset','veryfast','-crf','31','-pix_fmt','yuv420p','-movflags','+faststart',str(small)],check=True,timeout=120)
 b=small.read_bytes();assert len(b)<5_000_000
 return {'type':'add_node','nodeType':'video','id':'war108-'+stage+'-'+name,'title':title,'x':x,'y':y,'width':650,'height':366,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(b).decode(),'mimeType':'video/mp4','naturalWidth':800,'naturalHeight':450,'sourceSha256':sha(path),'issueId':'WAR-108','stageId':stage}}
def main():
 st=state()
 source=Path(json.loads((ROOT/CONFIG[0][1]/'execution_freeze.json').read_text())['sourceVideo'])
 for stage,folder,brief,compare,y in CONFIG:
  run=ROOT/folder
  outcome=json.loads((run/'outcome.json').read_text());assert outcome['status']=='SUCCESS_HISTORY'
  edited=Path(outcome['video']);comparison=run/compare
  assert source.exists() and edited.exists() and comparison.exists()
  st=state();old={n['id'] for n in st.get('nodes') or []}
  title={'type':'add_node','nodeType':'text','id':'war108-'+stage+'-title','title':'WAR-108 | '+stage+' '+brief,'x':0,'y':y,'width':1990,'height':260,'metadata':{'content':'视频编辑实验 '+stage+'：同一G1源片，独立Video Editing六段提示词；请通过三条同步素材与Eric README§22和各子目录报告对照。','fontSize':23,'issueId':'WAR-108','stageId':stage}}
  ops=[title,vid(run,'g1',source,'G1 原始真人源片',0,y+310,stage),
       vid(run,'edit',edited,stage+' 新生成视频',670,y+310,stage),
       vid(run,'compare',comparison,stage+' 同步对照',1340,y+310,stage)]
  missing=[a for a in ops if a['id'] not in old]
  if missing:call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':120,'y':y-120,'k':0.65}}]})
  post=state();ids={n['id'] for n in post.get('nodes') or []}
  assert all(o['id'] in ids for o in ops)
  receipt={'canvasId':CANVAS,'stage':stage,'before':len(old),'after':len(ids),'ids':[o['id'] for o in ops],'status':'PASS_READBACK','at':time.time()}
  (run/'canvas_receipt.json').write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n')
  print(stage,receipt['status'],receipt['before'],receipt['after'],flush=True)
if __name__=='__main__':main()
