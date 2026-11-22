#!/usr/bin/env python3
"""WAR-117 B_clean_object: append only after verified H3 success and correct Studio11 client."""
import json,hashlib,time,subprocess
from pathlib import Path
from PIL import Image
from publish_canvas import state,call,PROJECT,BASE,image_op,video_op,text_op
D=BASE/'B_clean_object'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def make_preview(input_file,out_file,resize=1500,quality=82):
    assert input_file.is_file(),str(input_file)
    if not out_file.exists():
        with Image.open(input_file) as im:
            rgb=im.convert('RGB')
            rgb.thumbnail((resize,resize))
            rgb.save(out_file,quality=quality,optimize=True)
    assert out_file.stat().st_size<5_000_000
    return out_file
def main():
    prior=BASE/'canvas_receipt.json'
    assert prior.exists(),'Prior A/B published receipt missing'
    rec=json.loads(prior.read_text())
    assert rec['projectId']==PROJECT and rec['status']=='PASS_READBACK'
    state() # no wrong-canvas writes
    freeze=json.loads((D/'execution_freeze.json').read_text())
    out=json.loads((D/'outcome.json').read_text())
    hist=json.loads((D/'history.json').read_text())
    assert hist['status']['status_str']=='success' and hist['status']['completed']
    video=D/'B_clean_object_H3.mp4'
    assert video.is_file() and sha(video)==out['videoSHA256']
    assert (D/'lease_once/hive-dcr-released.json').is_file()
    mask=make_preview(D/'B_rmbg2_mask.png',D/'canvas_mask.jpg')
    neutral=make_preview(D/'B_clean_object_neutral.png',D/'canvas_neutral.jpg')
    qc=make_preview(D/'B_clean_qc_6cols_5times.jpg',D/'canvas_clean_qc.jpg',1900,85)
    ops=[
      text_op('B-clean-title','WAR-117 · B2 去背景参考图片单变量消融','同一 Studio11 Video1 + 同一 B Prompt（字节完全相同）/seed34001/8steps/141帧，仅改变 Picture1：咖啡设备原照片→RMBG-2.0去背景、中性浅灰底。比较原图污染、机器结构与镜头空间。',0,3020,2800,165,22),
      image_op('B-clean-mask',mask,'① RMBG-2.0 · 原图背景遮罩',0,3210,565,495),
      image_op('B-clean-picture',neutral,'② Picture1 · RMBG中性背景设备',615,3210,565,495),
      video_op('B-clean-video',video,'③ H3 · 去背景 Picture+Video',1240,3210),
      image_op('B-clean-qc',qc,'④ B消融对照｜五时间点、六列',1930,3210,1130,725),
      text_op('B-clean-note','B2 消融 · 冻结与验收',f'原图片、模型、Prompt、Video1、seed和长度不变；只换Picture图像。原图片 SHA={freeze["originalPictureSHA256"]}; 清理图 SHA={freeze["pictureSHA256"]}; 完整真实视频 SHA={out["videoSHA256"]}。\n生成耗时 {out["elapsedSeconds"]}s，ComfyUI History SUCCESS；RMBG模型为已缓存RMBG-2.0。观察/限制见WAR-117 README。',0,3760,1870,260,18)
    ]
    existing={x.get('id') for x in (state().get('nodes') or [])}
    added=[]
    for op in ops:
        if op['id'] in existing:continue
        state()
        call('canvas_apply_ops',{'ops':[op]})
        added.append(op['id'])
        time.sleep(.3)
    current=state();ids={x.get('id') for x in current.get('nodes') or []}
    assert all(o['id'] in ids for o in ops)
    receipt={'projectId':PROJECT,'at':time.strftime('%FT%T%z'),'nodeIds':[op['id'] for op in ops],'added':added,'nodeCountAfter':len(ids),'clientId':current['clientId'],'status':'PASS_READBACK'}
    path=D/'canvas_receipt.json'
    if path.exists():
       print('EXISTING RECEIPT',path)
    else:path.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
    print('PUBLISHED_B2',json.dumps({k:v for k,v in receipt.items() if k!='clientId'},ensure_ascii=False),flush=True)
if __name__=='__main__':main()
