# WAR-169 P5e-CS4c · H3 原生视频及多模态素材接入
日期 2026-12-03。候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 c464eaa03fcc0a2daf9ab5afdfd4e1982c297359；实施 cca730db64368cd1959f0977c275c696ed6567f9。限定 PASS：原 H3 图的绑定、模拟执行、真实 CPU 兼容转码和浏览器播放，不是 H3 推理验收。
## 实现和取舍
- 仅接入已知 video-h3-{t2v,frames,ref2va}-novdn 三个精确 registry ID，保持原 h3-ref2va-drama.json，不默认启用 VDN、角色替换等未验收图。复用动态参数/LoRA、原 bindings 的 17n+5/24fps（5秒=>124帧）；初版宽高256..2048且32对齐、秒数0.25..15；SelfLift transition_step<steps，w_min<=w_max。t2v无输入；frames首、尾独立角色，1/2图自动映射 I2VA/L2VA/FL2VA；ref2va 0..6图、0..1视频、0..2音频且总数>=1。保留现行相同内容拒绝规则。不同模式间不会静默替换。
- 类型/原生集合/MIME/扩展名检查、原件冻结 SHA、原实例检查复用同一执行器。已核对实际 ComfyUI server.py 的 /upload/image 是通用文件保存；真实旧 Gateway 也以同协议上传音视频。H3 ref2va 视频通过 CPU ffprobe 验证可解析且2..15秒，VHS_LoadVideo force_rate=24，按源时长统一帧率，不自动截断；绑定视频 IMAGE 与 AUDIO 输出、独立 LoadAudio。实际视频解码/采样和所有上限组合尚未在真实 ComfyUI 验证，输入音频目前仅 MIME/非空与绑定检查。
- 按 VHS_VideoCombine 的实际返回契约 node80/gifs 单成品（源码返回 UI gifs，带音频成品），保留输出 HEVC 10bit 原图格式与原始回执。验过原字节/原任务回执后另存确定性 raw key，CPU ffprobe + libx264 yuv420p/AAC（CRF18 fast 2 threads，faststart）生成浏览器交付件；尺寸、音轨存在、时长差<=0.15s检查；失败暂停原任务而非重新生成。原始素材与交付件不混淆。对其他 fixture videos 原行为不变。原始素材长期资产引用/清理、转码跨版本重放及大文件性能未专项验证。
- NativePanel 选择类型与角色，原生成节点支持视频 controls，导出原生素材节点前读取真实视频宽高；保持官方线上模型链路不变。仅 H3 登记视频支持，任意自由工作流的视频/音频/多输出仍未通用化；目前原生插入不额外修改官方 durationMs schema。
## 验收证据
- 实际 Eric DCR 在线，HEAD/CS4b 报告匹配。实际 ComfyUI /object_info 只读 GET（相关23类均存在）；未发送真实 prompt、租约或模型调用。现场 H3 所需 CLIP、UNET、upscaler 三个旧文件名不匹配，所有3个真实 catalog descriptor 正确显示 missing。候选 CLIP qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors；候选 UNET minimax_h3_ref2va_pruned_int8_convrot.safetensors（另有 fl2va/hybrid）；候选 latent minimax_h3_latent_upscaler_3d_conv_v1_bf16.safetensors。未认定为等价替换、未改真实模型/工作流；应查历史 H3 运行记录、旧 Gateway 资源别名/模型覆盖、Hive 当前实例后确定组合。
- 使用 CPU ffmpeg 制造64x64、24fps、2秒 HEVC yuv420p10le+AAC 合成视频与2秒PCM WAV，不是模型输出。服务端 opt-in 5/5 PASS（最终6.989s）：t2v、first、last、both、ref2va；原图尺寸参数768x512、5秒=>124帧、seed42、正确 task_type、图/视频/音频 loader 和文件字节；每次1 prompt/1 mock acquire/1 release/1 download，上传数0/1/1/2/3。超长输出请求、错误角色、空参考、损坏视频拒绝且零上传/提交。最终产物H264 yuv420p+AAC、64x64、2.02秒，22190 bytes；原成品证据不覆盖。所有真实网络执行目标均为随机 loopback mock。
- 实际 Chromium 3/3 PASS（18.297s）：ref2va 8.877s、frames 4.592s、t2v 4.474s，复用CS4b隔离官方UI，插件重新构建；角色选择、真实原生视频素材上传/回填、转码后 metadata 64x64及 duration>1.9、播放 currentTime>0.2、原生视频节点插入复用素材key、持久保存后刷新恢复；每个1 prompt/1 acquire/1 release，无GPU。并非模型输出768x512或5秒的真实验证；测试成品固定2秒。只核验音轨存在及播放前进，未试听。
- 默认server/plugin回归12 PASS/15 opt-in skip（10.285s）；本轮8项 opt-in均PASS。插件tsc/build PASS；server tsc原TS2769无新增；git diff --check PASS。前阶段图片与Krea浏览器专项未重跑；未改官方UI。只有既有 untracked plugin node_modules。未启动或重启正式服务、未退役 Gateway。
## 下一步
CS4c 限定完成。进入 CS5a：真实实例/回执 verifier 与 H3 资源映射只读核查，复核 Astra 审阅约束、原 Gateway / Hive 协同与已有 H3 实验，不发送真实 prompt、不获取租约、不切换正式环境；整理 Qwen/H3/Krea 真实验收计划，明确实际模型组合及资源需求后由用户授权。CS5 后续才做真实生成、人工体验与独立 Gateway 退役。当前实际 H3 资源缺失是明确门禁，不应跳过。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS4c-h3-20261203
- h3-object-info.json SHA256 a4c2b47061bffb9a6a88c5640466ee1ae95d0a2108d7278c29aa1a0b03d99268
- actual-resource-report.json SHA256 3a37e4c61f2609c447c92a6c9e93acc2092c449173b21fbb7db2f007e8667d40
- synthetic-hevc.mp4 SHA256 6951a66eca6596a47ea7bcf2f4edfbf3d9c91996881252b5d86c720a4145b629
- synthetic-audio.wav SHA256 f39d315672cfdad5c5df140bb34e92b1b0b7b7c06ceb82b769f9d45f2d8d74ff
- h3-http-r1.log SHA256 41cda76c0957c8ca69d7a06b32aaa8c76f05446207d37445e605656001e5c79b
- h3-http-final.log SHA256 fea15521839f2b4f65907c4f5c4ed6daabe26f74a309b194973a4ad121422e78
- h3-browser-r1.log SHA256 149a222fd43b865202775c02cf79370b72017b254b23cdca79be9aa94c9fcf3d
- delivery-ffprobe.log SHA256 a1df3ffc2289e51f36d6d3dcb414aa8093399505af6f0f43e6e739bdd3316b6c
- browser-H3-ref2va-result.png SHA256 ac566c79bd2f40feaeef32726a3ce41307fafb243f2a84ffd284722f1122fa66
- browser-H3-frames-result.png SHA256 4e935a90f59fa81a3724c8e28826ce408dc110deae2546f65619b9f9fdd33070
- browser-H3-t2v-result.png SHA256 d746750abb80b7a3f504810a60c3ae01cc4d2520d984e762ac466fa64c4e6d7c
- server-final.log SHA256 6e7254e34a0002eb4e067b49ab462a4f849e9b6797085acde3c00ac6853fba38
- server-tsc.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- final-http/delivery-t2v.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
- final-http/delivery-first.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
- final-http/delivery-last.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
- final-http/delivery-both.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
- final-http/delivery-ref2va.mp4 SHA256 8d04e62094f60a192ca84a1237ab1f2b182c24ebce853657be6aefe1c683ecb6
