# WAR-169 · NG5-R4 人工反馈与只读定位

2026-12-04 00:41–00:44 +08 / Eric，候选 HEAD d813d2995932225ff35720a559605d7eabb348cb。用户总体体验不错，报告末尾视频转码未完成、Qwen 图片节点仍不接受输入参数、ComfyUI 节点UI不佳；人工操作暂非重点，后续借鉴原生分辨率/ratio、旧 Gateway 及 ComfyUI 像素大小/长宽比组合。UI 美化后置。

## 现场证据
隔离 preview PID104816 active、queue0/0。画布 WAR169-NG4-native-real 现7节点3连线。用户新增 Qwen T2I 图 image-1796315523947-59osd 已 success（task d8c35963-206f-47c3-8e88-f245b712bce2）。新增 H3 video-1796315683353-sx72y error，原 task a847cbf3-8fd0-4144-a221-68bbd8ae9d0e paused，消息视频兼容转码未完成，可恢复原任务；不会重新生成。run cf51e6f3-fad0-46b1-a125-b9bba7b66e41 released，attempt terminal，prompt 966468a2-4685-4536-aee4-6002923c1488 等于 expected；原始素材 comfy-raw-c212e63555f545158e0583aca5dc22ed5b49b92b79076230.mp4，1896886 bytes，sha256 7998841a89b4d8b966b93b30b90de51508a140b60cc870b642d516ef07bf51f7 与 journal 输出一致。ffprobe shell 实测 H264/yuv420p/AAC、1024x576、5.167s，符合 browserVideo 直接交付条件，无需重编码。
根因：读取 /proc/104816/environ 的 PATH（不输出其它环境变量），shutil.which ffmpeg/ffprobe 在服务 PATH 均 None，而 shell 安装于 /home/sean/.local/bin/；FFMPEG_BIN/FFPROBE_BIN 未配置。新 preview 的 systemd 环境未带工具路径。旧视频已经存储兼容成品，可正常播放。建议修复启动机制明确二进制路径及只读预检、错误诊断；通过原 task 恢复（先核对回执/实例/租约），禁止重新 submit/GPU。此轮只读，未重启、未恢复或修改工作区。

## Qwen 与 UI
实际 catalog 8项，原生发布仅 image-qwen21:t2i（inputs=[]，scalar prompt/negative/seed/cfg/steps/resolution/width/height）及 h3-fast-v1。image-qwen21:edit 已登记但未原生发布，source 1图必填、reference 0–3图；inpaint/outpaint亦未发布。用户“输入参数”若指连线图片/参考素材，当前缺口即 Edit 原生输入角色绑定；若指 scalar 参数不能编辑或不生效，仍需复现具体字段/提交 graph，不能视为已确认。建议首版 Qwen T2I+Edit，复用原生图片节点与注册表，明确 source/reference，验证 Agent 与 UI 共用请求路径，不扩大 inpaint/outpaint；参数 UI 后置美化，考虑 registry presentation 语义，将尺寸/比例映射为底层实际 width/height 等，避免重复配置，保留高级原始字段及实际模型约束。

建议下一阶段 NG5-R5：a 修复视频工具路径并只恢复原任务，b Qwen Edit 输入绑定及 scalar 参数 mock，c 最小回归后用户验收；UI 完整重排后置。具体实施待用户确认。本轮不部署、不重复生成。
