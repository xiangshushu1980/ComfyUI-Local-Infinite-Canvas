# Canvas Lab｜现成 3D 场景资产优先的 AI 导演路线（2026-11-21）

状态：**用户讨论已确认的研究方向 / 尚未实施新资产导入**。研究主线 WAR-105；不覆盖 WAR-96（指定图重建 Layout）、WAR-101（CAST）、WAR-100（HY-World）的独立目标。

## 核心判断

Canvas Lab 需要的是**现成可用于导演与 H3 视频生成的 3D 场景**，而非只研究 Gaussian Splatting。优先复用已有可拍摄空间，不为了场景本身而从零重建。可输入来源包括：

- 原生 3DGS 高斯泼溅：采集的外观和原有光照表现直接可用；但可见区受采集视角限制，白洞/漂浮噪点、地面/接触/遮挡和动态人物匹配是明显问题。高斯外观隐含烘焙/采集光照，通常不支持像 Mesh 一样重新布光。
- 完整 Mesh 场景（Blender / FBX / glTF / USD 等）：几何、地面、物体、相机与灯光通常更适合精确 Blocking、可行走路径、道具移动与重新布光；**材质、贴图、灯光可能需修复**。尤其外部 3ds Max 工程 `.max` 不能假定 Blender 原生直接导入，需由 3ds Max 或可用导出路径转成 FBX/glTF 等；V-Ray/Corona 材质和灯光可能不可直接转换。静态效果图不等于可编辑 3D 工程。
- 用户原先有家居、剧院、场馆、博物馆等 3ds Max 场景资源，但**2026-11-21 已查看并认为原文件可能删除了**；不能假定仍在 Eric 或本地硬盘。此类资产类型网上常见，当前不急于下载或购买。

## 用户决定：先高斯完成 H3，再现成 Mesh

1. **先完成 WAR-105 的既有高斯庭院 H3 验证**。已经有 S4 四种基本运镜、S5 双人 P0→P5 石板路 B 中速方案和 S6 由 Blender 5.3 渲染的正式 144 帧预演；当前重要缺口是 H3 是否能从两张人物外观参考、一张庭院 clean plate、一段 Blender 动作预演中学到人物前后关系、行走方向、大小变化和弱跟拍镜头，同时不继承代理人物外貌或高斯白洞。
2. **当前不新增一轮高斯修复研究、也不立即搜/下载新的 Mesh 大场景**，避免同时修改场景、材质、光照、人物与 H3 提示词难以归因。
3. H3 形成可核查结论后，再选**一个**现成且许可清晰的完整 Blender Mesh 场景（优先家居或博物馆，可适合 5–8 秒短剧情）。检查几何分层、贴图材质、灯光、代理地面与摄影机可达性，构思符合该空间的短剧情，再复用同一导演流程。
4. 未来比较 GS 与 Mesh 的准备耗时、场景外观保真、人物/道具空间控制、相机自由度、重打光/人物投影、H3 的动作和场景连续性。**不是预设哪种技术获胜，也不是把 3DGS 当最终 Scene Asset 数据结构。**
5. 规划目标：Scene Asset Library 接受不同格式，经 Blender/Canvas Agent 的统一摄制/Blocking 接口 → Director Plan → 低成本预演与 Canvas 两级人工审阅（①路线/机位标注，②运动视频）→ H3 生成。当前只是研究方向，**未批准开发该完整闭环或修改生产代码**。

## 先行实验：WAR-105 的 H3 A/B/C

- 已确认 P0→P5 路线；S5 选定 B=0.20 BU/s；前后间距 0.45 BU、后方侧偏 0.19 BU。0.45 BU/m 仍是未批准视觉尺度候选。
- S6 正式 Blender 预演已在 Eric 2026-11-21 成功渲染 144 帧，另有三张 clean plate 和逐帧相机/人物轨迹。实际产物入口：`docs/validation/WAR-105/s6-h3-handoff-20261121/`。
- 三组对照控制逻辑：A=两个身份 Ref+庭院图+文字，不加 Blender 视频；B=相同 3 图+Blender 视频+软运动参考 Prompt；C=同 B 输入但强化 Ref 责任分工以抑制灰模人物/高斯空洞混入。
- 重点是**Ref 编排与 Prompt 的因果线索**，不追加新故事、镜头或速度变体。观察人物身份、环境、双人关系、镜头方向、缺陷传递；单个 seed 不足以证明普遍稳定。
- H3 生成须先执行已有 Entity Reference 预检（`docs/planning/h3-ref2va-reference-preflight-v0.1.md`）、检查实际 ComfyUI H3 支持 ref_video IMAGE frame batch，并通过 Hive Resource 真租约和队列空闲检查。
- 用户希望生成结果摆到 Canvas Lab 供比较。若条件不满足应留下精确 blocker，不声称已跑 H3。

## 资料连续性（没有 Hindsight）

Eric `docs/` 的 Markdown 是**唯一权威内容**，实验媒体/可编辑工程/参数/日志保存在 Eric 和 I 盘，Git 保留文档和脚本版本，Linear Issue 保存状态与各文档导航。新对话先按 Issue ID 读取最新版 Linear 正文，再按需取 Eric 上相关章节/证据；Hindsight 未来即使启用，也只是额外的语义检索索引，不取代真实文档或原始素材。不得把聊天摘要/模型记忆当作实验成功证据。

## 继续执行入口

- WAR-105 Linear：`https://linear.app/xiangshushu/issue/WAR-105`
- 高斯实验：`docs/validation/WAR-105/s0-gaussian-hybrid-yard-20261120/`
- S5 预演：`docs/validation/WAR-105/s5-dual-walk-follow-20261121/README.md`
- S6 正式 Blender/H3 接力：`docs/validation/WAR-105/s6-h3-handoff-20261121/README.md`（按实际产出与状态更新）
- H3 参考输入预检：`docs/planning/h3-ref2va-reference-preflight-v0.1.md`
- GPU/Hive 规范：`docs/agent/hive-comfyui-dcr.md`
