### 24.4 方法结论、后续分叉与已知边界

- V0 改黄昏、V2 换花表明 H3 确实能进行较明确的视频语义编辑；V4 B 进一步表明明确对象改动比泛泛真实化更容易触发**屋顶可见表面外观变化**，但**即使明确指出并说明目标，也未能修复这块巨大的高斯透明白斑**。因此不能简单说“只要指出瑕疵位置便可修复”。
- 单靠提示词和当前 Ref2VA 视频条件，在这个实际输入上尚未证明能补出被高斯光斑遮住的真实材质和遮挡边界。不能用 V4 A/B 一次同 seed 失败推导所有 H3 编辑都无法修复此类问题，更不能认为本机 GS 原始几何已被修改。
- 下一步更有信息增益的是**一张确实已经修好屋檐/树木的干净目标关键帧**（可能需要局部 Qwen Edit 或受控绘制），Video1 保持时间/空间、Picture1 提供具体新外观，再做一次受控的 video editing + reference generation；或研究局部/时间 Mask、SAM 跟踪/上游清理以避免未经控制的全画幅重绘。此阶段不再反复堆“真实、自然、补全”同义词，也不恢复复杂人物/风水动态实验。
- 发布：2026-11-22 当前 Canvas Agent 报告 hasCanvas=false / clients=0，未在未连接的项目上尝试写入。待目标画布 xLMUasAgHWezkFDYIm0_2 重新连接时，执行独立幂等发布脚本 run_V4_close_splat_20261122/publish_canvas.py；四视频+三联+ROI 均已在 Eric 备妥，不能声称画布节点已添加。若用户随后打开，按脚本先校验 projectId 并只加缺失节点。
- 实验权威明细与可复现输入：docs/validation/WAR-108/run_V4_close_splat_20261122/README.md 及 A_generic、B_explicit 子目录的 Prompt/Workflow/Request/History/Outcome/SHA、Hive 租约回执；原始大视频放在 Eric 的 I 盘及 ComfyUI/output，不提交二进制模型或原帧到 Git。

