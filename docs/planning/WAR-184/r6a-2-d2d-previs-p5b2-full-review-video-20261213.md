# WAR-189 Previs · P5b-2 · 完整52秒审阅版
2026-12-13。依据用户决定与 r6a-2-d2d-previs-p5b2-review-first-20261213.md：当前仅服务拍摄本审阅，不追求手/脚接触误差归零、不增加人体细节、不运行H3。后31秒草稿及首次修订见back/build、fix及full-audit；本轮只做前段回归、SH06-08关键构图修正和完整输出。
## 产物与证据
Eric /home/sean/projects/3d/.production-runs/war189-previs-e02-20261213/back/。E02-review.blend SHA256 28e7f989a5de3de3aeb5f85a3b3b036c7b5ad70a714ba5b3b8c7ee78ba7e0b77；E02-full.mp4 SHA256 391695fa3379b6312133e9d33279bc733546aec82a2adf5caf554d079ceeaf68；review-audit.json SHA256 104314ff6071bf9bc9a5559a19c79919f55067ffcfe80c4cd92ae4824bf26658；render-report.json SHA256 13270ebaeef34cf7f2fa7e2b84df5f3256f6f4a10f8726671a27df7b42d24cb1。真实MCP另存，重开后Workbench 26×48帧、Windows本地临时PNG、FFmpeg H264编码，ffprobe 640x360/24fps/1248帧/52.000000s，完整解码PASS；无实际音轨，不加额外切黑帧以保持52s。实际MP4以1fps抽取52帧联系表review-sequence.png SHA256 43140ccd2520831e44c1240a9723d5898154205748c9bf11bb2fa595d411824e，Chat已看到抽帧（不是连续视频审阅）。
全片79对象、8固定镜头，逐帧切点1/121/193/265/361/505/817/1033，与原稿一致。前段504帧比对旧77对象的求值世界矩阵、可见性与焦距：恢复W/G头及W腿姿态后，差异>1e-5仅SH06-08（前段未使用的后段相机）及Stool_root/seat/4legs（初始凳位x1.4→.85、y.52→1.0为真实门扇行程调整）；新增毛巾/搁板为统一空间所需。非全部属性或材质审计，不宣称前段像素一致。旧前段blend、MP4、状态文件及back/E02-full.blend四份原SHA再次核验不变。
## 审阅观察与范围
SH06-08重新调整三台固定摄影机以提高可读性，未改镜头类型、时长或动作顺序。实际帧可读停窗/递巾/擦袋/开门/挪凳/跨门/坐下/举巾。SH06窗框仍局部遮挡女人，SH07女人走过镜头前短时遮住女孩、腿脚边缘裁切，SH08袋与膝头可读但刚性毛巾近面部的擦拭只是粗代理；这些是后续审阅需区分的执行偏差/假设，不直接判定导演设计缺陷。未模拟雨声/微表情/呼吸/布料、未完整证明步态或连续碰撞、精细握持；不得据此否定真实表演节奏。用户已确认精度优先级，停止额外美化。P5b-2技术交付完成，不是艺术验收。
## 成本及资源
后段build runner29.215s/32次MCP（核心建场动画保存2.566s），fix28.073s/32（核心2.646s），review21.692s/22（核心2.759s），全片render76.629s/30（内部39.2634s、约31.8fps）；脚本累计155.609s/116调用，非Chat端到端时间/Token，含讨论停顿的文件时间跨度不可当纯工作时长。实际E02前段历史163s执行、约13分23秒从首次资源释放到输出，整片模型成本待后续对照。当前无Codex/PI/Astra/Qwen/H3调用。
正式Blender准入仍blocked，沿本次E02用户已批准的临时直接验证，每次新MCP调用前查Hive与ComfyUI队列；前置554MiB/0%无租约。全1248帧完成并RESTORED，CPU编码及解码PASS；render runner正常退出0；其finally收尾idle检查因D2d主线任务WAR-189-D2d-5b4-minimal-refs于12:00:01Z取得ComfyUI有效GPU租约而报other GPU lease detected，不能声称最终GPU空闲或独立PID确认。只读资源复查见该租约、11978MiB/38%、running1；未干涉其服务/任务，未再调用Blender/GPU，不做资源绕过或共享配置改动；非原子仲裁仍存在竞争窗口。前面review会话退出时554MiB/0%。不使用B00、不阻塞D2d。
下一P5b-3：用户原速观看E02-full.mp4，Chat已完成抽帧观察，区分D导演问题/E执行偏差/A假设/U未模拟，对照原文本评审的三秒钟表、十三秒长镜、末九秒动作节奏；仅必要才局部迭代。随后稳定标准再进行模型对照，H3参考精度另列后续。

