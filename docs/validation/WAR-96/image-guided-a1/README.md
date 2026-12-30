# WAR-96｜A1 单张 AI 场景参考图 → 盲视觉结构化提案

日期：2026-11-18｜机器：Eric｜本轮状态：**A1 图像输入已生成、视觉提取已执行；不满足冻结剧情空间约束，未进入 Blender 编译**。

## 目的与执行边界

只检测相对旧 B0 文本→Blender 基线的真正新增环节：**一张由本机 Qwen Image 2.1 生成的场景参考图能否给独立视觉 Agent 提供更真实的家具布局及空间关系**。不建人物/人物代理，不做 H3/视频，不安装新权重，不改 Canvas/Director Skill/Blender 生产代码。用户此前已批准进入图片→Scene Proposal 最小实验；原有 B0/B1 证据没有覆盖。

**冻结输入（事实）**：WAR-65 D-assisted v1《错过的钥匙》明确要求单间小办公室、**北墙长桌、东墙门**、桌面纸/蓝夹/唯一银色钥匙 K；角色另行处理，不建人物。房间米制尺寸和家具具体款式并非冻结事实。研究对照 B0：`../run1/proposal.json`；但 B0 原有数值只是 Agent 测试假设。

## 1. 图像生成（真的只提交一次）

- 入口：本机共享 ComfyUI `qwen-image-v1/general`，Qwen Image 2.1 Turbo INT8，8 步、`1024×576`；seed `96111802`；零参考图。
- 冻结请求：`reference-request.json` SHA-256 `67eff4ddf54dc18f179afa6bf51fab0a634503fa1c7f440f549337f3a9eb47aa`。
- 正式输出：`execution_01/output-00.png` SHA-256 `ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca`。
- 原始 runner 证据：`execution_01/{request,definition,workflow,receipt,submission,history,lease}.json`，均保留，`receipt.status=completed`，`outputs[0].sha256` 匹配原 PNG。
- 请求目标：从西南视角看向东北，北面长桌、东面门、纸叠/蓝夹/银色钥匙；增加**一把空椅子、一个储物柜和搁板**帮助测比例，保留门到桌的空地。没有人物和其他房间。

**执行排障与资源**：本机默认 Pi 模型服务未启动，初尝试没有提交；Codex 的第一轮受 workspace-write sandbox GPU/NVML/Hive 检查影响、第二轮因不确定 GPU 进程归属止步，两轮均无租约和提交。随后通过 `127.0.0.1:8188` 完成 `--check`（`check_localhost_01/receipt.json`，而 `comfy.localhost` 初预检 RemoteDisconnected 留在 `check_01`），确认 ComfyUI 队列 0、必需节点齐全、显存满足本次 Qwen 运行。Eric Codex 以**真实 host thread ID** 获取 gpu:0 租约并仅提交一次；PNG 已回收，租约随后在 runner `--keep-lease` 后显式释放，最终 Hive occupancy 为 0。不要误读 `receipt.lease_released=false`：它表示 runner 没有代释放，与 Codex 之后的外部 release 不矛盾。无 GPU/模型包安装。

## 2. 单图视觉 Agent 的盲提取

另起只读 Codex 视觉任务，工作目录为 `/tmp`，**只附上生成后的 PNG**，不传请求 prompt、WAR-65 剧本或 B0 布局。指示不得读取本地文件，仅按可见像素输出 JSON。原始入口 `vision-only-task.txt`（SHA-256 `1aed9bf84ef2049b5bcda9a3b60b75938fd1a9ae98e9a95e0ee60ee743ebac2c`），原始模型输出 `vision-only-observations.json`（SHA-256 `ad2a11835d42f7b3231e8032485e87a56ef7c14c637b6507e1ed0de22d1810eb`）。

提取结果：**7 类可见对象，8 条候选关系**。

| 对象 | 从单图可见 | 可复用结果/界限 |
| --- | --- | --- |
| 长桌、椅子 | 高置信 | 桌靠后墙；椅在桌前，尺寸只能以门高假设估计 |
| 门 | 高置信 | **门与桌被视觉 Agent 判作同一面后墙**，不能认定是东墙 |
| 柜子、搁板 | 高置信 | 左侧相邻，作为可选家具，不因画面出现就进入剧本核心 |
| 文件纸叠 | 高置信 | 放在桌面 |
| 蓝色文件夹 | 中置信 | 可见蓝色扁平物体，不能仅凭像素确认实际用途 |
| 银色钥匙 K | **未识别** | 桌上细小深色痕迹无法判断是否钥匙，不得虚构稳定 ID 的可见证据 |

视觉 Agent 正确将**实际东西南北方向、房间精确长度与隐藏面**标为未知；门高 2.05m 是常识尺度锚点而非图片实测。也发现一项方向性错误：输出有 `table in_front_of chair`，从画面看更可能是椅子在桌前，原始记录保留、不据此编译。8 条关系不代表 8 条准确关系。

## 3. 依据剧本进行后置校验

原始视觉提取结果在冻结前未接触剧本，之后用 `scripts/assess_image_a1.py` 将结果与 WAR-65 空间事实作后置审计：

- `scene-proposal-a1.json` SHA-256 `a61d730f6c1b27a5b42dc776cf3c1a4b3321a8ebed964f26333faf33af1c3d2e`：保留图像来源、观测 ID、支持关系、尺寸依据、未知绝对方向和后置冻结约束。
- `comparison-a1.json` SHA-256 `5410682c8dd9c36d3d09800c6630f36c404da31f24e177f4e94a4fe098bcc9f6`：A1 与 B0 的约束质量比较。
- **结论：`COMPOSITION_ONLY_NOT_APPROVED_FOR_BLENDER`**。图片更像办公室，但无法证明东墙门、北墙方向、关键钥匙 K 的可见身份。没有因为已有 B0 语义而补出图片中没有的 K，也没有把同墙门强行改称东墙门。
- 本轮没做多图生成、视觉一致性/深度估计、相机标定、真实全 3D 重建、Blender 反打图或多回合修复。**一次案例不构成 A 优于 B 的性能证明**。

## 4. 下一门控与可选微调

优先审阅原图。然后有两个明确可选动作：

1. **图片修正优先**：保持本场景与同一套剧本硬约束，针对门应在东侧垂直墙面、钥匙需要可辨认位置进行一次局部参考图修正；仍不假设隐藏几何自动准确。之后重新做**盲视觉提取**，与 A1 原图比较，不覆盖原有。
2. **结构化融合优先**：不重生图片，由剧本硬约束覆盖图像冲突（例如将门绑定到东墙并保留椅柜美学建议），形成明确 provenance 的新 Proposal，经用户接受再进入现有 Blender 编译器。这可节省生图成本，但**不能宣称完全还原了参考图片**。

这两个后续动作均未自动执行。真实可用性门控还包括“角色可行走空间”“K 可遮挡”“视角反打一致性”；这些属于 Blender/Blocking 阶段，不由单张参考图证明。

二进制参考图已留在 Eric，依 `docs/validation/WAR-96/.gitignore` 排除 Git。当前未 Git commit/push，权威结论留在本 Markdown 和 WAR-96 索引。


## 5. 已发布至 Canvas Lab 真实画布

按用户此前要求继续使用 native image/text 节点。已在 WAR-37/WAR-42/WAR-96 B1 共用画布 `BjDW-xgNb_3E5WpH1QZj3`，只追加 **一张 A1 Qwen 概念图片与两个文字节点**；原节点 **23→26**，逐项复查原 23 节点类型、标题、位置、metadata 均未修改，连接数未改。新节点统一标记 `studyOnly=true`、`formalApproval=false`、`candidateVerdict=NOT_ACCEPTED`。图片以 JPEG data URL 嵌入画布，Eric 原始 PNG 不变。

写入与回读证据：`canvas-publication-a1.json` SHA-256 `9c4e593a972d3774c0c854a2041cd35c482cb4d04b65f3c528a5d48747a45673`，执行入口 `../scripts/publish_image_a1.py`。Canvas 状态回读会缩短 image metadata 的 base64，**未独立核对浏览器实际渲染像素**。没有启动新的 ComfyUI、H3、Blender 或付费生成操作。
