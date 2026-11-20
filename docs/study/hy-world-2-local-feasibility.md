# WAR-100｜HY-World 2.0 / 2.1：4090 本地可行性、可编辑性与 Game-ready 研究

日期：2026-11-20
状态：**资料调研完成（桌面研究）／实机与在线场景质量未验证**
设备：Eric，RTX 4090 24GB
任务：https://linear.app/xiangshushu/issue/WAR-100
工作边界：未下载权重；未安装依赖；未运行本地 GPU 推理；未调用在线生成、API、付费服务；未修改 Canvas Lab 生产代码。

## 一、结论与推荐

**总评：有条件推荐作为独立的重建路线继续验证，但不推荐立刻在 4090 部署整套 World Generation，也不能认定现成输出为 Game-ready。**

1. **4090 本地：优先 WorldMirror 2.0 低视角 BF16。**官方论文在 H20、518×378 输入条件下报告 32 views 15.10GB，64 views 25.06GB，128 views 41.73GB，256 views 75.05GB。32 views 的 FP32 则为 24.95GB。4090 24GB 很可能能容纳小规模 BF16 推理，但完整后处理/高分辨率显存、CUDA 兼容性、速度还未验证。官方 WorldMirror 具有单 GPU 推理入口。
2. **完整 2.0 World Generation：不推荐作为首轮本地部署。**官方建议至少 4 GPUs，流程以 8×H20 测试，WorldStereo 约 17B；涉及 vLLM、FSDP、多子模块、GS 训练。官方存在单 GPU *GS 训练* 模式，不等于 4090 单卡运行完整流程。
3. **在线 HY-World 2.1：值得作为第一轮低成本黑盒效果验证。**官方产品入口和云 API 存在，能返回可漫游 SPZ/PLY、点云、碰撞网格和元数据。单次生成官方标注一般约 10–20 分钟。但当前**未核验账号登录后的免费额度**，不能假定永久免费或免费次数，也未实际提交生成。
4. **可编辑性：3DGS/点云/融合网格 ≠ 独立家具。**官方源码有 VLM 检测结果 objects.json 和导航网格，但未找到可证明每件桌椅有可靠独立 Transform、UV/PBR 材质、LOD、拓扑、碰撞、层级并可游戏交付的证据。2.1 API 的碰撞网格也只是整体场景层面的产物。Game-ready 结论：**未达到已证实标准**。
5. **Canvas Lab 价值定位：**可研究用 HY-World 生成连贯的世界外观/漫游/粗空间几何，再用 Blender Agent 建立独立剧情关键道具；不应让 3DGS 替代原视角忠实校验，也不能用导入 Blender 或 Unity 的宣传代替资产编辑验收。

## 二、版本、模块、产出与硬件

| 路线 | 官方实现/输出 | 资源依据 | 本任务判断 |
| --- | --- | --- | --- |
| WorldMirror 2.0（约 1.2B） | 多视角或视频 → 相机、深度、法线、点云、Gaussian PLY，部分 COLMAP 输出；单 GPU 入口 | BF16 32视角 15.10GB H20，权重目录约 5.05GB；非完整流程 | **4090 首选本地候选**，需降输入/视角、核查运行峰值 |
| HY-Pano 2.0（约 80B） | 全景生成，供后续漫游世界使用 | 完整模型目录约 169GB；相关社区 H20 OOM 报告 | **4090 不推荐** |
| HY-Pano-2-Qwen（约 425M 适配模块） | Qwen-Image-Edit 基础模型 + Pano LoRA | LoRA 文件约 850MB，**不是独立 425M 全模型**；需加载大底座 | 如已存在兼容底座才可研究；需核具体显存，不直接部署 |
| WorldStereo 2.0（约 17B）+ WorldNav + World Composition | 视频扩展、轨迹、导航/结构规划、3DGS 训练与融合网格 | 官方建议 ≥4 GPU，测试 8×H20，依赖 vLLM/FSDP/gsplat/编译组件 | **4090 全流程不推荐** |
| 托管 HY-World 2.1 | 输入文本或单张参考图；返回 SPZ、点云 PLY、完整/简化碰撞 mesh PLY、方向/尺度等元数据 | 腾讯云官方 API 单次通常 10–20 分钟；免费权益/实际质量未知 | **建议先验证在线黑盒** |

### WorldMirror 2.0 的论文资源表（严格区分条件）

官方报告 Table 14（单张 H20，BF16，518×378；仅模型推理统计）：
- 32 views：15.10GB，2.11s。
- 64 views：25.06GB，5.65s。
- 128 views：41.73GB，16.96s。
- 256 views：75.05GB，56.96s。
- 32 views FP32：24.95GB，超过 RTX 4090 标称 24GB。

注意：数值**不能**直接当成 4090 显存峰值、真实端到端耗时或最终 3DGS 生成时长；默认 CLI target_size 与实验输入不同，实际依赖、预处理、GS/重建和磁盘缓存另计。

### 源码关键核查

- 2.0 官方入口：HY-World-2.0 GitHub README、DOCUMENTATION.md、hyworld2/worldgen/README.md；官方后续宣布上线 2.1 产品，不等于 2.1 完整权重已在 2.0 GitHub 开源。
- WorldMirror CLI 支持相机/深度先验、video_max_frames、enable_bf16、disable_heads 等参数；输出以场景表示和连续几何为主，不是逐物体 game asset。
- World Generation 的检测产物 objects.json 是视觉语言模型的候选对象/语义定位，**不是分割后每件家具的独立成品 mesh**；navmesh、global_mesh.ply 也不等同于完善的可编辑物件场景树。
- 2.1 云 API 的 scene 任务可用图像或 prompt 输入，接口文档标注二者不同时提供；可获取整体 SPZ/point/mesh，未显示逐对象导出 Transform/mesh/material 等资产接口。

## 三、社区与失败反馈（均不得当官方基准）

- Reddit StableDiffusion 社区有用户将 HY-Pano Qwen 结果送入 WorldMirror，报告 L4 GPU 使用约 21.3GB、总耗时 >300s。配置、分辨率、计时范围未完全统一；只能说明相对小卡案例，不是 4090 的端到端可复现实测。
- Reddit ComfyUI 集成讨论中有开发者报告多机位拼接、重建一致性和高分辨率显存压力，且平面场景往往更容易成功。其证据级别是社区经验。
- 官方 GitHub issues 中出现 Pano 完整模型 OOM、缺面/难以恢复遮挡区域等反馈；有整套流水线峰值显存极高的个别说法，缺少标准测试配置，不采用其数字作为下限。
- 第三方 Playground 项目提出低显存路线，但其 6GB 等宣传未与本任务冻结 014 数据核对，不能代替官方模型与 4090 测试。

**关键误区：**能自由漫游并不证明镜头反打正确；同样，单张图不可见区域的“补全”是生成性推断，而不是摄影测量真值。

## 四、可编辑 / Game-ready 能力等级

| 验收项 | 2.0 开源证据 | 2.1 在线/API 证据 | 评级 |
| --- | --- | --- | --- |
| 任意视角浏览、3DGS | 支持相关导出 | SPZ / PLY 输出 | 已支持（但质量未审阅） |
| 相机、深度、空间粗恢复 | WorldMirror 输出 | 场景元数据/点云/网格 | 已有基础 |
| 碰撞网格 | World Gen 融合结果（质量需测） | 完整与简化 collision mesh PLY | 有输出，不代表好用 |
| 单独点击椅子、改 Transform、重导出 | 未证明独立可编辑 object graph | API 未显示独立资产 | **未证实** |
| 家具真实尺度、数量/方向/遮挡忠实 | 单图被遮挡区域不可保证 | 在线待测 | **未证实** |
| 每件物体独立拓扑、UV/PBR、LOD | 未发现完整交付契约 | API 未说明 | **未证实** |
| 游戏中稳定碰撞、交互、导航与性能预算 | 有导航/融合组件，不是游戏质量认证 | 有 mesh，不是资产优化认证 | **未证实** |

对 Canvas Lab 的**电影预演**，重点是镜头投影、空间连续性、Blocking、通路和关键道具可移动；对未来**Game-ready**，还必须逐件对象的拓扑、材质、层级、碰撞、LOD、导出契约和持续编辑。两者不同验收，不宜混用。

## 五、与 WAR-96 冻结案例的对照

基线：docs/validation/WAR-96/experiment-014-dining-props/README.md
冻结资产：docs/validation/WAR-96/experiment-014-dining-props/qwen_source.png，da3_run_01/，blender_run/14_initial.blend。
014 初版 .blend SHA-256：209558924e7b380ec2e99b36dd1c152588b145d1268fe47f4f1e87ca9c9258ef。
016 待执行方案：docs/validation/WAR-96/experiment-016-reference-fidelity-plan.md。

014 事实：
- Qwen 原图**只清晰证实三把椅子**；014 第四把是 C（导演/剧情约束）+ A（Agent 假设），不得让新模型的“合理补全”冒充忠实恢复。
- 014 Blender 各道具可独立编辑，已保存餐巾移动且盘/杯/叉不动的证据，但图像重投影仍存在冲突；绝对米制尺度仍不可靠；并非导演批准。
- 对任何 HY-World 输出，检查：原视角投影、门/桌/椅数量与方向、遮挡推断、桌面小道具位置、多个相机视角、穿模/可行走空间、能否单独移动餐巾和椅子并保留其余对象不变。
- 测试“忠实重建”与“导演调整”必须分版本；不要把新生成合理化布局当作忠实重建通过。

## 六、下一步最小验证（需另行授权后执行）

### A. 先做官方在线 2.1 免费额度验证（优先）

1. 在官方入口 https://3d.hunyuan.tencent.com/sceneTo3D 登录，**先读取当时界面上的免费额度/到期/计费触发条件、服务使用条款和导出能力**，当前无可核证的账户额度。必要时只浏览，不消耗额度。
2. 在明确允许、确认免费且用户授权上传后，将**冻结 014 Qwen 图**作为单图输入；标记参考图来源与 SHA，并保存用户可复现输入设置。若免费不可用，不擅自提交付费任务；仅留详细步骤与截图证据。
3. 对输出原视角、三椅、门桌比例、遮挡及两次不同视点连续性审阅；记录“真实输入可见”与“AI 虚构补全”区别。允许失败，不以美观替代场景对应性。
4. 导出 SPZ/PLY/collision mesh；检查导入 Blender 或可用查看器、网格质量、是否有对象级层级/对象 transform，能否只移动一把椅子而不编辑整团 splats。
5. 粗计在线生成墙钟时间、下载量/处理时长、用掉的免费额度、必要人工清理时间。截图与 SHA 单独留存。失败也留输入/输出证据。
6. 若画质很好、但可编辑性不合格，保留为参考外观/预演资产候选，不误认 Game-ready。

### B. WorldMirror 2.0 本地 4090 小样本（授权后）

1. 先查 Eric 的空闲显存、已有驱动/CUDA/torch/vllm/gsplat 和磁盘空间，避免影响 ComfyUI/H3；在资源预检之前不安装或拉权重。
2. 单独环境 + 固定 Git commit/权重 revision/SHA。官方 checkpoint 目录约 5.05GB；暂为权重、编译缓存、输出规划**约 15–30GB 磁盘余量**，只是保守预留，非官方最低需求；显存以运行时监测为准。
3. 使用同一个真实 3D 场景的 8–16 个一致视角（例如冻结的 014 Blender 版本渲染）先做**重建管线自检**；此步骤只能证明多视角算法/工具兼容，不能证明它从 Qwen 单张图恢复真实世界。后视角应来自相同 3D 几何，不以多张独立生成的幻觉图片冒充真值。
4. BF16，降低 target_size 与 frames，上限先 32 views。输出深度/相机/点云/gaussians 与原视角回投，记录峰值 VRAM、耗时、磁盘、失败、质量、是否正确合并家具。不要仅按论文 2.11s 估算全流程。
5. **停止条件**：CUDA/编译显著不兼容；8/16视角仍 OOM；多视角回投或物体数量明显错误；无可编辑道具且无法合理后处理；资源成本明显高于现有 WAR-96 路线。需重新评估才扩大视角或部署多卡模块。
6. 如果目标是单张图→完整语义游戏场景，则 WorldMirror 很可能只是几何/摄像机基础模块；必须追加分割、深度融合、mesh 化、物体识别、重新拓扑、人工/Agent 修订。此新链路需要独立成本与成功率评估。

### C. 判定闸门

- **推荐进入 Canvas Lab 预演链路**：原视角重投影优于/补足 014，跨视角空间稳定，人物/相机可行走，道具可明确地补建并独立操作，总迭代成本合理。
- **仅作为外观/3DGS 参考**：视觉效果好，但场景对象不可编辑；可漫游但不能制作干净 Scene Graph。
- **Game-ready 通过**：需独立对象 ID/Transform、干净 mesh/UV/PBR/LOD、物理碰撞/导航、可跨会话编辑与游戏引擎中性能和交互实测；当前**无证据可宣布通过**。
- **不继续投入**：无法在 4090 对应子模块内运行，或视觉/成本/可控性不能超过 Qwen→DA3→Blender Agent 现有路线。

## 七、许可证与商业边界

HY-World 2.0 模型权重采用 Tencent HY-WORLD 2.0 Community License，而不是简单的 MIT/Apache 授权。官方许可证有地区限制（EU、UK、South Korea 等）、超出大规模 MAU 条件的授权要求、以及对使用输出训练其他模型的约束。正式用于游戏产品或跨地区分发时须进行具体法律核对。**2.0 模型权重许可不能直接代替 2.1 在线服务的条款**；线上上传与商业使用必须核另行服务协议。

## 八、来源、证据等级与未完成事项

**官方源：**
1. GitHub 源码首页：https://github.com/Tencent-Hunyuan/HY-World-2.0
2. WorldMirror 参数与输出：https://github.com/Tencent-Hunyuan/HY-World-2.0/blob/main/DOCUMENTATION.md
3. 完整生成流水线与硬件：https://github.com/Tencent-Hunyuan/HY-World-2.0/blob/main/hyworld2/worldgen/README.md
4. 技术报告：https://3d-models.hunyuan.tencent.com/world/world2_0/HY_World_2_0.pdf （Table 14）
5. 官方模型目录：https://huggingface.co/tencent/HY-World-2.0/tree/main
6. HY-World 2.0 权重许可证：https://huggingface.co/tencent/HY-World-2.0/blob/main/License.txt
7. 官方在线入口：https://3d.hunyuan.tencent.com/sceneTo3D
8. 腾讯云 2.1 API：https://cloud.tencent.cn/document/product/1823/136578

**社区与反例（仅辅助，非基准）：**
9. 单卡 L4 Pano→Mirror 用户经验：https://www.reddit.com/r/StableDiffusion/comments/1tg3dq9/tried_using_hypano_20_and_worldmirror_20_together/
10. ComfyUI 多机位/显存讨论：https://www.reddit.com/r/comfyui/comments/1snst5p/comfyuihyworld2/
11. 官方仓库失败/问答：https://github.com/Tencent-Hunyuan/HY-World-2.0/issues/15 、https://github.com/Tencent-Hunyuan/HY-World-2.0/issues/5 、https://github.com/Tencent-Hunyuan/HY-World-2.0/issues/1
12. 第三方 Playground：https://github.com/filliptm/HY-World-2.0-Playground

**仍未知：**4090 本地真实峰值/编译兼容/端到端耗时；在线账号的真实免费次数和商业导出政策；在线 2.1 相比 2.0 的架构细节与开源状态；014 输入在线实际输出品质；2.1 collision mesh 的准确度及能否转换为有意义的独立游戏资产。

**结论状态：资料阶段完成；GPU/线上生成/资产审阅尚未执行；WAR-96 016 不属于本研究，继续独立推进。**
