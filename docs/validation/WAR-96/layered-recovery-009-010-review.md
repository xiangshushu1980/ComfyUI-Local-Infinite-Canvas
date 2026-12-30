# WAR-96 · 009 / 010 两场景复盘（2026-11-19）

实验目标为可用的场景布局与剧情道具状态，不追求图像逐像素复刻。来源见两实验目录内真实 Qwen/DA3/Blender/Canvas 证据。

## 009 会议室
复用 008-LC2 D/96111922。原图 SHA: 65dfc9fa28161cbe38a117ec89675cf357972a5078c0e9e1d49b772f9f0e276e。
DA3 真运行 28204ms，GLB SHA dc58a7f496f082200698ac8a71cb0dd80fe7b52a983c493d37609e4d7a0e574e。
首版四椅四方位排列偏离可见的两排布局（FAIL），修正后红杯可独立移动、笔矩阵不动；Blender 两版 .blend/三视图与审计回执均保留。简化通道 proxy LIMITED PASS，不等于全网格/真实尺度。
## 010 办公桌
全新 Qwen seed 96111931 (17335ms)，原图 SHA e04ed50aced7f0c377d627a42897afe1b08c40cfe2c9f3ace1b45447555116d5；DA3 (5788ms) GLB SHA e68af967cc9369d573a6b5fa2fa3f14a9643af0079602a6c60c2d9e72f42bbf9。
图片有办公桌、柜、椅、笔记本电脑、手机、笔、蓝色文件夹，但右侧门是关闭的，Prompt 要求开门（FAIL）。手机移动，其他三件 world matrix 不变；真实 Blender 两个状态，四机位（含桌面特写）。简化通道只验收到关闭门前。
## 归纳
已验证独立可编辑小件、局部状态改变及静止不变量检查、真实同一 Blender 场景多机位和正式 Canvas API 增量发布。未验证米制精确恢复、DA3→白模校准、图片隐藏面、Full mesh Blocking/导演视觉批准。009/010 一度出现 010 节点串到 009 registry 的适配器错误，已据 ID 修正并留回执；此为 S7 经验 L004。Hive 租约最终无占用，Comfy 队列为空，无 H3/生产代码更改。原始媒体与 .blend 仍仅在 Eric，本复盘不是远端备份。
