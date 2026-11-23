# 《留一盏灯》复核｜证据核对

- 日期 2026-11-23。检查的 Canvas Lab checkout 为 `2182208886859de4c6f3734edc9c98e368c2db47`。只读核对配置、代码、历史记录和 Linear，未启动服务或生成媒体。
- 独立 Reviewer 通过 Codex 子 Agent 工具显式指定为 `gpt-6.2-astra`，使用空对话分叉，未显式覆盖推理强度。独立报告落盘后，由另一子 Agent 主审校核并裁决。两份答复分别保留于 [Astra 原报告](astra-review.md) 和 [主审裁决](lead-review.md)。
- 原剧本和 brief、Sol 最终用户可见答复，逐字提取自同一 Codex 会话 `01a2063b-52db-7662-9938-450ae958eb33` 中对应消息文本。两份文件的 SHA-256 见 [SHA256SUMS](SHA256SUMS)。Sol 草稿期的临时文件未用于冻结。
- [T2VA 工作流 registry](../../../comfyui-gateway/workflows/registry.json#L350) 将 prompt 和秒数分别绑定，任务类型为 T2VA，提供 seed 等参数，没有媒体绑定。以同一源文件中的 [Ref2VA](../../../comfyui-gateway/workflows/registry.json#L240) 和 [Frames](../../../comfyui-gateway/workflows/registry.json#L614) 为对照，分别有图/视频/音频参考槽，以及由 `frameMode` 选择的首帧、尾帧或首尾帧。这里只确认这些入口的静态接线。
- 用 Node 直接导入 [secondsToFrames17](../../../comfyui-gateway/src/bindings.js#L53) 并传入 24 fps，11、9、10 秒得到 277、226、243 帧。以 24 fps 直接计算，分别约 11.542、9.417、10.125 秒，原始拼接边界约 11.542、20.958 秒，合计 31.083 秒。若成片要求 11/20/30 秒整点，名义编辑段为 264、216、240 帧。以上为静态推算，成片剪点仍取决于观察到的表演和封装实测。
- 检查 registry 和两个生产 H3 模板 `h3-ref2va-drama(-vdn).json`，这些配置没有 AddGuide 绑定。[WAR-52 §13.3](../../planning/WAR-52/h3-continuity-contract-proposal-v0.md#133-war-33-能力核对与边界) 记录了同一能力边界。原生节点有历史指定帧锚定实测，[两种 seed 的独立图结果](../XIA-53-independent-guides/README.md#6-双-seed-完整结果seed34001-与-34002) 中平均 MAE 从狐狸 53.63 降到 5.88、双人对话 44.98 降到 4.09，均以 255 为满量程。报告未用此指标验收整段动作、对白或连续性，也未把锚定证据外推到本片。
- [导演阶段卡](../../planning/WAR-89/director-skill-v0-candidate/stages/shot-plan.md) 已要求观众可读判据、注意窗口、切点前后状态和未证项。[当前 Skill](../../../.agents/skills/canvas-video-director/SKILL.md) 允许整场候选一次预览。[WAR-122 交付记录](../WAR-122/README.md) 已保留跨剧本文本对照、正式入口样例与单个 Ref2VA 场景的两条视频证据。

## Linear 路由核对

| 工作 | 现有 Issue 与范围 |
|---|---|
| 按选定模式投影、核对引用和时码、计算帧数、记录支持落点 | [WAR-38](https://linear.app/xiangshushu/issue/WAR-38) Backlog。薄编译，复用现有 H3 Prompt 写作、优化器及工作流。基于现行 WAR-35/WAR-52 契约。 |
| 导演事实、可观察判据、状态版本及审批 | [WAR-35](https://linear.app/xiangshushu/issue/WAR-35) 已 Done，复用其公共 DirectorPlan。 [WAR-52](https://linear.app/xiangshushu/issue/WAR-52) 已 Done，范围为单次 H3 内的 Join/Guide/Dialogue 设计。 |
| 三次独立生成的边界、真实剪裁拼接和后期声底 | [WAR-40](https://linear.app/xiangshushu/issue/WAR-40) In Progress，分段生成、裁剪与组合原任务。此片为候选场景，现行基准保持独立。 |
| 单次直出 Reference / AddGuide 试验与成片评判 | [WAR-53](https://linear.app/xiangshushu/issue/WAR-53) In Progress，[WAR-54](https://linear.app/xiangshushu/issue/WAR-54) Backlog。两者现行主线都是单次 H3 多镜头，不承接三条视频的拼接。 |
| 多 Take 审核、比较、锁定与来源留存 | [WAR-43](https://linear.app/xiangshushu/issue/WAR-43) Backlog。首版边界为受证据支持的重生成和比较，单镜头局部重生/拼接有独立前提。 |
| 生产接入与策略 | [WAR-42](https://linear.app/xiangshushu/issue/WAR-42) 是 Canvas 接入入口。[WAR-41](https://linear.app/xiangshushu/issue/WAR-41) 是后续有对照数据才考虑启动的策略候选。 |

WAR-38 相关关系和表述同时包含历史先决项与 11 月 14 日现行交接，开工前应复核接口依赖。本次读取 WAR-38 当前正文、关系与最近讨论（评论列表为空），并直接读取各关联任务现行正文。此处为只读映射，Linear 的内容、状态和关系没有改动。
