#!/usr/bin/env python3
"""WAR-96 010 office: reuse publication helper from frozen 009 experiment; no production edits."""
import importlib.util,json,sys
from pathlib import Path
R=Path(__file__).resolve().parent
P=R.parent/'experiment-009-meeting-props/publish_canvas.py'
sp=importlib.util.spec_from_file_location('p009helper',P)
m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
m.R=R;m.ID='war96-010-main-markdown';m.BASE={'experimentSequenceNo':10,'experimentKey':'WAR-96-010-OFFICE-PROPS',
 'issueId':'WAR-96','studyOnly':True,'formalApproval':False}
def init():
 before=m.state();old={n['id']:n for n in before['nodes']}
 assert m.ID not in old
 reg=json.loads(m.REG.read_text());assert reg['nextSequence']==10 and reg['lastAllocated']==9
 x=max(n['position']['x']+n.get('width',900) for n in before['nodes'])+800;y=80
 req=json.loads((R/'request-frozen.json').read_text())
 ev=m.event('OFFICE_qwen_P_96111931');assert ev['status']=='SUCCESS'
 sourceSha=m.sha(R/'qwen_source.png')
 txt=m.write_md('v1','# 010 · WAR-96 / 办公桌分层恢复\n\n'
 '## 00–01 · 真正的 Prompt→Qwen 图片\n'
 '- 单次全新 Qwen 2.1 Turbo INT8，seed 96111931，1024×576 / 8steps；未使用参考图。\n'
 '- 源图 SHA256 '+sourceSha+'。\n'
 '- UTC '+ev['startedAtUtc']+' → '+ev['endedAtUtc']+'，含租约和传输墙钟 '+str(ev['wallDurationMs'])+'ms。\n'
 '- 图片可见：桌、人体工学椅、文件柜、笔记本电脑、手机、笔、蓝色文件夹。\n'
 '- **失败案例：Prompt 要求门打开，生成图中的右墙门关闭**。不重抽图，限定通道复核范围。\n'
 '- 米制位置及小道具深度尚未恢复；等待 DA3、Blender、道具移动和用户审阅。')
 ops=[m.textnode(m.ID,'010 · 办公桌分层恢复主 Markdown',txt,x,y,'00_main'),
      m.textnode('war96-010-input-prompt','010｜真实 Qwen Prompt',req['prompt'],x+960,y,'00_prompt_input'),
      m.img('war96-010-qwen-output','010｜真实 Qwen 全新生成原图',R/'qwen_source.png',
        x+1920,y,'01_qwen_real',{'seed':96111931,'sourcePromptSha256':req['promptSha256'],
         'stageDurationMs':ev['wallDurationMs'],'promptId':json.loads((R/'run_P_96111931/result.json').read_text())['promptId']})]
 ids=[o['id'] for o in ops];m.save(R/'canvas-init-intent.json',{'atUtc':m.utc(),'ids':ids,'before':len(old)})
 m.api('canvas_apply_ops',{'ops':ops+[{'type':'update_node','id':m.ID,'patch':{'type':'markdown:doc'}}]})
 after=m.state();n={v['id']:v for v in after['nodes']}
 assert len(n)==len(old)+len(ids) and n[m.ID]['type']=='markdown:doc'
 assert n[m.ID]['metadata']['content']==txt[:120]+'...'
 assert all(n[k]==v for k,v in old.items())
 assert len(after['connections'])==len(before['connections'])
 m.save(R/'canvas-init-receipt.json',{'status':'PASS_OFFICIAL_CANVAS_API','atUtc':m.utc(),
 'before':len(old),'after':len(n),'ids':ids,'oldNodesPreserved':True,'browserPixelVerified':False})
 reg['lastAllocated']=10;reg['nextSequence']=11
 reg['groups'].append({'no':10,'key':'WAR-96-010-OFFICE-PROPS','issue':'WAR-96',
 'title':'010 · 办公桌大结构 + 小道具分层恢复','headingNodeId':m.ID,'memberNodeIds':ids,
 'evidencePath':'../experiment-010-office-props/README.md','formalApproval':False,
 'latestStage':'qwen_image','createdAtUtc':m.utc()})
 m.REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
 print('010_CANVAS_INIT',len(n))
def da3():
 ev=m.event('02_da3_office');assert ev.get('status')=='SUCCESS'
 s=m.state();a=next(n for n in s['nodes'] if n['id']==m.ID);x=a['position']['x'];y=a['position']['y']
 p=R/'da3_run_01';glb=m.sha(p/'surface.glb')
 ids=['war96-010-da3-depth','war96-010-da3-confidence']
 ops=[m.img(ids[0],'010｜DA3 深度',p/'depth.png',x+3120,y,'02_da3',
            {'sourceGlbSha256':glb,'stageWallDurationMs':ev['wallDurationMs']}),
      m.img(ids[1],'010｜DA3 置信度',p/'confidence.png',x+3120,y+730,'02_da3',
            {'sourceGlbSha256':glb})]
 ops.append({'type':'connect_nodes','fromNodeId':'war96-010-qwen-output','toNodeId':ids[0]})
 txt=m.write_md('v2',m.cur_md('v1')+'\n\n## 02 · DA3 大结构真实推理\n'
 '- DA3 Base mono / 504px；深度、置信和 GLB 原件保存。\n'
 '- UTC '+ev['startedAtUtc']+' → '+ev['endedAtUtc']+'；墙钟 '+str(ev['wallDurationMs'])+' ms。\n'
 '- GLB SHA256 '+glb+'；只含可见2.5D表面，非米制房间，不支持对手机/笔的独立对象识别。')
 m.publish('da3',ops,ids,txt)
def render(stage):
 ev=m.event('03_blender_office_initial' if stage=='blender' else '04_office_phone_move')
 assert ev.get('status')=='SUCCESS'
 s=m.state();a=next(n for n in s['nodes'] if n['id']==m.ID);x=a['position']['x'];y=a['position']['y']
 oldv,newv,prefix,xdelta,ref=('v2','v3','initial',4360,'war96-010-da3-depth') if stage=='blender' else ('v3','v4','moved',5620,'war96-010-blender-main')
 suffix='blender' if stage=='blender' else 'phone-moved'
 ids=['war96-010-'+suffix+'-'+v for v in ('main','top','reverse')]
 ops=[m.img(n,'010｜'+prefix+'｜'+v,R/'blender_run'/(prefix+'_'+v+'.png'),x+xdelta,y+j*620,
 stage,{'stageWallDurationMs':ev['wallDurationMs'],'revisionId':ev.get('revisionId')})
 for j,(n,v) in enumerate(zip(ids,('main','top','reverse')))]
 ops.append({'type':'connect_nodes','fromNodeId':ref,'toNodeId':ids[0]})
 desc='独立办公桌/椅/柜/门 + laptop/smartphone/pen/file_folder。真实对象，但尺度坐标为 Agent 假设。' if stage=='blender' else '仅 smartphone 位置变化；laptop、pen、file_folder 世界矩阵冻结不变。'
 txt=m.write_md(newv,m.cur_md(oldv)+'\n\n## '+('03 · Blender 场景与四类独立道具' if stage=='blender' else '04 · 手机移动与三视复核')+'\n'
 '- '+desc+'\n'
 '- UTC '+ev['startedAtUtc']+' → '+ev['endedAtUtc']+'；耗时 '+str(ev['wallDurationMs'])+'ms；真实 .blend 文件及审计 JSON 在本目录。')
 m.publish(stage,ops,ids,txt)
if __name__=='__main__':
 assert len(sys.argv)==2
 if sys.argv[1]=='init':init()
 elif sys.argv[1]=='da3':da3()
 elif sys.argv[1] in ('blender','revision'):render(sys.argv[1])
 else:raise ValueError(sys.argv[1])
