import json,pathlib as P,random,hashlib
d=P.Path('/tmp/war152-r2b-d1cBBo')
prev=P.Path('/tmp/war152-r1b-BABeYx')
m=json.loads((prev/'manifest.json').read_text())
cases=[
['如何防止两个编辑窗口的旧内容覆盖新内容','多窗口 覆盖','docs/validation/WAR-98/stage-b-minimal-revision-guard-20261120.md'],
['输入视频的白色瑕疵如何修复','光斑 修复','docs/validation/WAR-108/run_V4_close_splat_20261122/README.md'],
['移除图片背景后是否更容易控制设备外观','去背景 Picture','docs/validation/WAR-117/README.md'],
['如何让高斯场景中的人和摄影机避开障碍物','碰撞 摄影机','docs/validation/WAR-121/P3-studio11-navigation-follow-20261123.md'],
['如何让导演根据空间中的物体选择镜头和路径','SceneMap 摄影机','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md'],
['项目资料太多而且分散在不同分支，怎么整理查找','文档系统现状','docs/planning/document-system-governance-discussion-20261125.md'],
['视频生成前怎样避免角色照片中的道具引起不需要的动作','实体 预检','docs/planning/h3-ref2va-reference-preflight-v0.1.md'],
['怎样把空间研究已有能力交接给后续工具开发任务','Agent 工具整合','docs/validation/WAR-126/WAR-151-integration-transfer-20261124.md'],
['如何确认两个独立网页项目查询不同的场景没有串线','双项目 查询','docs/validation/WAR-126/R2k-4b-Lite-dual-web-acceptance-20261124.md'],
['光斑','光斑','docs/validation/WAR-108/run_V4_close_splat_20261122/README.md'],
['WAR-151','WAR-151','docs/validation/WAR-126/WAR-151-integration-transfer-20261124.md']
]
targets={k for k,v in m.items() if any(s['path'] in {c[2] for c in cases} for s in v['sources'])}
assert all(any(s['path']==c[2] for k in targets for s in m[k]['sources']) for c in cases)
rng=random.Random(152)
related=[k for k in sorted(m) if k not in targets and any('/'+i+'/' in m[k]['sources'][0]['path'] for i in ['WAR-98','WAR-108','WAR-117','WAR-121','WAR-126','WAR-151'])]
other=[k for k in sorted(m) if k not in targets and k not in related]
rng.shuffle(related);rng.shuffle(other)
keys=sorted(targets);n=sum((prev/'corpus'/k).stat().st_size for k in keys)
for pool,limit in [(related,20),(other,20)]:
 c=0
 for k in pool:
  size=(prev/'corpus'/k).stat().st_size
  if c>=limit:break
  if size>30000 or n+size>500000:continue
  keys.append(k);n+=size;c+=1
for k in keys:
 b=(prev/'corpus'/k).read_bytes();assert hashlib.sha256(b).hexdigest()==m[k]['sha256']
 p=d/'corpus'/k;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
(d/'fixture.json').write_text(json.dumps({'cases':cases,'selected':{k:m[k] for k in keys},'bytes':n,'seed':152},ensure_ascii=False,indent=2))
print('documents',len(keys),'bytes',n,'targets',len(targets))

