# 010 · WAR-96｜办公桌大结构 + 小道具分层恢复

- 新图：Qwen 2.1 Turbo INT8，单一 Prompt，1024×576，8steps，seed 96111931。原始输入见 request-frozen.json。
- 分层方案：Qwen 语义对象 + DA3 大结构参考；Blender 独立 laptop/smartphone/pen/file_folder。
- 剧情测试：移动 smartphone，其余不变。所有尺寸和布局须注明是否属于 Agent 推断，非图片/DA3 的直接恢复。
- 状态：启动中、未批准。

## 本轮真实执行结果（2026-11-19）
- Qwen 2.1 Turbo 单次 1024×576 / 8steps SUCCESS，源图 SHA e04ed50aced7f0c377d627a42897afe1b08c40cfe2c9f3ace1b45447555116d5。
- DA3 Base mono 504px 真实深度、置信和GLB成功；GLB SHA e68af967cc9369d573a6b5fa2fa3f14a9643af0079602a6c60c2d9e72f42bbf9。Hive 租约释放，未运行 H3。
- Blender 可编辑办公桌、办公椅、柜子、关闭的门；桌上 laptop、smartphone、pen、file_folder 均是独立可编辑对象。手机移动前后两份 .blend SHA 398b632f3183381e2dfe6b7cafb02873f503cb883ac7725399135a2495b431da / 5a6150d43c3fb6b3fbfc6f1a57848816d0c800ff7d90dbf99b83ab34b95b430b；每版四视图，独立特写显示手机状态。
- Qwen 图像观察与程序化布局坐标未被混同；DA3 GLB 以独立未对齐参考集合导入，未恢复真实米制位置。
- FAIL: Prompt 中右侧门要求开启，但实际图门关闭。未重新抽图，Blocking 仅验证到关闭的门前。
- LIMITED PASS: 路径半径代理无简化矩形碰撞；手机世界矩阵改变、电脑/笔/文件夹保持不变。未验证 mesh 碰撞、真正镜头连续性和用户视觉审阅。
- 所有阶段 UTC/耗时见 stage-events.jsonl；图片/GLB/.blend/ComfyUI history/Canvas 逐阶段发布回读见本目录原始文件（媒体仅在 Eric）。
