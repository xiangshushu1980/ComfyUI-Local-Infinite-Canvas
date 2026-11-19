# WAR-96 · 013｜实时发布与 Blender 跨会话重开验证

013 是流程验证而非新的单图生成样本。所有 Qwen 图像、DA3 depth/confidence/GLB **按字节复用冻结的 011 客厅样本**；没有新 Qwen/DA3/GPU 调用。
S4 初始 Blender 将在新进程生成和保存后立即发布；S5 在独立 Blender MCP 会话重开该 .blend，单独移动遥控器后发布；S6 再审计。
来源见 source-manifest.json。每个阶段的独立发布 intent/receipt、UTC/wallMs 和 Blender 审计证据不得覆盖。图像的遥控器/杂志遮挡关系冲突沿用 011，不能称图像合规恢复。
本实验属于研究操作，不能代表完整 mesh Blocking、米制配准、正式导演批准或浏览器像素通过。

## 2026-11-19｜013 实测结果（S4/S5 真分阶段执行）

**输入边界**：本轮不是新的 Qwen/DA3 推理样本；原封复用 011 Qwen 原图和 DA3 depth/confidence/GLB，source-manifest.json 含原文件 SHA。013 的 Blender 和 Canvas 是新执行。011 遥控器/杂志遮挡次序冲突原样保留；几何尺寸和姿态仍是 Agent 假设。

| 阶段 | 真实执行时间（UTC）与发布 | 结果 |
| --- | --- | --- |
| S0–S1 replay | 14:59:45 init 发布；没有新 Qwen 调用 | API 回读 PASS，150 节点 |
| S2 replay | 14:59:55 da3 发布；没有新 DA3 调用 | API 回读 PASS，152 节点 |
| S4 initial | Blender 15:00:08.503–15:00:09.818，1315ms；15:00:23.261 开始发布 | initial.blend + 四视；157 节点 |
| S5 moved | 独立 Blender MCP 重开 15:00:34.306–15:00:35.241，935ms；15:00:46.183 开始发布 | tv_remote 移动，magazine/bowl 不变；161 节点 |
| S6 proxy review | AABB/接触代理 146 采样点、0 issue；15:01:15 review 发布 | LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT；162 节点 |

### 判定与证据

- S4/S5 **阶段结束后即发布**已实测：从 Blender 阶段结束到正式 Canvas API 调用开始，约 13.44 秒/10.94 秒；发布 API 墙钟 356ms/159ms。这包含 ChatGPT/DCR 人工调度，不是自动端到端编排延迟。
- **跨会话持久化 PASS**：blender_run/13_initial.blend，SHA256 90e6250637410549677b036de1ac7704cb85171ff8ebf4bdf2d241cc8b7c1390；新 Blender MCP 会话实际重新加载，核对 26 个可编辑集合对象和原关键道具矩阵，然后只改变遥控器；保存 blender_run/13_moved.blend，SHA256 2a64b9db23e31d0e40adeb01e300dcc5ca341f0ae1187cdba0377a0e94062a68。reopen-audit.json / prop-motion-audit.json 可回查。
- Canvas 5 次正式 API 发布及完整历史节点/连线保护回读，146→150→152→157→161→162；实验注册表下一号 014。每阶段 canvas-*-intent.json / receipt.json 和 stage-events.jsonl 保存真实 UTC、耗时与节点身份。
- S3 语义 proposal 是随 S4 初版一起发布，**未独立实时发布**；S0–S2 的模型输出是复用 011，不能称为 013 实时生成。
- **浏览器像素审阅 UNKNOWN**：独立无头 Chromium 尝试未得到可核实截图；正式 API 回读不能替代实际浏览器显示确认。browser-013/ 若有诊断日志属于未验收证据。
- 米制配准、隐藏面、人物 full-mesh Blocking、摄影机轨迹与导演批准仍未通过；未修改生产代码、GPU/H3、共享 Blender/Canvas 配置或已有 001–012 节点。
- 操作手册继续保留 v0.2 研究候选，先收集本次经验再确定 v0.3。原始图片、GLB 与 .blend 仍只保存在 Eric，Git 文本提交不等于异机媒体备份。

下一轮应优先完成真实浏览器像素、S3 单独当场发布，以及人物/摄影机可行路径测试。

## 2026-11-20｜规范 Origin 的独立浏览器画面补验

之前的 S7 Pixel UNKNOWN 已有补证：使用 Windows Chrome 的正式 canvas.localhost 项目地址，在 014 发布前真实截图并检查到 **162 节点**，013 主 Markdown、Qwen 原图、DA3 相对深度及 Blender 初始/移动画面均可见。冻结截图位于 browser-013/canvas-canonical-013-actual.png，SHA-256 1a7676235d3ea7f28a13b82767d2d3252f4ccbe30e74c87328946434b250ccb4；审核摘要见 browser-pixel-013-verification.json。

仅将 **013 可见区域浏览器像素展示**从 UNKNOWN 更新为 PASS；不代表全画布滚动、完整交互、场景几何准确性或导演批准。014 后另发现同项目多客户端状态可能分叉，见 014/browser-observation-014.json 和 lessons L016；不要用旧浏览器窗口证明当前最新状态。
