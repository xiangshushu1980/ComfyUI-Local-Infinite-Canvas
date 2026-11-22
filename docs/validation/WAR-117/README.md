# WAR-117｜Picture + Video 参考控制，Studio11 单图增量验证（2026-11-22）

## 研究目标与边界

- 研究任务：[WAR-117](https://linear.app/xiangshushu/issue/WAR-117)，与 WAR-105 强编辑基线相关，和 WAR-108 旧庭院修复不同，不触碰旧 PLY/Blend。
- 本轮用户“你来决定吧. 继续.”，按上一轮明确的 A/B 两条增量实验推进；每组最多一次真实 POST，不重跑旧基线。Hive0 真实租约、ComfyUI History、原始证据全部保留。
- 用户目标是判定新增 Picture 在**风格细节**或**指定设备外观**上的客观增益，而不是再证明 Prompt 文字能够大幅重绘。
- A/B 不是完全严格单变量：新增图片时补充对应的 `<Subject 2>` 声明和 attribute_transfer/详细描述；保留 WAR-105 已冻的完整其余语义。Prompt diff、工作流变更单独保存，不将差异直接归于图片像素本身。

## 参考图冻结与选择理由

两图均来自公开网页标明 **Free to use under the Unsplash License** 的页面（许可 https://unsplash.com/license）；用于验证视觉参照，不意味着可复制图片中的商标/品牌/原始构图。

| 组别 | 正式 Picture 输入 | 图片原件和出处 | 设计目的 | 输入图片 SHA256 |
| --- | --- | --- | --- | --- |
| A 全局风格 | `inputs/A_wabisabi_kam_idris.jpg`，1800×1320 | Kam Idris，https://unsplash.com/photos/a-room-with-a-table-chairs-shelves-and-a-potted-plant--2yf0F1cXYA，免费 Unsplash，公开 2023-05-10（页面标注） | 浅色木材、天然陶土、亚麻、手工陶瓷吊灯；与历史深色木构成风格差异。**仅转移材质/设计，不转移房间构图或家具数量**。原图属于 3D Render/偏 Japandi，故不宣称传统侘寂考据。 | `ac7e327e162887833cb870f9aaf4824edcf0c48eb937a8c4ecd68249e081a864` |
| B 局部物件 | `inputs/B_coffee_equipment_crop.jpg`，1800×1685 | Caroline Badran，https://unsplash.com/photos/coffee-shop-counter-with-menu-and-espresso-machine-EIjG0XSRPHg，免费 Unsplash，公开 2025-09-04（页面标注）；原图 `inputs/B_coffee_bar_caroline_badran.jpg` 1800×2700 SHA `de80c37462d041364d19353074c5d1b343886ae015271fa9d3d52208e451e46d` | 原图裁切为矩形 (x0..1800,y965..2650)，聚焦黑色磨豆机、不锈钢意式机与器具；不转移橙墙、菜单文字、品牌及拍摄视角。**旧 B 已生成吧台；新 B 只测设备像真度/相似度**。 | `52f206a1b5e575ba7e24aba2afe8d3d20e6e56d93278ce7e827f65da0e60f3e5` |

注意：B 裁图仍包含部分原图商标和小字，Prompt 明确忽略品牌字样。这是可量化的“误复制/背景污染”风险，不进行手工涂抹以免制造其他视觉变量。

## 基线与冻结工作流

- 同源 `Video1`：`/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4`，960×540、24fps、141帧、5.875秒，SHA `b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2`，原素材来源为 Goce Milanoski Studio11 CC BY 4.0。
- 历史 Prompt-only 源：`docs/validation/WAR-105/studio11-strong-edit-20261122/A_wabisabi` 与 `B_coffee_bar`，完整真实 History/视频/五时点截图在其 README，勿覆盖。
- 本地 H3：`minimax_h3_ref2va_pruned_int8_convrot.safetensors` + `minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors`，Qwen3VL 32B AWQ，H3 VAE INT8；固定 seed34001、8step、1024×576、141帧、24fps，`ref_image_size=match`，一图一视频。
- Eric 本机 ComfyUI `MiniMaxH3ReferenceToVideo`：第5节点 `ref_videos.ref_video_0 -> [20,0]` 保持不变；新增 `ref_images.ref_image_0 -> [21,0]`；第21节点 `LoadImage`，已有 video VAE 接线保留。工作流其他模型、步数、时长不变。
- A 冻结目录 `A_picture_wabisabi/`，Prompt SHA `0a0f15e2873a1e83ed2c316f08313089d1523e9ee390cdb8cffc2581fdd650c3`、Workflow SHA `981483c421551244726539fa7afdb4255d597e1826ff836802c66cc942f7458b`。
- B 冻结目录 `B_picture_equipment/`，Prompt SHA `867e39f38801a53f906d35310918bc666d04ad4430abc633eef48006eaa1effb`、Workflow SHA `aa0e2c3953a2d044e1d2ce490c1e7d967606aefcff2b7dc4f04e34e60d76dd25`。
- 各目录 `prompt.txt`、`prompt.diff`、`workflow_execution.json`、`execution_freeze.json`、`image_manifest.json`；制备脚本 `prepare_picture_trials.py`（防止覆盖）、执行脚本 `execute_h3_once.py`（严格一次提交）、`make_qc.py`（5时点4栏原/旧/新/图片）。
- 从基线比较仅变第5节点的 Prompt、参考图输入，第21节点图片加载，第15节点新输出前缀；序列化 key 次序等无关变动不计为功能变更。

## GPU / Hive / ComfyUI 实际记录

- 静态预检：Canvas Web/Agent/Gateway 与 ComfyUI HTTP 200，Hive `eligible`、ComfyUI 队列 idle；未重启任何服务。
- **A · SUCCESS（已核验）**：2026-11-22 17:30:29 +08 唯一 POST `76518e4f-bb4d-4766-8f73-0a9a03c6c594`，History `success/completed`，实际 POST 后计时 **291.4 秒**（进程累计 295.19 秒）。输出 `A_picture_wabisabi/A_picture_wabisabi_H3.mp4`，1024×576、141帧/24fps，SHA256 `52ba6b75e6f036a0404047359f77cd8f6d89e1a3c1066ad4b9edabe6eb6fb500`。Hive lease `3ea79458-3cf3-4199-b5fe-b813929af32c` 已释放，回执 `A_picture_wabisabi/lease_once/hive-dcr-released.json`，无重复 POST。
- **B · SUCCESS（已核验）**：2026-11-22 17:35:37 +08 唯一 POST `176da30c-baa6-4470-8add-1217ae6900fd`，History `success/completed`，实际 POST 后计时 **245.8 秒**（进程累计 247.94 秒）。输出 `B_picture_equipment/B_picture_equipment_H3.mp4`，1024×576、141帧/24fps，SHA256 `dd088d87be579c7c08fef883dc4842dcae8240ba0ba1e25793daa9c10a372031`。Hive lease `6791e728-4de0-4239-843a-e39aef0d6b53` 已 release，回执 `B_picture_equipment/lease_once/hive-dcr-released.json`，无重复 POST。
- 两条新增视频各仅一次正式提交，History success；总实测采样计时 291.4+245.8=**537.2 秒（8.95 分钟）**，不包括准备素材/审片/文档；与旧 A/B 276.1+246.5=522.6 秒接近，但不同批次缓存/负载可能不同，**不能据此认定 Picture 固定增加运行开销**。最终 Hive occupancy `leases={}`/`occupied=[]`，ComfyUI queue running/pending=0。

## A · Picture 风格参考视觉验收（5 时点初评）

- 比对图片：`A_picture_wabisabi/QC_4cols_5times.jpg`（SHA256 `b4745894f98ab27da4f0a2f544d689e772938ff57c80fc4e32e6c153c1f8daa4`），四栏：源 3DGS／旧 A Prompt-only／新 A Picture+Video／参考图；五行：0.2/1.4/2.6/3.8/5.4 秒。该图由真实 MP4 抽帧生成。
- **观察**：旧 A 为深褐色木梁、深色地板与旧日本茶室风；新 A 的家具/木板转浅橡木、墙面更明亮、亚麻浅色沙发更突出，整体朝 Picture 1 的浅木色、低对比、自然材质靠拢；这种视觉倾向在五个采样时点均可见，未见明显尾段风格回弹。
- **保留与副作用**：横移+向前的构图趋势、右侧餐厅与前景客厅分区、门洞和窗户随视差变化大体连续。新 A 仍有障子/结构木梁和大幅水墨画，说明**不等于直接克隆参考图**；新旧 A 的家具形态、画作大小、局部木框与门窗细节也变化，不可声明严格空间锁定。参考图片本身是浅色 Japandi 风格，与“传统侘寂”有差异，后续评价只针对其具体可辨认的材质属性。
- **轻量量化（仅亮度描述）**：同5时点使用 ffmpeg 实帧，240×135 等比例抽样后计算 0.2126R+0.7152G+0.0722B（0–255）：旧 A 亮度分别 104.39/106.51/106.21/112.57/108.06，新 A 115.76/114.11/118.16/134.04/135.70，五时点均升高，平均 **+16.01/255**；原图均值亮度 172.67。完整统计 `A_picture_wabisabi/color_5times.json`。亮度不是风格相似度指标，不能根据这个数字判断几何/细节。
- **暂定结论**：新增 Picture + 必要 Subject 声明对**具体色彩与材质属性**有可见定向增益；因 Prompt 同时增加了角色绑定文字，尚不能把全部差异量化为纯图片独立贡献，也不能据五帧判定逐帧无闪烁。

## B · Picture 设备参考视觉验收（5 时点初评）

- 对比图片：`B_picture_equipment/QC_4cols_5times.jpg`（SHA256 `9986d4ed6d1ea8b0ca5575f8df610e441d791a23f5ff33af235b6273aa3df8e1`），四栏源3DGS／旧 B Prompt-only／新 B Picture+Video／设备参考图；时间点同 A。
- **增益**：新 B 的右侧咖啡吧台设备更复杂，黑色磨豆机/金属色咖啡机更显著，新增后壁设备的立体感与器具密度；来源图中显眼的黑色机身和金属部件对新场景有定向影响。原餐桌/餐椅未在五点样本中回弹；三张高脚椅与白色吧台大体保留；左侧客厅与原本通往餐厅的门洞没有遭大幅篡改，仍可看到原横移+前推趋势。
- **重要副作用**：新 B 原先偏白的后侧墙面明显变得更暖、偏橙棕色，菜单招牌更突出，与输入照片的橙色墙面/文字元素相呼应，属于**物件图片背景视觉泄漏**；Prompt 虽明确“只引用设备、不复制橙墙/菜单/品牌”，实际局部编辑仍非硬遮罩。没有逐像素复现参考咖啡机的型号/结构/尺寸，也未证真实按钮、品牌或双研磨机的功能准确性。
- **限定结论**：Picture 可以让设备表达向图片特征靠近，但物件身份/外形控制**弱于准确的产品参考替换**；图像背景污染在此样本中可见，需在后续研究对照“干净透明物件图/去背景图”或遮罩辅助，不能宣称当前已经具备局部精确替换。与 A 一样，新增了必要 Prompt 绑定文字，结果不能只归功于图片。

## 发布与视觉验收

- 目标是 WAR-105 Studio11 原独立画布 `rfhwTAgLAH4xwzA71ryEU`：http://canvas.localhost/canvas/rfhwTAgLAH4xwzA71ryEU；**不做 HTML**。
- **Canvas 已发布且回读 PASS（2026-11-22 18:14:28 +08）**：用户重新打开 Studio11 项目后，Canvas Agent 目标 `rfhwTAgLAH4xwzA71ryEU` 已正确连接（开始9节点）。`publish_canvas.py` 只在 projectId/clientId 正确时执行，新增 9 个稳定 ID 的标题、A/B Picture、A/B H3、A/B五时点QC和A/B说明节点；最终**18节点**，`canvas_receipt.json` `PASS_READBACK`。原9节点全部保留，没有操作 Unity。
- 对比时点：0.2 / 1.4 / 2.6 / 3.8 / 5.4 秒；每组图同时观察原 Blender、旧 Prompt-only、新 Picture+Video、输入 Picture。
- 质检维度：A 材质/配色/陶瓷/木材是否朝 Picture 靠近，以及门洞和侧移+推进视差的改变；B 磨豆机料斗、主机面板、机体比例与位置是否更像 Picture，左边客厅是否保持、原桌椅是否回弹、是否复制橙色墙/品牌文字；两组均特别审阅尾帧回弹、主体漂移、分区拓扑和闪烁。
- 不将单次成功上升为泛化成功率，也不将同图片新 Prompt 的结果归因于“图片单变量”。

## 阶段结论

1. **本轮生成与研究主体验收完成，A/B 真实 H3 结果均成功**：A 与 B 新增图片各一条、无重试，原视频和参考图均冻结，ComfyUI History 成功，Hive 租约释放，GPU 资源及队列空闲。任务整体仍需目标 Canvas 发表/用户审阅，不标记 Done。
2. **A（风格）有可观察收益**：参考图的浅橡木、浅色自然材质与高亮度进入生成画面，并在五时点维持；平均亮度相对 Prompt-only +16.01/255。未精确拷贝参考图片构图，且仍有原 Prompt 的传统日式障子/木结构。
3. **B（局部物件）部分受控但有明确泄漏**：设备更多/外观更复杂，但未严格复制参考的机器结构；橙色背景与菜单视觉也转移至右侧咖啡吧台。结论：无需额外控制时，单张整幅物件照片**不能可靠限定参考范围**。
4. **视频作为运镜/空间来源继续表现出可用的弱控制**：两个新视频五点样本的横移前推趋势与客厅/餐区拓扑大体保留；尚未验证逐像素锁定与每一帧无时序瑕疵。新增 Picture 对 Video 的运动提示不等于硬轨迹约束。
5. **因果边界**：均为单次、同 seed/同 Video1/同模型/同采样的增量对照，添加 Picture 时必须新增 Subject 绑定说明，因此无法拆开“图像内容本身”和“解释图像的少量 Prompt”影响，不宣称成功率或普遍性。
6. **下一步已获用户“然后进行下一步”指示并推进**：B 的同一设备照片已通过 Eric 本地 RMBG-2.0 去背景，换成中性底后以**同一 Prompt/Video1/模型/seed/采样**做一次图像单变量消融；详情见本文件末尾新章节。若仍失控，再研究遮罩/分区分镜/对象合成，不无限抽卡。
7. **Canvas 全部已发布（2026-11-22 20:19）**：原 Studio11 A/B 9 个节点已在18:14追加并回读18节点，详情 `canvas_receipt.json`；之后 B2 另追加6节点（遮罩、净化 Picture、H3、六栏五时间点QC、标题与结论），最终**24节点**；B2正式回执 `B_clean_object/canvas_receipt.json` 为 `PASS_READBACK`，原有A/B节点均保留。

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

## 2026-11-22 20:19｜WAR-117 阶段收口（用户决定暂停 Ref 视频扩展）

- 用户指示：**“视频ref进度暂时到这儿. 后续如果需要继续测试ref视频更多的参考和变化测试再回来.”** 本任务按已经完成的范围收口；不把后续可能的更广泛 Ref 视频控制探索误当成当前未完成验收。
- 画布：Studio11 项目 `rfhwTAgLAH4xwzA71ryEU`，初始9节点→A/B首轮+9→B2+6，**最终24节点**。`canvas_receipt.json` 与 `B_clean_object/canvas_receipt.json` 均为 `PASS_READBACK`；原源视频与 WAR-105 旧节点保留。B2新增内容有RMBG遮罩、RGB中性背景设备图、B2真H3视频、六栏五时点QC、标题/结论，精准定位在同一画布。
- 结论：A整体材质风格存在可见增益；B整幅设备照片造成橙色墙面泄漏；B2**保持同 Prompt/Video1/seed/模型/采样**而仅替换去背景后的 Picture，暖橙色像素代理指标48.07%→21.74%（相对-54.77%），设备主体保留、菜单仍出现且受Prompt要求影响。以上为**单组一轮真实实验**，不承诺硬约束、精确物体复制或统计泛化。
- 实际记录：RMBG 46.6秒；B2 H3 294.1秒；此前A 291.4秒、B 245.8秒；全部History success并已释放Hive lease，媒体SHA与冻结证据详见本目录，不覆盖原始证据。
- **阶段验收**：完整图片来源/许可、Video和Prompt职责、输入与输出SHA、工作流diff、真实推理、画面对比、量化代理、Canvas正式发布与回读均达成，研究任务可置 Done。未证部分仅限超出本轮范围的精确物件几何、通用成功率与更复杂视频参考玩法。
- **以后接续**：从本文件及 `docs/study/h3-picture-video-editing-reference-control-20261122.md` 找到当前可靠基线；若用户再次要求扩大Ref视频的参考与修改能力，重新定义独立样本、改变因素和GPU授权，再开新阶段/任务。不自动续跑。
