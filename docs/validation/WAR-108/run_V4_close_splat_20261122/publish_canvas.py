#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108 V4 publish into matching connected canvas only; idempotent new nodes."""
from pathlib import Path
import json,base64,hashlib,subprocess,time,requests
BASE=Path(__file__).resolve().parent
CANVAS='xLMUasAgHWezkFDYIm0_2'
conf=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=conf['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':conf['token']}
STAGE='V4-GS-CLOSE'
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
def call(name,args):
 r=requests.post(URL,headers=HEAD,json={'name':name,'input':args},timeout=130)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 assert s.get('hasCanvas') and s.get('projectId')==CANVAS and s.get('clientId'),"No matching connected canvas, aborting"
 return s
def video(idname,path,title,x,y,width=650,height=366,resize=True):
 path=Path(path);assert path.is_file()
 smaller=BASE/('canvas_'+idname+'.mp4')
 if resize and not smaller.exists():
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),
    '-an','-vf','scale=960:-2','-c:v','libx264','-preset','veryfast','-crf','27',
    '-pix_fmt','yuv420p','-movflags','+faststart',str(smaller)],check=True,timeout=120)
 if not resize: smaller=path
 blob=smaller.read_bytes();assert len(blob)<8_000_000,(idname,len(blob))
 return {'type':'add_node','nodeType':'video','id':'war108-V4-'+idname,'title':title,
  'x':x,'y':y,'width':width,'height':height,'metadata':{'content':'data:video/mp4;base64,'+
  base64.b64encode(blob).decode(),'mimeType':'video/mp4','naturalWidth':1536 if not resize else 960,
  'naturalHeight':288 if not resize else 540,'sourceSha256':sha(path),'issueId':'WAR-108','stageId':STAGE}}
def jpeg(idname,path,title,x,y,width,height):
 p=Path(path);b=p.read_bytes();assert len(b)<2_500_000
 return {'type':'add_node','nodeType':'image','id':'war108-V4-'+idname,'title':title,
  'x':x,'y':y,'width':width,'height':height,'metadata':{'content':'data:image/jpeg;base64,'+
  base64.b64encode(b).decode(),'naturalWidth':1665,'naturalHeight':495,'mimeType':'image/jpeg',
  'issueId':'WAR-108','stageId':STAGE,'sourceSha256':sha(p)}}
def main():
 first=state()
 source=Path(json.loads((BASE/'A_generic/execution_freeze.json').read_text())['sourceVideo'])
 a=json.loads((BASE/'A_generic/outcome.json').read_text());b=json.loads((BASE/'B_explicit/outcome.json').read_text())
 assert a['status']=='SUCCESS_HISTORY' and b['status']=='SUCCESS_HISTORY'
 assert sha(a['video'])==a['sha256'] and sha(b['video'])==b['sha256']
 assert sha(source)==json.loads((BASE/'A_generic/execution_freeze.json').read_text())['sourceSha256']
 assert (BASE/'GS_A_B_synced.mp4').is_file() and (BASE/'ROI_left_roof_t0_2.jpg').is_file()
 y=10700
 title={'type':'add_node','nodeType':'text','id':'war108-V4-title','title':'WAR-108｜V4 GS 光斑修复：自主 vs 明确编辑',
  'x':0,'y':y,'width':2000,'height':310,'metadata':{'content':
    '同一个新渲染原生3DGS参考视频（无人物；左屋檐存在白色半透明高斯光斑）。A：只要求自然真实、模型自主判断；B：明确左侧屋檐光斑位置与恢复目标。保持同一 H3 Ref2VA / seed / 8 steps / 141帧 / 24fps。左→右：GS 原始输入、A 通用修复、B 定点修复；下面是三视频同步对照和重点光斑 ROI。结论以 Eric README §24 和 Agent 视觉 QC 为准。',
    'fontSize':23,'issueId':'WAR-108','stageId':STAGE}}
 ops=[title,
      video('source',source,'R0 | 原生高斯光斑输入',0,y+340),
      video('A-generic',a['video'],'V4A | 通用自动清理',670,y+340),
      video('B-explicit',b['video'],'V4B | 指定屋檐光斑修复',1340,y+340),
      video('triptych',BASE/'GS_A_B_synced.mp4','原始GS / A自主 / B明确 — 同步三联',0,y+800,width=1990,height=415,resize=False),
      jpeg('roi',BASE/'ROI_left_roof_t0_2.jpg','0.2s 屋檐光斑局部放大：原片 / A / B',0,y+1320,1600,476)]
 existing={n['id'] for n in first.get('nodes') or []}
 missing=[op for op in ops if op['id'] not in existing]
 if missing: call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':120,'y':y-100,'k':0.62}}]})
 s=state();ids={n['id'] for n in s.get('nodes') or []}
 assert all(op['id'] in ids for op in ops)
 receipt={'canvasId':CANVAS,'newNodes':[x['id'] for x in missing],
  'expectedNodeIds':[x['id'] for x in ops],'nodeCountBefore':len(existing),
  'nodeCountAfter':len(ids),'result':'PASS_READBACK','at':time.time()}
 (BASE/'canvas_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
 print('V4_CANVAS_OK',json.dumps(receipt,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
