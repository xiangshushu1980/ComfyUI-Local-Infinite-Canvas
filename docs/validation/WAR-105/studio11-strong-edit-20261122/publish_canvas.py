#!/usr/bin/env python3
"""Publish approved Studio11 strong-trajectory video variants into ONLY one dedicated connected Canvas project."""
import json,hashlib,base64,time,subprocess,sys
from pathlib import Path
import requests
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/studio11-strong-edit-20261122')
ASSET=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122')
PROJECT='rfhwTAgLAH4xwzA71ryEU'
STAGE='WAR105-STUDIO11-STRONG-20261122'
CONF=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=CONF['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':CONF['token']}
VARIANTS={
 'source':(ASSET/'Studio11_StrongTruckDolly_141f_24fps.mp4','① Blender · 大幅横移+前推原生高斯',0),
 'A_wabisabi':(BASE/'A_wabisabi/A_wabisabi_H3.mp4','② H3 A · 日式侘寂全屋改造',670),
 'B_coffee_bar':(BASE/'B_coffee_bar/B_coffee_bar_H3.mp4','③ H3 B · 餐厅变精品咖啡吧台',1340),
 'C_cyberpunk':(BASE/'C_cyberpunk/C_cyberpunk_H3.mp4','④ H3 C · 整屋赛博未来改造',2010)
}
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(2**20),b''):h.update(b)
 return h.hexdigest()
def call(name,input):
 r=requests.post(URL,headers=HEAD,json={'name':name,'input':input},timeout=130)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(f'{name}: {j.get("error")}')
 return j.get('result') or {}
def state():
 s=call('canvas_get_state',{})
 assert s.get('hasCanvas') and s.get('clientId') and s.get('projectId')==PROJECT, 'Connected Canvas project mismatch; abort'
 return s
def mp4_op(name):
 path,title,x=VARIANTS[name]
 if not path.is_file():return None
 small=BASE/('canvas_'+name+'.mp4')
 if not small.exists():
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-an','-vf','scale=960:540','-c:v','libx264','-preset','veryfast','-crf','26','-pix_fmt','yuv420p','-movflags','+faststart',str(small)],check=True,timeout=110)
 blob=small.read_bytes()
 assert 15000<len(blob)<8_000_000,(name,len(blob))
 return {'type':'add_node','nodeType':'video','id':'war105-strong-'+name,'title':title,'x':x,'y':390,'width':630,'height':356,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(blob).decode(),'mimeType':'video/mp4','naturalWidth':960,'naturalHeight':540,'sourceSha256':sha(path),'issueId':'WAR-105','stageId':STAGE}}
def main():
 s=state()
 title={'type':'add_node','nodeType':'text','id':'war105-strong-title','title':'WAR-105｜Studio11 原生高斯→H3 强编辑 · 大运镜 A/B/C','x':0,'y':0,'width':2580,'height':335,'metadata':{'content':'【源资产】Studio 11，5M 3D Gaussian Splatting，Goce Milanoski，CC BY 4.0；来源 https://superspl.at/scene/c37cb759 。\n【同一参考源】Blender 5.3 原生 EEVEE 5.875秒 / 141帧 / 24fps，明显横移+前推（不是小幅推镜），前景沙发→餐厅咖啡区的视差变化。\n【三组 H3 Video Editing】A：全屋侘寂日式风；B：右侧餐厅完整换成专业咖啡吧台；C：整个房间换成霓虹赛博未来客厅。同一Video1、seed 34001、8 steps、无参考图片，每组独立一次。\n【审阅标准】观察强运镜下原有空间结构与相机轨迹、替换物体的稳定性、风格是否足够激进；本试验仅改 H3 视频，不改原 PLY。','fontSize':23,'issueId':'WAR-105','stageId':STAGE}}
 ops=[title]+[x for name in VARIANTS if (x:=mp4_op(name)) is not None]
 if len(ops)==5:
  note_texts={
   'source': '原生3DGS强运镜｜Blender5.3 141帧/24fps/5.875s。大幅侧移+前推，相机位移约2.24坐标单位（前轮0.55），真实渲染66.07秒。没有修改原始5M Gaussian PLY。',
   'A_wabisabi': 'H3 · 侘寂风 PASS｜原现代公寓整体改成木墙、障子门、墨画、竹编灯具和日本家具。0.2/1.4/2.6/3.8/5.4s五时点风格连续；门窗和家具存在再构造，不是像素级保留。',
   'B_coffee_bar': 'H3 · 空间功能替换 PASS｜原右侧餐桌椅消失，替换成咖啡柜台、意式咖啡机、磨豆机、杯架、吧椅，左侧客厅大体保留。五时点跟随推进，局部范围控制较好。',
   'C_cyberpunk': 'H3 · 全局世界观替换 PASS｜整屋变成暗色赛博空间、青紫霓虹、全息屏、新沙发与未来家具，窗外变成夜色城市。五时点镜头运动保持大趋势，空间几何重构更激进。'
  }
  for key,desc in note_texts.items():
   ops.append({'type':'add_node','nodeType':'text','id':'war105-strong-note-'+key,'title':'验收｜'+VARIANTS[key][1],'x':VARIANTS[key][2],'y':820,'width':630,'height':300,'metadata':{'content':desc,'fontSize':20,'issueId':'WAR-105','stageId':STAGE}})
 existing={n['id'] for n in (s.get('nodes') or [])}
 missing=[x for x in ops if x['id'] not in existing]
 if missing:
  call('canvas_apply_ops',{'ops':missing+[{'type':'set_viewport','viewport':{'x':60,'y':20,'k':0.46}}]})
 ss=state();ids={n['id'] for n in (ss.get('nodes') or [])}
 assert all(x['id'] in ids for x in ops)
 receipt={'at':time.time(),'projectId':PROJECT,'clientId':ss['clientId'],'newNodeIds':[o['id'] for o in missing],'totalNodes':len(ids),'available':list(VARIANTS.keys()),'published':list(n for n in VARIANTS if (BASE/('canvas_'+n+'.mp4')).exists()),'status':'PASS_READBACK'}
 (BASE/'canvas_receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
 print('PUBLISHED',json.dumps({k:v for k,v in receipt.items() if k!='clientId'},ensure_ascii=False))
if __name__=='__main__':main()
