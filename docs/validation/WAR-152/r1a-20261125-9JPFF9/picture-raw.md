## 2026-11-22｜B 去背景 Picture 单变量消融（第二轮，用户继续授权）

### 目的与前轮已有问题

B_picture_equipment 原参考照片包含真实咖啡机、磨豆机、橙色墙面与菜单；首轮 Video+Picture 结果把部分橙墙和菜单视觉带入新吧台。此轮只改变 **Picture1 视觉输入本身**：用同一张设备照片做背景移除、以中性浅灰色替换，其他 H3 生成条件原样冻结。与首轮不同，**Prompt 字节完全相同**，可以更准确归因于图片内容差异。

### 实际源、工具、输入冻结

- 原 Picture 文件：`docs/validation/WAR-117/inputs/B_coffee_equipment_crop.jpg`，1800×1685、SHA256 `52f206a1b5e575ba7e24aba2afe8d3d20e6e56d93278ce7e827f65da0e60f3e5`，版权/作者仍是 Caroline Badran、Unsplash 免费授权，已在前面来源表中记录。
- Eric ComfyUI 原生扩展 `ComfyUI-RMBG` v3.1 插件有缓存 RMBG-2.0 权重，无需下载新模型。2026-11-22 18:16:43 +08 单次提交抠图，promptId `9f3e9412-4a33-4810-b973-ed7776cc50ce`，ComfyUI History SUCCESS，执行约 46.6 秒。Hive 租约和 release 回执位于 `B_clean_object/lease_rmbg/`，已释放；服务未重启。
- 去背景输出：`B_clean_object/B_rmbg2_mask.png`（SHA256 `1d7c1f3d9d3fd8150fa36690efc874f1778a1ee8a8cdddb0f718b8efabe5c07a`）、`B_rmbg2_cutout.png`（RGBA，SHA256 `d253f7d94b05bba43dd5751064f4b0c126e408d50d7c786d55808bb58df3c9eb`）。
- 人工视觉检查：意式咖啡机、磨豆机、透明料斗与主要器具完整，原图的整片橙墙/菜单已被删去；**仍残留前景上的商标、包装及少量橙色电源小物**，不会伪称“没有一丝橙色”。工具生成过程 shell 的初始 tee 日志路径不存在而最终 shell code=1，但 ComfyUI History/输出 SHA/租约释放证据均真实成功；未重复提交。
- 将 cutout 透明背景合成为**统一 RGB(244,243,239)**，得到 `B_clean_object/B_clean_object_neutral.png`，1800×1685、SHA256 `cb7a19a3c00e06fb00064bb1f653c9732e1205ba770d04400c0a82784e8b6475`。明确展平为 RGB，因为 H3 ComfyUI LoadImage 图像条件可能不传 alpha；本实验不假设 alpha 直接给 H3 可以生效。
- `prepare_clean_object.py` 对比前轮 `B_picture_equipment/workflow_execution.json`，确认**仅 node21 LoadImage 文件名、node15 SaveVideo 输出路径**改变；`prompt.txt` 内容及 SHA 完全一致，均为 `867e39f38801a53f906d35310918bc666d04ad4430abc633eef48006eaa1effb`；Video1、H3 模型/LoRA、seed34001、8steps、141f/24fps、1024×576、`ref_image_size=match` 等全部保持。
- 新工作流 SHA256 `ede56c08edf2213dce4e13f69a50d8c19b6c2c89c88e6e113dc1595f84ef9bdc`；所有冻结参数存于 `B_clean_object/execution_freeze.json`。
- **2026-11-22 18:19:30 +08** H3 新图片唯一真实 POST `90575254-4aff-4429-9549-776c00ce2c52`，Hive lease `c79b8ed6-7473-4ac9-8c7e-deef72a25931`。ComfyUI History **success/completed**，执行 294.1 秒，18:24:24 +08 成功输出 `B_clean_object/B_clean_object_H3.mp4`，1024×576 / 141帧 / 24fps，SHA256 `5c544e5f318a5bf6deaca62e950377bbb4bf86eed72fd28b7855409b85e9dc8f`。18:24:25 租约 release 已回读，最终 Hive occupancy leases/occupied 均空、ComfyUI queue 为零，未提交第二次。

### B2 真输出与五时点观察

- **真实媒体验收通过**：H3 完整视频、History 成功、帧数/帧率/SHA、RMBG 与 H3 各自 Hive 真实租约释放、最终 occupancy 空、queue 空均已核验。第二轮额外推理仅一次 RMBG 与一次 H3，没有旧基线重跑。
- **六列同步对比** `B_clean_object/B_clean_qc_6cols_5times.jpg`（SHA256 `e953b099a24b1ac586e73be144ab8c357aeaa5c2523e41c025e5df7a904d90ce`）：原 Blender Video、旧 Prompt-only B、原橙墙 Picture B、RMBG 中性底 Picture B、两张对应的源参考图；0.2 / 1.4 / 2.6 / 3.8 / 5.4 秒。
- **核心观察**：原图 Picture B 在右侧吧台的后墙出现大面积橙棕色，去背景版 B2 仍出现同类咖啡机、黑磨豆机、杯架与三张吧椅，但后墙重回偏白/中性浅色；对比五时点均成立，末段没有明显橙墙回弹。左客厅/门洞及摄像机横移+向前趋势大体保留，不能宣称像素级路径锁定。
- **菜单板仍存在**，且靠近片尾依然相当显著。原 B Prompt 本来明确写有 `subtle hanging menu board`，因此菜单不消失**不能用于证明**背景剔除失效；很可能有 Prompt/咖啡吧台场景先验的共同贡献。设备造型仍非原图特定型号的精确复制，去背景也不提供物体硬几何控制。
- **暖橙色像素占比量化辅助**：复现脚本 `measure_orange_proxy.py`，报告 `B_clean_object/orange_proxy_5times.json`（SHA `91de694eb068430e3b474c835f1021aeb7f850782c7aa9ad7de81d12e15d521b`）。在固定输出画面区域 x=[620,1000), y=[80,290) ，采用 PIL HSV 暖色阈值 H∈[4,31]、S≥42、V≥55，五时间点平均：原图 Picture B **0.480694**、RMBG B2 **0.217404**，相对降低 **54.773%**。这是包含木架和设备的**像素颜色代理指标，并非墙面分割面积或风格质量分数**。可证明定向的暖色大幅减少，不证明无瑕疵或对所有图有效。
- **因果推断范围**：相比 B_picture_equipment 的 Prompt 和其他 H3 参数完全相同，Picture1 原图→去背景+浅灰底是唯一真正改变的生成条件，效果支持“原图背景是橙墙泄漏的主要贡献源”假说。但照片的颜色、物件剪影、边缘和透明填充均随抠图改变，不是单独控制“橙墙像素”的实验；因此仍不能进一步归因到模型内部具体注意力机制。
- **后续建议**：风格/材质图片可作为整体引导；指定物件图应优先背景隔离、少字与少商标，并保留 Video1 的摄影机/空间源。当前已证明清洁物件图减少背景污染，但**不意味着精确产品复制**；如以后需要严格替换某个物件，需另测明确目标边界/分区 Mask/逐帧几何约束，不靠重复换 Prompt 抽卡。

### Canvas 发布与任务停点

- 旧 A/B 在 Studio11 目标画布 `rfhwTAgLAH4xwzA71ryEU` 已真实发布、节点 9→18（`docs/validation/WAR-117/canvas_receipt.json`，PASS_READBACK）。
- **B2 已发布且回读 PASS**：2026-11-22 20:19:02 +08，用户重新打开 Studio11 后，Canvas Agent 正确连接项目 `rfhwTAgLAH4xwzA71ryEU`，增量执行 `publish_clean_canvas.py`。新增6个节点 `war117-B-clean-title`、`war117-B-clean-mask`、`war117-B-clean-picture`、`war117-B-clean-video`、`war117-B-clean-qc`、`war117-B-clean-note`，画布**18→24节点**，所有稳定节点 ID 回读存在，`B_clean_object/canvas_receipt.json` `PASS_READBACK`。未对 Unity 画布执行写入。
- 本阶段**已完成收口，不再启动 GPU**：真实视频、mask、工作流、输入输出SHA、历史记录、抽帧、统计与Canvas收据均保存在Eric，后续如果提出 Ref2VA 视频更多参考方式或变化测试，再从本阶段研究文档和WAR-117索引继续，不提前开启新实验。

