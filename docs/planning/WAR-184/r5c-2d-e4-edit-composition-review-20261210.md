# WAR-184 · R5c-2d E4 · 剪辑、声音合成与成片核查
2026-12-10，Chat直接定点只读核查，Conditional Pass（核查完成，缺口确认候选，非剪辑功能验收）。用户确认继续。无Worker/Astra/Strata调用，无新媒体、业务代码或部署修改。
## 1 版本和范围
执行preflight：systemd active，MainPID440，R=/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1；V1开发HEAD 0ce98ac。逐字节相同：packages/workbench/src/components/media-player.tsx、lib/canvas/canvas-export.ts、packages/server/src/models/video-delivery.ts、packages/ai-director/src/director-domain/take-manager.ts、plugins/director-desk/src/studio/editor/store/motionPlayback.ts。定点搜索当前R packages/plugins/apps/scripts剪辑/时间线/混音/FFmpeg，排除依赖、构建及测试，不把历史Gateway或其他项目能力当当前已接入。未找到当前电影剪辑时间线/裁剪/多音轨/合成完整实现，非穷尽全盘。
## 2 现有能力
- media-player.tsx:16–23,25–107 真实单段video/audio播放、存储Blob读取、播放位置及来源一致性检查；非多段顺序播放/剪辑。未本轮操作UI。
- packages/workbench/src/lib/canvas/canvas-video-frame.ts:6–65 读取源、seek首/尾/当前帧、PNG；video-frame-command.ts:26–76 受控Host命令，创建独立图片节点及连线；可复用E3感知准备，专业Agent自动批量取帧/消费未接通，取帧不等于视频裁剪。
- canvas-export.ts:13–49 项目/素材ZIP及下载，非影片渲染。canvas-node-split-dialog.tsx:21–39 图片网格分割非视频分割。director-desk motionPlayback.ts:4–25 空间绘制预演时钟非电影时间线。
- packages/server/src/models/video-delivery.ts:9–57 FFprobe、转码H264/yuv420p、保留可选音轨及技术检查；tela-tasks.ts:117帧数/轨道探查，Tela固定窗口生成拼接不是电影剪辑。
- packages/ai-director/src/director-domain/take-manager.ts:23–52 真实CPU探查/解码、格式/时长/帧/音轨；:96–118技术审核与人工导演审核、Take选择门槛。已有能力可作为技术检查候选，不自动继承旧强制双审核/任务门禁，不代表专业Agent已看片。
- /home/sean/.local/bin/ffmpeg 与 ffprobe 均8.0，-filters实际列出 trim/atrim/concat/amix/volume/adelay/afade/scale/pad/fps/aresample/loudnorm/setpts/asetpts/xfade，编码器libx264/aac可见。二进制能力存在，尚未与项目剪辑流程集成或实际合成。
## 3 持久媒体只读检查
当前workspace/assets/media中4个mp3/mp4文件FFprobe成功（仅元数据、非解码或视听）：MP3 1.346757s/1.920000s，44100Hz mono；MP4 10.228s 450x338 24fps H264 + AAC 32000Hz stereo；MP4 10.125s 1024x576 24fps H264 + AAC 32000Hz stereo。素材规格不同，需要程序统一输出画幅/帧率/采样率，禁止无理由拉伸或默认裁掉叙事重要内容。画幅适配由明确设计决定。未读私人正文，未写业务数据，未新建媒体。
## 4 最小工程候选（非冻结）
沿用2c用户决定，30–120秒短片，不开发完整NLE：一个可迭代的剪辑方案表达实际源版本、入点/出点、时间线位置/长度、镜头顺序、采用声音及必要独立音轨的位置、音量/淡变；允许一个源多区间、跨切点音频、可辨识占位。数据表达形式及是否独立时间线UI由E6决定，不在此冻结Schema。可先由Agent生成/修改剪辑方案，程序验证源存在、时长、重叠/间隙、画幅、轨道/同步位置和确定性参数，FFmpeg非破坏性渲染可播放粗剪或成片，复用原生资产、版本和播放器；必要交互再增加，不默认复杂多轨可视化编辑器。源音轨可保留、静音、拆出整体音轨并移位或与独立音频混合；混合音轨不能无损还原对白/音乐/环境音stems，必要重新生成或采用外部音频；不把技术对齐当感知同步。用户与Agent基于真实输出迭代，Agent按E3已验证感知能力评价，单段→相邻镜头→全片粗剪→完成版；不建立独立自动审片系统。修订保留旧素材/方案、局部替换并重新合成，依赖语义扫查，不默认全量自动重生成。
## 5 证据限制与后续
已核部署源码/接口、实际FFmpeg二进制能力、4个媒体元数据；当前无完整NLE或影片合成路径证据。未实际裁剪/混音/合成/播放、未进行专业质量评估，不能称剪辑能力已验。建议E5区分保留原语与旧任务/权限/分析复杂性，E6综合设计前新开对话。E4 Conditional Pass，E5待用户确认。
