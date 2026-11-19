# Canvas Lab 实验编号区 v2｜001–006 单标题卡改造（2026-11-19）

**结果**：当前共用画布 `BjDW-xgNb_3E5WpH1QZj3` 已从“两张 TXT（数字卡+标题卡）”调整为“每组一张合并的原生 TXT 标题卡”，**53→47 节点**。用户要求可直接查看实际效果；编号 **001–006** 不变，后续 **007**。

## 本轮确实操作的内容

- 对六张已有 `canvas-lab-experiment-heading-001` 至 `-006` 执行 `update_node`：标题和文本正文将固定三位数字纳入首行，例如 `006 · WAR-96｜X2 布局受控 Qwen`，下行保留简要内容；统一字体大小 **32px**。
- 把这些标题卡移动到对应旧数字卡位置，并将原宽度增加 255px，视觉上占据原来两张卡的组合空间；高度 190px。
- 仅对六张 `canvas-lab-experiment-number-001` 至 `-006` 执行 `delete_node`。它们都是本项目之前添加的、`metadata.experimentSequenceNo` 与 v1 registry 一致且正文只有 `001` 至 `006` 的独立数字卡。**不是删除任意既有图片或历史审阅卡。**
- 原有其它 **41 个节点**（包括实验图片、记录卡、Director 节点）未变，连接/画布视角未变；使用正式 Canvas Agent `canvas_apply_ops` **一次批量 12 项操作**，随后 `canvas_get_state` 回读验证。
- 不修改任何 Canvas 插件、应用生产源码、Hive/ComfyUI 工作流或 GPU 状态。未触发生成。

## 数字与显示的区别

- **编号身份**属于“一个实验”，不是图片/节点本身的编号。当前在同一共用画布中唯一：001–006，`nextSequence=7`。可以用“006 的钥匙”指定 X2 的完整实验组。
- 由 `experiment-number-registry-v2.json` 作为**当前可操作的编号入口**；v1 登记 `experiment-number-registry-v1.json` 继续保留历史（其中数字卡 ID 已被删除，不能再当当前节点调用）。v2 每组的 `headingNodeId` 指向现存标题卡，`memberNodeIds` 指向所有实验内容节点。
- Markdown、SVG、HTML 等插件在用户浏览器能手动创建；但当前 Canvas Agent 的 `nodeTypeSchema` 不支持以 `markdown:doc` 作为 `add_node` 类型。为避免把未验证能力当成果，本轮正式采用原生 TXT 单卡（实际可检查），并非 Markdown 节点。未来插件写入接口通过验证时可升级排版，但编号身份不变。

## 可复核记录与回退

- `pre-title-nodes.json`：变更前 12 张编号/标题节点的**完整原始对象**、无关节点 ID 列表及规范化 SHA、连接和视角（可回退的原数据）。
- `change-intent.json`：实际发给 Canvas Agent 的 6 项 `update_node` + 6 项 `delete_node`。
- `post-verification.json`：Canvas 回读的节点数、无关节点与连接/视角完整性、现存标题 ID；已验证。
- `apply_single_heading.py`：一次性防重入脚本（输出已存在则拒绝再次写入）。不是新增生产 Skill。
- 回退如需进行，应先核对当前画布、保存当时状态，再把上述原始节点按原 ID 恢复；本轮未回退。**未单独通过浏览器截图验证字号排版像素**，可由用户在 Canvas Lab 现场审阅。

**结论**：六组实验原位更新完成，Canvas API 回读通过。仅是展示层更改，不改变 WAR-96 的任何生成/一致性研究结论或验收状态。
