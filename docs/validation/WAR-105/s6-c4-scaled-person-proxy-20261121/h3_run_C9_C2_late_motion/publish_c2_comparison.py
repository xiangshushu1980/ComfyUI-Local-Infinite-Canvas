from pathlib import Path
import json,base64,subprocess,hashlib,requests
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121/h3_run_C9_C2_late_motion')
orig=Path('/home/sean/projects/ComfyUI/output/WAR-105/S6-C2/C2_neutral_1p62_1p76_seed34001_00001_.mp4')
tiny=BASE/'c2_baseline_canvas.mp4'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(orig),'-an','-vf','scale=800:-2','-c:v','libx264','-preset','veryfast','-crf','31','-pix_fmt','yuv420p','-movflags','+faststart',str(tiny)],check=True)
raw=tiny.read_bytes();assert len(raw)<3000000
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
session=requests.Session();session.headers['x-canvas-agent-token']=cfg['token'];api=cfg['url'].rstrip('/')+'/api/tools'
def call(name,inp):
 r=session.post(api,json={'name':name,'input':inp},timeout=130);r.raise_for_status();x=r.json()
 if not x.get('ok'):raise RuntimeError(str(x.get('error')))
 return x.get('result') or {}
st=call('canvas_get_state',{})
assert st.get('hasCanvas') and st.get('projectId')=='0IUCMQLGZknVwSKr2durI' and st.get('clientId')
ids={n['id'] for n in st['nodes']}
vid={'type':'add_node','nodeType':'video','id':'war105-s6-c9-c2-baseline-20261121','title':'C9 对比｜原 C2 H3 成片（历史冻结）','x':2880,'y':19900,'width':1280,'height':720,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(raw).decode(),'naturalWidth':800,'naturalHeight':450,'mimeType':'video/mp4','sourceSha256':hashlib.sha256(orig.read_bytes()).hexdigest(),'issueId':'WAR-105','stageId':'S6-C9'}}
report='C9 复测初审：C9 相比 C2 只在原 Prompt 增加一句后半程持续自然行走。原 C2 的人形代理、三张 Picture 和 Blender Video1、141f、8step、seed34001 全部复用。两轮均能保持庭院高位构图、无明显彩色/灰柱代理残留；但在后半段女性与男性屏幕位置逐渐重叠，结尾主要只见男性，路线/角色分离依然不理想。初步抽样未显示明显改善；完整步态与遮挡请播放 C2 与 C9 视频对照。'
note={'type':'add_node','nodeType':'text','id':'war105-s6-c9-review-20261121','title':'C9｜与 C2 的差异审阅','x':0,'y':21000,'width':1680,'height':450,'metadata':{'content':report,'fontSize':18,'issueId':'WAR-105','stageId':'S6-C9'}}
missing=[n for n in [vid,note] if n['id'] not in ids]
if missing:call('canvas_apply_ops',{'ops':missing})
after=call('canvas_get_state',{})
assert all(x['id'] in {n['id'] for n in after['nodes']} for x in [vid,note])
receipt={'status':'PASS_READBACK','before':len(ids),'after':len(after['nodes']),'ids':[x['id'] for x in [vid,note]],'sourceC2sha256':vid['metadata']['sourceSha256']}
(BASE/'canvas_comparison_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt,ensure_ascii=False))
