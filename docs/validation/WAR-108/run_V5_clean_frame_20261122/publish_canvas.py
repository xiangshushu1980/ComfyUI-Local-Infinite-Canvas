#!/usr/bin/env python3
"""WAR108 V5 idempotent additive publication; only connected correct canvas."""
from pathlib import Path
import hashlib,base64,json,subprocess,time
import requests
R=Path(__file__).resolve().parent
CANVAS='xLMUasAgHWezkFDYIm0_2'
config=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=config['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':config['token']}
STAGE='V5-QWEN-H3-CLEAN-FRAME'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def call(n,args):
 resp=requests.post(URL,headers=HEAD,json={'name':n,'input':args},timeout=160);resp.raise_for_status()
 x=resp.json()
 if not x.get('ok'):raise RuntimeError(str(x.get('error')))
 return x.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 assert s.get('hasCanvas') and s.get('clientId') and s.get('projectId')==CANVAS,('Wrong canvas or disconnected',s.get('projectId'),s.get('hasCanvas'))
 return s
def text(id,title,content,x,y,w,h):
 return {'type':'add_node','nodeType':'text','id':'war108-V5-'+id,'title':title,'x':x,'y':y,'width':w,'height':h,
         'metadata':{'content':content,'fontSize':23,'issueId':'WAR-108','stageId':STAGE}}
def image(id,p,title,x,y,w,h):
 from PIL import Image
 p=Path(p)
 out=R/('canvas_'+id+'.jpg')
 if not out.exists():Image.open(p).convert('RGB').save(out,format='JPEG',quality=87,optimize=True)
 blob=out.read_bytes()
 assert len(blob)<2500000
 im=Image.open(out)
 return {'type':'add_node','nodeType':'image','id':'war108-V5-'+id,'title':title,'x':x,'y':y,'width':w,'height':h,
         'metadata':{'content':'data:image/jpeg;base64,'+base64.b64encode(blob).decode(),'mimeType':'image/jpeg',
          'naturalWidth':im.width,'naturalHeight':im.height,'sourceSha256':sha(p),'issueId':'WAR-108','stageId':STAGE}}
def video(id,p,title,x,y,w,h,compress=True):
 p=Path(p);out=R/('canvas_'+id+'.mp4')
 if compress and not out.exists():
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(p),'-an','-vf','scale=960:-2',
     '-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],check=True,timeout=130)
 if not compress:out=p
 blob=out.read_bytes();assert len(blob)<8000000,(id,len(blob))
 j=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',str(out)],text=True))
 dims=j['streams'][0]
 return {'type':'add_node','nodeType':'video','id':'war108-V5-'+id,'title':title,'x':x,'y':y,'width':w,'height':h,
         'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(blob).decode(),'mimeType':'video/mp4',
           'naturalWidth':dims['width'],'naturalHeight':dims['height'],'sourceSha256':sha(p),'issueId':'WAR-108','stageId':STAGE}}
def main():
 out=json.loads((R/'h3_outcome.json').read_text())
 assert out['status']=='SUCCESS' and sha(R/'h3_v5_output.mp4')==out['outputSHA256']
 assert json.loads((R/'qwen_outcome.json').read_text())['status']=='SUCCESS'
 assert (R/'V5_ROI_three_times.jpg').exists() and (R/'V5_triple_synced.mp4').exists()
 initial=state();existing={x['id'] for x in initial.get('nodes') or []}
 y=13000
 ops=[
 text('title','WAR-108｜V5 有瑕疵视频 + Qwen 清洁关键帧',
  '原始 GS Video1（左屋檐有大片白色 splat 光斑）→ Qwen Image 2.1 按 0.2s/5.4s 同景参考修好一张目标图 → H3 Ref2VA [video editing + reference generation]。核心验收：光斑是否真的移除、相机运动与园林结构是否保持；下方是 R0 / V4B / V5 同步三联及局部 ROI。视觉审阅和结论见 Eric README §25，不可因 History success 即标修复成功。',0,y,2000,290),
 image('source-frame',R/'gs_t0p2.png','V5 源视频 0.2s：带白色高斯光斑',0,y+330,640,360),
 image('clean-picture',R/'qwen_raw_target.png','V5 Picture 1：Qwen 完整修复目标图',670,y+330,640,360),
 video('h3-output',R/'h3_v5_output.mp4','V5 H3 输出：原 GS 视频+清洁图',1340,y+330,640,360),
 video('sync-triptych',R/'V5_triple_synced.mp4','同步视频：R0 原 GS｜V4 B 文字修复｜V5 Qwen+H3',0,y+760,1980,420,compress=False),
 image('roi',R/'V5_ROI_three_times.jpg','0.2 / 2.1 / 5.4秒屋檐 ROI 三联',0,y+1220,1755,1350)
 ]
 missing=[x for x in ops if x['id'] not in existing]
 if missing:
  call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':120,'y':y-100,'k':0.62}}]})
 s=state();ids={x['id'] for x in s.get('nodes') or []}
 assert all(x['id'] in ids for x in ops)
 receipt={'at':time.time(),'projectId':CANVAS,'clientId':s.get('clientId'),
   'nodeCountBefore':len(existing),'nodeCountAfter':len(ids),
   'addedIds':[x['id'] for x in missing],'expectedIds':[x['id'] for x in ops],'status':'PASS_READBACK'}
 p=R/'canvas_receipt.json'
 assert not p.exists();p.write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n')
 print('V5_CANVAS_OK',json.dumps({k:v for k,v in receipt.items() if k!='clientId'},ensure_ascii=False),flush=True)
if __name__=='__main__':main()
