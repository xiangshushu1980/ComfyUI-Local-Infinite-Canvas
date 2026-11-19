# Canvas Lab 共享审阅画布：连续实验编号（当前 v2）

**实际画布**：`BjDW-xgNb_3E5WpH1QZj3`（WAR-37 / WAR-42 / WAR-96 共用）。**权威机器**：Eric。

## 为什么这样编号

用户要求能通过单个数字直接指代某组操作/测试，而不是复制长标题和原生节点 UUID。故 **数字分配给整组实验，不分配给每张图片**；同一组包含多张原图、对照图、验证文字时，仍使用同一个固定编号。

编号在**本画布内唯一、正整数顺序递增、不可回收或更改旧编号**。显示 3 位：`001`…`999`；内部记录仍为整数。跨多个画布时必须同时确认 project ID，不能把不同画布的本地编号当作全局唯一 ID。

**当前编号→实验→有效标题节点映射以 `experiment-number-registry-v2.json` 为准**，`lastAllocated=6`，`nextSequence=7`。`experiment-number-registry-v1.json`、`publication-intent-v1.json` 和 `publish_index_v1.py` 只记录首次发表的历史（后续数字卡已删除，旧 ID 不再是当前操作对象）。从两卡变为单卡的实际执行及回退见 `reflow-v2/README.md`。

## 本次已写入的分组

| 编号 | 关联任务 | 代表实验 |
| --- | --- | --- |
| **001** | WAR-37 | 导演初版 Story / Beat / Shot 节点预览 |
| **002** | WAR-42 | Blender MCP 与 R2 四镜白模视觉检查 |
| **003** | WAR-96 | B1 结构化 Blender Scene Layout 基线 |
| **004** | WAR-96 | A1 自由 Qwen 生图，盲视觉提取 |
| **005** | WAR-96 | X1 CPU 一致性参考体与四机位深度 |
| **006** | WAR-96 | X2 双布局参考的真实 Qwen 单张图、A1 对照 |

**v1 发表历史**：最初每组有一张 56px 数字卡和一张 28px 标题卡，节点由 41→53，回读确认原始 41 个实验内容节点不变。**v2 当前实况**：依用户要求把六组标题原位合并为 32px 单卡，并且仅移除六张重复编号卡，53→47，保留 41 个实验内容节点及连接和视角。旧数字/标题完整对象保存在 `reflow-v2/pre-title-nodes.json`，正式回读见 `reflow-v2/post-verification.json`。浏览器独立截图验收仍未执行。

**2026-11-19 后续决策**：新实验不再为 ID/标题新建独立节点，优先把三位序号、标题与审阅正文直接放进**实验主 Markdown 节点**（不同标题级别）。当前 Canvas Agent API 的插件节点创建仍需专门验证；不足以直接调用 `markdown:doc` 时记录阻塞，不擅自开发生产功能或凭空声称成功。现存 001–006 保持 v2 单卡 TXT 现状。

## 后续使用规则

1. 对话中说“006 的门”“把 006 和 004 对比”，应先读取本目录 registry 确认编号、Issue 和具体相关原始节点；**不要依赖仅记住顺序**。
2. 同一实验新增数据，归属旧数字；如果是目标、评价和冻结输入明显不同的新实验，先检查登记和历史任务查重，申请下一数字（目前 **007**）。
3. 新独立实验先核对画布与 registry 的当前最大编号，预留下一号码（现为 007）；**将编号+标题+正文放在实验主 Markdown 节点中，不再额外创建编号或标题 TXT**。当前 Canvas Agent 的插件节点创建接口尚未验证支持 `markdown:doc`，需要先检查正式能力；不能写入时记录阻塞，不修改生产代码、不虚报成功。写入后回读验证旧节点/连接未变并更新 registry。若并发或冲突，停止、不抢号、不重排历史。001–006 已按 v2 TXT 单卡执行，旧版两卡证据保留。
4. 数字 ID 与 Issue ID 是两个不同体系：数字用于本画布视觉指代，Linear Issue 用于任务状态，Eric 本地 Markdown 是实验依据。编号不暗示实验成功或批准。
5. 用户截图实际确认浏览器「选择节点」已有 Markdown、SVG、HTML、便利贴、组、导演 Beat 等类型，可用于更丰富交互/展示。Markdown 插件使用 `markdown:doc`，支持标题层级；**但当前 Canvas Agent `src/canvas/schemas.ts` 的 `nodeTypeSchema` 只接受内置节点类型**，不能仅凭浏览器安装成功便宣称 Agent 已能创建 Markdown 节点。未来可在正式 API 支持后用 Markdown 单卡替代 TXT 单卡，不为此任务改生产 Canvas/Director Skill 或删除历史编号节点。
6. 一次性的原始证据 `publication-intent-v1.json`、registry 和脚本应保留，不覆盖；原节点的 Canvas 证据保持原状。

完整节点类型与展示建议见 `docs/agent/canvas-experiment-presentation.md`；Hive Resource 统一调用规范见 `docs/agent/hive-comfyui-dcr.md`。两份文档均为 Eric 本地项目规则，不代表插件节点 API 已修改。

## 资源预检经验（X1 → X2）

**不是 DA3 推理 OOM**：X1 在执行 DA3 前看到空闲显存约 7.9GiB，低于自设 15GiB 预检门槛，未 acquire、未 POST、没有模型失败日志。当时没有区分“ComfyUI GPU 常驻缓存”与“正在运行 GPU 任务”；不能从一次低空闲快照推断 DA3 Base 无法在 24GB 4090 上工作。

X2 确认主要占显存的是 ComfyUI 主进程，Hive 租约和 ComfyUI 队列均为空。受真实 Hive `gpu:0` 租约保护，并且只在 ComfyUI 完全空闲时通过其官方 `POST /free` 卸载缓存，空闲从约 7.9GiB → 17.3GiB → 22.3GiB；随后 Qwen 2.1 正常运行、回收结果、释放 Hive 租约。**不应杀 ComfyUI 进程或清理其他任务。**

此外 ChatGPT 经 DCR 直接执行时，当前 `pi-skill-run comfyui workflow.py run --execute` 会要求 `resource_identity.resolve_identity()` 获得真实 host 会话 ID。DCR 不是 Codex host，不能虚构 `CODEX_THREAD_ID`。X2 首次 runner 在真正 /prompt 前失败，随后通过原生 ComfyUI `/upload/image` + `/prompt`，加上真实 Hive GPU 租约、队列检查、history/receipt/SHA、终态 lease release 一次成功。具体证据：`../controlled-x2/README.md`。

**未来 DA3 门控建议**：获取或确认合法租约与独占条件 → 核对 ComfyUI 队列和真实进程归属 → 在安全空闲下卸载缓存 → 重看空闲显存 → 使用 DA3 Base 自身的真实单图资源条件，而不是无依据沿用 Qwen 的固定 15GiB 阈值 → 只运行一次 → 核实输出 → 释放租约并保存 SHA。若仍不足，记录真实阻塞；绝不能未经授权直接杀其他进程。当前未重新运行 DA3。
