#!/usr/bin/env python3
"""Publish two real corrective Blender revisions into existing 009 Canvas group."""
import importlib.util,json,sys
from pathlib import Path
P=Path(__file__).resolve().parent
s=importlib.util.spec_from_file_location('publish_009',P/'publish_canvas.py')
m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
st=m.state();base=next(n for n in st['nodes'] if n['id']==m.ID)
x=base['position']['x'];y=base['position']['y']
for stage,src,prev,ver,stageid,description,xx in [
 ('chairs_corrected','corrected','v4','v5','03b_correct_chair_layout',
  '旧初版四把椅子按东南西北各一把摆放，与真实 Qwen D22 中远侧两把/近侧两把不吻合。现保持失败证据并按图中行列关系调整两排；房间尺寸和精确坐标仍属 Agent 假设。',x+6600),
 ('corrected_moved','corrected_moved','v5','v6','04b_corrected_prop_move',
  '在修正的两排四椅上再次移动独立 red_mug；pen 世界矩阵保持不变。真实前后 .blend 各一份，三视图复核；未运行 H3。',x+7900)
]:
 ev=m.event(stageid);assert ev.get('status')=='SUCCESS',(stageid,ev)
 paths=['main','top','reverse']
 ids=['war96-009-'+stage+'-'+v for v in paths]
 ops=[m.img(n,'009｜'+stage+'｜'+v,P/'blender_run'/(src+'_'+v+'.png'),
   xx,y+j*620,stageid,{'wallDurationMs':ev['wallDurationMs'],'revisionId':ev.get('revisionId')})
   for j,(n,v) in enumerate(zip(ids,paths))]
 ops.append({'type':'connect_nodes','fromNodeId':'war96-009-blender-main' if stage=='chairs_corrected' else 'war96-009-chairs_corrected-main','toNodeId':ids[0]})
 md=m.write_md(ver,m.cur_md(prev)+'\n\n## '+('03b · 修正大结构失败候选' if stage=='chairs_corrected' else '04b · 修正后重新完成道具状态测试')+'\n'
 '- '+description+'\n'
 '- UTC '+ev['startedAtUtc']+' → '+ev['endedAtUtc']+'；墙钟 '+str(ev['wallDurationMs'])+' ms。\n'
 '- revision='+ev.get('revisionId','unknown')+'；实际 .blend 与审计 JSON 在 experiment-009-meeting-props/blender_run/。')
 m.publish(stage,ops,ids,md)
print('009_CANVAS_CORRECTION_STAGES_DONE')
