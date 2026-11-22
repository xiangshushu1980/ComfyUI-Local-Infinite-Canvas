#!/usr/bin/env python3
"""WAR-117: publish only to the Studio11 project connected to Canvas Agent. Immutable evidence."""
from pathlib import Path
from PIL import Image
import requests,base64,hashlib,json,subprocess,io,time,sys
BASE=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-117')
PROJECT='rfhwTAgLAH4xwzA71ryEU'
CONF=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
URL=CONF['url'].rstrip('/')+'/api/tools'
HEAD={'x-canvas-agent-token':CONF['token']}
STAGE='WAR117-PICTURE-VIDEO-20261122'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def call(name,inp):
    r=requests.post(URL,headers=HEAD,json={'name':name,'input':inp},timeout=130)
    r.raise_for_status()
    js=r.json()
    if not js.get('ok'):raise RuntimeError(f'{name} refused: {str(js.get("error"))[:250]}')
    return js.get('result') or {}
def state():
    s=call('canvas_get_state',{})
    assert s.get('hasCanvas') and s.get('clientId') and s.get('projectId')==PROJECT,f'Wrong project {s.get("projectId")}; NO WRITES'
    return s
def image_op(key,path,title,x,y,width,height):
    assert path.is_file(),path
    with Image.open(path) as im: w,h=im.size
    data=path.read_bytes()
    assert 2000<len(data)<6_000_000
    return {'type':'add_node','nodeType':'image','id':'war117-'+key,'title':title,'x':x,'y':y,'width':width,'height':height,'metadata':{'content':'data:image/jpeg;base64,'+base64.b64encode(data).decode(),'mimeType':'image/jpeg','naturalWidth':w,'naturalHeight':h,'sourceSha256':sha(path),'issueId':'WAR-117','stageId':STAGE}}
def video_op(key,path,title,x,y):
    assert path.is_file(),path
    small=BASE/(f'canvas_{key}.mp4')
    if not small.exists():
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(path),'-an','-vf','scale=960:540','-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',str(small)],check=True,timeout=130)
    data=small.read_bytes()
    assert 20000<len(data)<8_000_000,(str(small),len(data))
    return {'type':'add_node','nodeType':'video','id':'war117-'+key,'title':title,'x':x,'y':y,'width':630,'height':355,'metadata':{'content':'data:video/mp4;base64,'+base64.b64encode(data).decode(),'mimeType':'video/mp4','naturalWidth':960,'naturalHeight':540,'sourceSha256':sha(path),'issueId':'WAR-117','stageId':STAGE}}
def text_op(key,title,content,x,y,width,height,fontsize=21):
    return {'type':'add_node','nodeType':'text','id':'war117-'+key,'title':title,'x':x,'y':y,'width':width,'height':height,'metadata':{'content':content,'fontSize':fontsize,'issueId':'WAR-117','stageId':STAGE}}
def main():
    # Validate target BEFORE constructing large blobs, and again immediately before each write.
    s=state()
    cases=[
        ('A_picture_wabisabi','inputs/A_wabisabi_kam_idris.jpg','侘寂/浅木自然材质参考','A · Picture + Video'),
        ('B_picture_equipment','inputs/B_coffee_equipment_crop.jpg','咖啡机与磨豆机参考','B · Picture + Video')]
    ops=[text_op('title','WAR-117｜Picture + Video · Studio11增量验证','A 侘寂风格参考｜B 设备物件参考。各新增一张 Picture 1，保留同一原生视频镜头、seed34001、8 steps、141f/24fps；复用上方 WAR-105 的 Prompt-only 两条旧视频，无须重新生成。图片来源与许可在对应图片节点，详见 docs/validation/WAR-117/README.md。',0,1190,2680,175,23)]
    for idx,(name,picrel,pictitle,vidtitle) in enumerate(cases):
        row=1420+idx*780
        d=BASE/name
        movie=d/(name+'_H3.mp4');qc=d/'QC_4cols_5times.jpg'
        assert movie.is_file() and qc.is_file(),f'Missing success/QC for {name}'
        attr=json.loads((d/'image_manifest.json').read_text())['attribution']
        ops.append(image_op(name+'-picture',BASE/picrel,pictitle,0,row,635,465))
        ops.append(video_op(name+'-video',movie,vidtitle,685,row))
        # Scale QC image to compact visual instead of huge payload
        qcsmall=BASE/('canvas_'+name+'_qc.jpg')
        if not qcsmall.exists():
            with Image.open(qc) as im:
                im.thumbnail((1560,1230))
                im.save(qcsmall,quality=84,optimize=True)
        ops.append(image_op(name+'-qc',qcsmall,'五时点：源/旧 Prompt/新 Picture/参考图',1370,row,1150,730))
        src='https://unsplash.com/photos/a-room-with-a-table-chairs-shelves-and-a-potted-plant--2yf0F1cXYA' if idx==0 else 'https://unsplash.com/photos/coffee-shop-counter-with-menu-and-espresso-machine-EIjG0XSRPHg'
        detail=('侘寂浅木材质细节，勿复制输入图构图' if idx==0 else '咖啡机/磨豆机外观参考，勿复制橙墙/商标')
        ops.append(text_op(name+'-note',f'WAR-117 {name} · 来源与对照',f'参考图：{attr["author"]} / Unsplash free license。{src}。\n{detail}。对应旧基线已在画布上方。本节点不是新基线结果的代替。',0,row+485,1290,170,18))
    existing={n['id'] for n in (s.get('nodes') or [])}
    new=[]
    for op in ops:
        if op['id'] in existing:continue
        s=state() # stop if user switched client while preparing
        ret=call('canvas_apply_ops',{'ops':[op]})
        new.append(op['id'])
        # The client may get behind immediately after high data payload: back off and read.
        time.sleep(0.25)
    fresh=state();ids={n['id'] for n in (fresh.get('nodes') or [])}
    assert all(op['id'] in ids for op in ops),'READBACK missing nodes; do not retry blindly'
    receipt={'at':time.strftime('%Y-%m-%dT%H:%M:%S%z'),'projectId':PROJECT,'clientId':fresh['clientId'],'nodeIds':[op['id'] for op in ops],'added':new,'readbackNodeCount':len(ids),'status':'PASS_READBACK'}
    p=BASE/'canvas_receipt.json'
    if p.exists():
        print('EXISTING_RECEIPT',p)
    else: p.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
    print('PUBLISHED',json.dumps({k:v for k,v in receipt.items() if k!='clientId'},ensure_ascii=False))
if __name__=='__main__':main()
