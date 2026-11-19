# Canvas Lab｜图像引导的 Blender 分层恢复操作手册 v0.2（研究级候选）

> 权威文件：Eric /home/sean/projects/canvas-lab/docs/agent/scene-layout-layered-recovery-playbook.md。范围：WAR-96 单图室内参考→Blender 可编辑白模→道具状态→多机位复核；不是生产 Skill。目标是合理比例、清晰通道、镜头/Blocking 可用，而不是逐像素复刻。

## 0｜证据分类与边界

- **O（Image Direct）**：原图可见物体/数量/朝向/支撑/遮挡/门开闭；图像看不到的写 UNKNOWN，不能引用 Prompt 当作已观察到。
- **D（Depth Limited）**：DA3 相对深度、可见大平面、粗体积；不提供米制尺度、隐藏面、微小道具实例语义。
- **A（Agent Assumption）**：房间长宽/坐标/门洞净宽、家具和小道具代理造型/位置；必须标明 assumed，并接受人工约束修正。
- **C（Story/User Constraint）**：剧情关键道具身份、应该移动/保持不动、角色站位与镜头要求；如与 O 冲突，记录冲突，不能伪装为视觉恢复。

## 1｜按阶段执行和门槛

| 阶段 | 操作 | 冻结证据 | 进入下一阶段的门槛 |
| --- | --- | --- | --- |
| S0 场景冻结 | 分配唯一递增 Canvas 实验编号；定义故事动作、场景对象、镜头/走位约束，检查复用资源 | request-frozen.json、版本/来源 SHA、stage-events.jsonl | 不覆盖既有证据；输入可回溯 |
| S1 图片/语义 | 复用优先；必要时 Qwen 单张真生成；独立视觉识别每个大结构及关键小道具、门状态、家具分组/朝向/遮挡 | 原图、Prompt/seed、workflow/history、semantic-observations.json | 关键道具看不到/门状态不符记录 IMAGE_FAIL；不以好看替代合规 |
| S2 相对深度 | Hive inspect/acquire→ Comfy DA3 Base→depth/confidence/GLB→reconcile/release | 原输入/输出 SHA、Comfy history、真实 UTC/wallMs、Hive receipt | D 仅用于大结构；失败时允许 O+A 不带 D，但禁止冒充已运行 |
| S3 冻结语义拓扑 | 先图像识别家具分组/功能方向/支撑/遮挡/入口，再写代理尺寸和 3D 假设位置 | scene-proposal.json：稳定 objectId、sourceKind、observedRelation、assumedPose、unknowns | 禁止直接复制上例的家具位置/角度；关键道具应有独立 ID |
| S4 白模与关键道具 | 隔离 Blender MCP；房间/桌椅门及关键道具可独立编辑；DA3 GLB 放独立未注册集合 | initial.blend、object matrix audit；主视/俯视/反打和道具桌面特写 | object ID/位置/朝向/桌面支撑初检；失败版不覆盖 |
| S5 动作状态 | 从冻结初始版加载；只移动目标道具，其他关键对象世界矩阵冻结 | moved.blend、transform-diff、before/after 四视图 | 目标 matrix 必变；stationary IDs 必须矩阵完全一致 |
| S6 空间/镜头 | 对照原图关系；门开闭、桌边支撑、人物半径走廊 AABB、反打/遮挡与可见道具 | blocking-proxy-audit.json、失败样本和截图 | 简化代理最多 LIMITED_PASS；真实 mesh/人物/摄影机行走不据此宣称通过 |
| S7 Canvas 发布 | 阶段完成即新增真实输入输出、失败/每次修订、UTC/耗时；主 Markdown 单节点含编号标题 | canvas 发布 intent/receipt、旧节点和边不变的回读、registry | 只有 API 回读可称 PUBLISHED_API；浏览器像素未测要注明 |
| S8 复盘学习 | PASS/FAIL/UNKNOWN、原因、修订方案、成本、下一组回归目标 | README、lessons-log、Linear 正文入口与状态 | 先文件和 SHA 后 Linear；保留证据，不以期望替代通过 |

## 2｜强制执行约定

1. **先 O 语义，再 A 坐标**：人物/椅子的朝向、家具如何成组、门的开闭先核查；严禁复制上一场景的四方位椅子模板。
2. **小道具优先看 Qwen 原图**：手机、遥控器、钥匙、笔、文件夹若图像不可辨，应标记 NOT_VISIBLE 或 OCCLUDED，允许按剧情 C 在 Blender 创建独立 proxy，但结果只能宣称 constraint-driven instantiation，而非 image-recovered。
3. **相对深度仅供大块结构参考**：不把 DA3 glb 当真实米制房间、也不把小道具代理当 DA3 独立重建。
4. **Hive 准入**：按 docs/agent/hive-comfyui-dcr.md。先检查 ComfyUI queue 和 lease，真实占用由 Hive 提供，原生 Comfy API 每个冻结提交一次；不确定结果先回查 history，不盲重试。禁止 H3。
5. **运行限制**：只在研究 docs 保存独立实验脚本和成果；Blender CPU Workbench；不修改生产代码或共享 MCP 配置；不删除旧媒体、旧 Canvas 节点。
6. **隔离与可重复**：每个实验所有生成路径、Canvas ID/registry group 由 experimentNo 派生并断言；禁止硬编码某个旧实验组（010 的索引串组曾发生，已修复）。
7. **阶段时间**：使用 UTC 开始/结束和实测 wallDurationMs；没量到 GPU-only、agent 思考或队列时间就填 null；同时记录所有输入/输出 SHA256、版本与失败/重试。
8. **研究验收分级**：IMAGE_PASS、EDITABLE_PASS、SCENE_LIMITED_PASS、DIRECTOR_APPROVED 互不等价。导演/用户视觉与真实 Blocking 需另行审阅；不能由脚本自行授予。

## 3｜小道具状态审计要求

至少为每个剧情道具保存：id、可见状态、图像证据 ROI/unknown、O/D/A/C provenance、支持面、assumedXYZ、独立 Blender 对象名、初始世界矩阵、移动后矩阵、动作/保持不动约束以及它是否依赖遮挡。移动了两个道具要分别跟踪两个动作，不可用一张最终图代替状态证据。

## 4｜常见失败路由

- Prompt 要求与 Qwen 门开闭/数量/可见道具冲突：记录 image_prompt_mismatch，回 S1；可以保留不合格图作其他有限测试。
- 关键道具被遮挡或根本不在图：记录 image_missing_or_occluded_prop，不能伪称视觉恢复；补语义约束时单独标 C。
- 错误家具分组或朝向：记录 furniture_relation_error，回 S3，修正只针对相关对象，保留失败白模。
- DA3 无小件/背面几何：记录 depth_small_object_lost/unseen_surface_unknown，不要求 DA3 补。
- Blender 移动波及固定道具：S5 FAIL，矩阵 diff 定位。
- Canvas 插件/type/API 错误或 registry 串组：S7 FAIL，保存意图与实际回读、局部修复，禁止重建或覆盖历史。

## 5｜基线、回归与改版条件

- 009 会议室：首轮四椅四边布局失败，按图纠正为前后两排 2+2；红杯移动且笔不变（可编辑有限通过）。
- 010 办公桌：Prompt 要求开门但图像为关门；手机移动，电脑/笔/文件夹不变；通道只能验证到门前（有限通过）。
- 下一轮：011 客厅重点验证杂志遮挡小遥控器与人物绕行；012 餐桌检验多个相似小道具、桌面接触/状态与四椅朝向。
- 运行中若流程被修正：先在 docs/validation/WAR-96/layered-recovery-lessons.md 记录 CASE、证据、原因、决策、影响的 S 阶段与回归结果，再修订本手册的小版本号。未回归不能升级为“稳定版”。

## 版本

- v0.1 · 2026-11-19：由真实 008/009/010 冻结证据归纳的首个 SOP；**尚待 011/012 跨场景回归**。

## v0.2 补充｜011/012 跨场景回归后必须执行的分支

**S1 有缺口，不意味着所有技术测试都停止。** 关键道具身份可辨、但遮挡次序/椅子数量不合规时，记录 IMAGE_PARTIAL_PASS_WITH_CONFLICT，可继续测试 DA3/Blender 的有限功能，但不得把失败关系说成恢复成功。011 遥控器在杂志上方（Prompt 要求部分藏在下方）；012 可见三把椅子，第四把按剧情 C＋Agent A 补建，必须保留 C+A 来源。若剧情关键道具完全不可辨，视觉恢复阶段为 IMAGE_FAIL；按 C 新增的道具不属于图像恢复。

**S3 必须检查支撑链。** 桌面→杂志→遥控器、桌面→餐巾/餐盘/玻璃杯/餐叉分别判断；代理尺寸及 Z 是可版本化的 A 假设。保留 scene-proposal.json 与 scene-proposal-v1-support-corrected.json，记录每个对象修订前后位置和原因。

**可复用的研究脚本（011/012 两例真实测试通过）：**

- docs/validation/WAR-96/scripts/blender_build_layered_from_proposal.py（Blender CPU 白模、双状态、四机位）
- docs/validation/WAR-96/scripts/mcp_run_layered.py（隔离 Blender MCP 入口）
- docs/validation/WAR-96/scripts/audit_layered_proxies.py（桌面支撑与 AABB/通道的有限验证）
- docs/validation/WAR-96/scripts/publish_layered_canvas.py（主 Markdown 和真实阶段媒体、编号自动归属、API 回读）

在 Eric 项目根目录，先冻结新实验 N 的 request-frozen.json、真实 Qwen 原图与 semantic-observations.json、scene-proposal-v1-support-corrected.json、DA3 真结果，再执行：

    python3 docs/validation/WAR-96/scripts/mcp_run_layered.py N
    python3 docs/validation/WAR-96/scripts/audit_layered_proxies.py N
    python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py N init
    python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py N da3
    python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py N initial
    python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py N moved
    python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py N review

其中 N 为尚未分配的实验号；**不得重跑已有编号或覆盖原始媒体**。若 S3 有接触高度修订，可发布 support 补证。011/012 的媒体是模型和 Blender 执行完成后才逐阶段补发，**并非真正边执行边实时发布**；下一轮必须把发布调用移至每个阶段结束处。浏览器真实像素、DA3 公制配准、全网格人物 Blocking/导演批准仍 UNKNOWN。

Qwen/Hive/DA3 当前沿用每例冻结的原生 ComfyUI 一次性 runner，**尚未将全部生成阶段统一封装为验证过的通用 runner**。共享脚本只是把已冻结语义提案构造成 Blender 代理，不是自主图像解析器。

### v0.2 记录（2026-11-19）

依据 011 客厅与 012 餐厅回归：S4/S5/S6/S7 的研究级执行机制可跨两个不同场景重用；S1 图像合规依旧多处失败，不能称端到端稳定。下一阶段优先实测实时阶段发布、独立浏览器像素审阅与实际人物/摄影机 Blocking，再继续增加样本。