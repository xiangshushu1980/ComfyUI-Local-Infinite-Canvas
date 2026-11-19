# WAR-96｜014 S3 独立发布验证（餐厅）

复用 **012** 的 Qwen 原图与 DA3 结果；013 未覆盖，014 没有新 Qwen/DA3/H3 调用。
目标：在 S3 语义提案完成时独立发布“可见关系／Agent 假设／来源”，然后运行 S4/S5 Blender 并分别发布。
重点：餐椅像素仅能确认三把，第四把属于 **C+A**，不是从图像恢复。
证据：source-manifest.json、stage-events.jsonl、canvas-*-receipt.json 和 blender_run/，实验不等于导演批准。

## 2026-11-20｜014 实测结果

**来源范围**：复用 012 餐厅冻结原图和 DA3 结果，014 没有执行新的 Qwen/DA3 推理。原图只能确认三把椅子；第四把 chair_right_far 是 C（剧情要求）+ A（Agent 空间假设），不是图像恢复。所有白模绝对尺度仍是 A 假设。

| 阶段 | 实测证据与时间（UTC） | 结果 |
| --- | --- | --- |
| S0–S1 | 发布 16:24:56.298–16:24:56.399 | 166 节点；复用 012 Qwen |
| S2 | 发布 16:24:56.587–16:24:56.719 | 168 节点；复用 012 DA3 |
| **S3 独立发布** | 语义复核 16:25:07.258–07.260；发布 16:25:07.269–07.302 | **169 节点，S4 开始前即发布**，可见三椅 O+A、补建一椅 C+A |
| S4 Blender 初版 | 建模 16:25:31.946–33.067，1,122ms；发布完成 16:25:46.575 | 初版 .blend、4 Workbench 视图；173 节点 |
| S5 Blender 跨会话修改 | 成功执行 16:26:55.270–56.170，900ms；发布完成 16:27:22.653 | 仅移动 napkin，plate/glass/fork 保持不变；177 节点 |
| S6/S7 | AABB/支撑 146 点，无代理冲突；最终发布 16:27:23.227 | **LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT**；178 节点 |

### 保留的一次失败与修复

S5 首次尝试失败：复用的 resume_014_moved.py 在真正移动前仍保留实验编号 013 的断言。原错误证据单独保存为 blender-mcp-session-moved-attempt1-failed.json（SHA-256 d5b57b6f4ab6f349a43ee3c5fcd95581cd303a0cca9d9f23e89968c298aff5ff）。确认没有移动版输出后，只修复断言为 014，并通过独立 Blender MCP 会话重新加载初始 .blend 完成 S5；错误没有被覆盖或当作第一次通过。

- 初版：blender_run/14_initial.blend，SHA-256 209558924e7b380ec2e99b36dd1c152588b145d1268fe47f4f1e87ca9c9258ef。
- 移动版：blender_run/14_moved.blend，SHA-256 000dbe3c9ec5bb0ce9760b4cae8a89f8948a22c24e00bc0278b721166f44a199。
- 回归依据：blender_run/reopen-audit.json、prop-motion-audit.json、两次 MCP session receipt、stage-events.jsonl。
- Canvas 五类阶段共 **六次正式 API 发布**，旧节点/连线的回读保护通过；013 与先前实验未被重写，编号注册表已推进到 **015**。

### 实际浏览器审阅与多客户端分叉

已在 Windows 的正式 canvas.localhost 入口取得独立像素证据：

- 正确接收 014 的 Canvas 独立窗口（PWA）**178 个节点**，实际可见 014 主 Markdown、输入图、S3 来源解释以及 Blender 初始/移动图；browser-014/canonical-pwa-after014.png，SHA-256 7e66e0dee0c73352f3635cb5b0f28fc3d3a180082302408be37909a2ca4c9438。
- 同一个 canvas.localhost 项目的另一个 Chrome 窗口仍显示 **162 节点且无 014**；browser-014/after014-window-1.png。两个窗口各自拥有真实 Canvas Agent 客户端，同项目但内存状态不同。canvas-multiclient-divergence.json 记录目标客户端 178 节点／83 连线与旧客户端 162 节点／75 连线。
- **浏览器可见性对正确窗口 PASS，跨客户端一致性 FAIL/UNRESOLVED**。不能把 API PASS、正确窗口像素 PASS 解释为所有用户窗口已同步。暂不刷新或编辑较旧的 162 节点窗口，以免发生旧状态覆盖；下一步必须解决目标客户端绑定、同 Origin 多窗口同步和可靠持久化。
- browser-observation-014.json 保存两份截图 SHA、审核范围和限制。所有浏览器截图只是可见区域；未进行全页滚动、完整用户导演交互或像素级三维几何配准。

不修改生产代码／共享 Agent 配置、不运行 H3。操作手册继续为 **v0.2 研究级候选**；人物真实 full-mesh Blocking、摄影机轨迹与绝对米制恢复仍 UNKNOWN，不能宣称 DIRECTOR_APPROVED。

**跨客户端一致性工程跟进**：Linear WAR-98（Canvas Lab Rebuild），本研究保持原始复现、客户端比对和画面证据；修复与生产代码回归不在 WAR-96 执行。
