# WAR-96｜X2 布局受控的 Qwen 场景生图（2026-11-19）

**设备**：Eric｜**状态**：一张真实 Qwen 图片已生成并发布 Canvas；**单图可见硬约束有限 PASS**，美学与 3D 隐藏面未验收。**未标记 WAR-96 Done。**

## 1. 目标与固定约束

《错过的钥匙》单间小办公室：北墙长桌、东墙唯一门、桌面纸叠/蓝色文件夹/唯一钥匙 K、可用通道，无角色。测试结构化布局 → 主透视/俯视参考图 → Qwen 真实化 → 视觉复核 → 未来 DA3/Blender。**不得把模型文本或结构化布置当成生成图的已观察事实；也不得把单图当成共享三维场景。**

A1 自由生图参考：`../image-guided-a1/execution_01/output-00.png` SHA-256 `ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca`；此前盲视觉提取判断门与长桌同一后墙，银色钥匙不可可靠识别。A1 自由生图成功并留档，本轮没有重新运行 A1/B/X1。

## 2. 布局与控制图（CPU，不是 Blender/DA3）

直接复用 X1 剧本融合版 `../consistency-x1/run3_cpu_fused_r2/reference-layout.json`；源 SHA-256 `688183bb42361f3ed26a031f41c0b8a7a9c32e9eaf9651f01ba4070f4921b7aa`。其尺寸是 Agent 的假设：房间 5×4×2.8m，X 东/Y 北/Z 上；不是从照片量得的米制真值。

执行 `scripts/build_control_refs.py` 得四张图，记录 `control-reference-manifest.json`。前两张为 Qwen 真正使用的**图像参考**，后两张为附文字注释的人类审阅辅助：

| 输入 | 文件 | SHA-256 |
|---|---|---|
| 主透视（参考 1） | `references/perspective-control.png` | `842a925d2b5d2797db6afdab5431db0c0954b8c9fb2945dbde94f9652ac919ea` |
| 北上俯视（参考 2） | `references/topdown-control.png` | `c7581d0423c3794abe947835528f4a0cf998446480c810e8aa3bda9cd5dc47d8` |
| 主透视标注 | `references/perspective-annotated-review.png` | `b6f778f261b26be5ed1e6ac312a7c3c19d62a2cd655d3d5c7f80b5f7e4ec8587` |
| 俯视标注 | `references/topdown-annotated-review.png` | `20b9b8619a7b94cabe9f7bcad209de4d9e0ab06ebf47eb09cec129ae569282fa` |

俯视图从相同结构化对象盒体绘制，清晰显示北桌、东门、桌面物件及西侧家具；透视图沿用 X1 同一假设盒体的 CPU 渲染，并调整画幅。二者共享布局来源，但并不是经 Blender 相机严密标定的三维成像链；不要把原白模家具外观当成 Qwen 输出目标。

## 3. Qwen 真实参考能力、工作流与参数

使用 Eric 已有 ComfyUI 0.44 `qwen-image-v1/general`，`TextEncodeQwenImage21` 确实接收多参考图：`ref_0 LoadImage → images.image_1`、`ref_1 LoadImage → images.image_2`。该节点以图像条件编码/latent 方式使用参考，不是 strict geometry ControlNet。**接口确实接入参考图 ≠ 模型严格遵守参考图。**

- 冻结请求：`request-x2.json` SHA-256 `ddf3c8390a4d475e0001d3d127c1aa2669d8a88e46e66033fb52eaf13b2bb2c4`；明确仅参考布局、禁止复制灰盒材质/外观，并要求北桌、东门、白纸/蓝夹/银色 K。
- 预检：`check_01/{definition,request,workflow,receipt}.json`，`receipt.status=checked`；预检 workflow SHA-256 `70f8d9bd1d43c22a26fb9e9503478118624a9c6fdb415f74f19adf2471b6af79`。
- 执行模型：`qwen_image_2.1_turbo_int8_convrot.safetensors`，CLIP `qwen3vl_8b_int8_convrot.safetensors`，VAE `qwen_image_2.1_vae_bf16.safetensors`。**权重完整 SHA-256** 保存于 `model-weights.sha256`，分别为 `8144a018…`、`8bfd0f6e…`、`bb21f747…`。
- 执行设置：**1024×576，8 steps，CFG 1，Euler/simple，seed 96111802，单图；无 H3**。执行工作流 `native_run_01/workflow.json` SHA-256 `03cdf79846a4e7345965e6ea9114bf7eb27c5f9e438727c775bdc476d928c5fa`。

## 4. GPU 租约与真实执行证据

开始时 Hive 租约数 0、ComfyUI 队列 0，但 ComfyUI 报告空闲约 7.9 GiB（低于此前单张 Qwen 采用的 15 GiB 保守阈值）。核实 GPU 使用者为现有 ComfyUI 主进程的空闲权重/模型缓存，而非另一个正在运行的生成队列；在持有本任务 Hive gpu:0 租约、队列仍为空时调用官方 `POST /free`（`unload_models=true,free_memory=true`），空闲由 7.893→17.269 GiB，之后 native runner 预检 22.332 GiB。**没有 kill、重启 ComfyUI 或清理其他进程。**

执行分为**一次运行器兼容失败 + 一次真正成功提交**，不得混同成两次生图：

1. `scripts/execute_x2_once.py` 尝试现有 `pi-skill-run comfyui workflow.py run --execute`；因为当前是真实 ChatGPT→DCR、没有真实 Codex host ID，该 runner 在 `resource_identity.resolve_identity` 处失败，`execution_01/receipt.json` 状态 failed，未调用 `/prompt`，原始 stderr 保存在 `executor-output.log`。本次 Hive 租约随后明确释放，参见根目录 `lease-final.json`；**没有伪造 Codex ID**。
2. `scripts/execute_native_x2_once.py` 在新的真实 Hive gpu:0 租约下，上传两张原 PNG 到 ComfyUI `/upload/image` 并通过 `/view` 的字节哈希回读确认，组装与 `check_01` 相同的节点图，**仅 1 次原生 `POST /prompt`**，收到 ComfyUI prompt ID `deb0f97b-adc0-44e4-bf35-53e2fd684c79`，终态 history completed，下载 1 张 PNG，保存请求、上传、工作流、提交、history、result、lease。成功后的 Hive lease `02006d9e-ab93-4598-997b-91c98fdc4604` 已释放，occupancy 空。

**单张真实输出**：`native_run_01/output-00.png`，1024×576，777109 bytes，SHA-256 `f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5`。记录 `native_run_01/result.json` SHA-256 `d7a4c9321a683adbd3cb8a5dcff6d580045c1e97b5f7f8a9041ec7e1ead2c2c8`。日志和历史保留，不再提交第二张。

## 5. 真实图像观察与 A1 比较（非盲测）

审阅依据：原生 PNG，人工看图；`visual-review.json` SHA-256 `2d6ebd8cec9d8d87ffeeb57239eccb4cbd9227d2d983a402fdb7975d67a16325`；A1/X2 并排图 `comparison-a1-x2.png` SHA-256 `c84071c28c4283fd2dfcaa88ffc5d9023f18566a94b43350dc87b1d7dcc2619a`。

| 判据 | A1 自由生图 | X2 双参考受控图 | 本轮判定 |
|---|---|---|---|
| 北桌/东门的相对墙面 | 门与桌看起来都在后墙 | 长桌在后墙；**唯一门位于清楚分离的右侧正交墙面** | 单图可见关系 **PASS**；方向源自布局参照 |
| 白纸、蓝文件夹 | 可辨 | 可辨：白纸一叠或白色纸垫、蓝色扁平文件夹 | **部分 PASS**：单页层数、具体身份非照片硬真值 |
| 唯一钥匙 K | 仅黑点/细小物，不可靠 | 一个有圈/齿的银色钥匙形状，位于蓝夹右侧 | **PASS**，钥匙可能略夸张放大 |
| 椅、柜、搁板、动线 | 桌椅柜尺寸较自然，门到桌关联不可靠 | 桌前空椅、西侧柜/搁板、右门到桌前有可见空地 | **有限 PASS**，无 full-mesh 通路/接触检查 |
| 人物排除 | 无 | 无 | PASS |
| 真实比例与美学 | 照片质感更好 | 形体与比例合理，但整体稀疏、CG/盒体感更明显 | **不优于 A1**，可能有灰盒风格泄漏 |
| 隐藏面/多机位/真实米制/DA3/Blender | 未证 | 未证 | **UNKNOWN，不得视为通过** |

**整体判定**：`X2_CONTROLLED_SINGLE_IMAGE_VISIBLE_CONSTRAINTS_PASS_WITH_AESTHETIC_CAVEAT; NOT_APPROVED_AS_3D_TRUTH`。两轮 seed 一致，但 prompt 同时改变；这是实用对照，不是固定提示词的严格消融，更不是证明多张参考图能够普遍控制拓扑。X2 图尚需用户直接在画布上审阅其美学和作为布局先验是否足够好。

## 6. Canvas Lab 原画布，追加而非覆盖

画布 Project ID `BjDW-xgNb_3E5WpH1QZj3`（原 WAR-37/42/96 共用）。正式 Canvas Agent API `canvas_apply_ops`：

- 控制图与两张说明：`scripts/publish_x2_controls.py`，**31→37 节点**（4 native image + 2 native text）。证据 `canvas-publication-controls.json` SHA-256 `abe98274e87c3a3f7ad8a57ef5a99709d69a3ee45992381fe294ec2c374cf81d`。该阶段文字真实描述当时 GPU 阻塞，后续**已被原生提交解决，属于历史现场，不修改旧文字**。
- 真正 Qwen 图、A1/X2 对比、结论与方法：`scripts/publish_x2_final.py`，**37→41 节点**（2 native image + 2 native text）。证据 `canvas-publication-final.json` SHA-256 `499925e738491fe58dacd10b5895c9678d178a061fb7f4c195265dea96566389`。
- 两次写入均回读 `canvas_get_state`：旧节点 ID/type/title/position/metadata 及连接逐项未变。视角已转向 X2 结果区；新节点 `studyOnly=true`、`formalApproval=false`。JPEG 预览源字节 SHA 与原始 PNG SHA 单独记录；**Canvas API 对大图内容回读有压缩/截断，不等于已独立核对浏览器真实像素**。

## 7. 收口边界与下一步

本轮 **X2 单张受控生图、图像对照、证据和 Canvas 发布都已完成**。不要把先前 wrapper 前置失败理解为 Qwen 失败，也不要以模型输出一张好图替代三维重建验收。**WAR-96 仍 In Progress**，因为方案 X 的 DA3 实际深度/可信表面/GLB 与 Blender MCP 同一场景多机位一致性尚未验证，且用户导演视觉评价未签收。

建议：先让用户在 Canvas 审阅 A1 与 X2 的空间改善和 CG 风格取舍；若这张作为视觉先验可接受，下一阶段在 GPU 空闲且 Blender MCP 兼容时执行 DA3/Blender 真正一致性验证，参考图只作场景建议、真实 .blend/mesh 和源剧本结构才是可追溯几何依据。如需要确定“参考图而非更强 prompt”造成的效果，另获授权设计小规模固定 prompt 的消融实验。

所有二进制图片/模型输出、GPU/lease、失败记录和比较数据留在 Eric 本地，遵循目录既有 `.gitignore`，本轮**没有 Git commit/push、异机备份、生产代码更改或 H3 视频生成**。
