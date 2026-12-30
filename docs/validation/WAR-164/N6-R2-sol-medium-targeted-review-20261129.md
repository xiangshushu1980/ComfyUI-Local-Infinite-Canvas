# WAR-164 · N6-R2 Sol Medium 定向复核收录

2026-11-29，Eric Codex CLI 0.171.0，gpt-6.2-sol / medium，read-only 独立临时会话。用户同意按建议执行定向复核；当前ChatGPT仅发起、取得结论、持久化与同步。实际exit=0、turn.completed。正式隔离人工切换Ready（待用户批准），恢复WAR-159 I4d至新版Gate Ready；P1=0/P2=0/P3=2，原两项P2限定关闭，原P3暂缓。真实H3首次生成另授权，实际用户操作/CPU新证据与新版Gate未完成。未切换、未启动服务、未提交、未修改产品源码。N5/R1实验根不得当作正式故事。报告中的外部模型零调用指本次审阅者未额外调用模型，并非本次Sol推理为零。

证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N6-R2；原始报告 SHA256 3d4926689cc50153da79753b3af5fa1263f5ce47f0d60fbda6d32894412108ff；六文件manifest SHA256 245c1d262c29ecf11fe4063c186c91829611d9d8577ec84176f48caa8f757574。完整原始审阅如下，保持原文与引用不变。

---

## WAR-164 N6-R2 独立复核

| 决策 | 结论 |
|---|---|
| **正式隔离人工切换** | **Ready，待用户批准。** 可用独立发布产物和干净工作根承接正式人工创作。首次真实 H3 执行仍需单独授权和现场验收。 |
| **恢复 WAR-159 I4d** | **Ready，可推进至新版 Gate 待用户决定。** 先在新故事建立 CPU 基线，再由用户在 Chrome 提交 S2 修订。到达新版 Gate 无需真实 H3。 |

**P1＝0，P2＝0，P3＝2。** 原两项 P2 在本轮限定范围内关闭。原 P3 继续延后：启动器须显式指定含 `integer-canvas.html` 的构建目录，Story 创建丢响应后须先查项目索引再决定是否重试。

### 原两项 P2

- **P2-1 关闭：单次原始 slot 2 焦距修订与新版 Handoff 已接通。** 浏览器提交受 enrollment、Origin 和已确认画布约束，服务端同时核对 Scene Plan 与 Shot 的 CAS，验证原 48mm Blocking 基线后才提交。第三轮 Chrome 实际提交 48→44mm；冻结库独立读回 `SC1 V4→V7`、`S1 V5`、`S2 V6→V8`，SEG 无版本，任务、Attempt 和审批均为零。三轮分别保留空 SEG 断言、按钮缺失和提交后并行读冲突。重启后顺序读回及 operator staging **15/15**，未重复提交。我另比较了两份 Handoff 的字节，Plan 仅变更修订 ID 和 S2 焦距，提示词仅变更对应焦距，脚本及三张参考图一致，原目录仍可读。这个合同只覆盖原始两镜 Plan 的首次 slot 2 局部焦距编辑。I4d 仍须实做 S1 证据复用、S2 新 CPU 证据及 CameraPair；离线 Compiler 消费精确新版 Handoff 和固定依赖，须等新版 Gate 成立后执行。 [浏览器 CAS 与修订](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/server/integer-product.ts:335) · [Handoff staging](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-service/professional-compiler.ts:82) · [S1 复用约束](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-domain/integer-revision-store.ts:111) · [Compiler 输入校验](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-service/integer-offline-compiler.ts:39) · [原始读回](/home/sean/.local/share/canvas-lab-validation/WAR-164/N6-R1a/readback-stage.json)
- **P2-2 关闭：真实 Native 产品入口与底层调用链已接通。** `nativeRealPins` 按 Story 显式启用，与受控 `nativePins` 互斥。`/integer/operator/native` 要求 operator 凭据及注册 scope，拒绝浏览器 Origin。`grant_real_lease` 从已核对 manifest 派生 `canvas-lab/<backend namespace>/ST<n>/T<n>`，从 Hive 读回 `gpu:0`、owner 和期限，领域层再次验证。`dispatch` 在 claim 和 send 前复核当前 Gate、工作流授权、单次不可重试批次、有效租约、共享后端及固定 Compiler 依赖。持久化 send fence 后才启动固定 Python worker，worker 核对 pins、租约和队列，写入发送证据后只 POST 一次。沿这条路径未发现会必然阻断有效真实任务或 worker 启动的源码条件。**37/37** 覆盖三种配置、角色、scope、无任务拒绝及租约校验。实际 Hive 查询仅验证不存在租约的拒绝行为，正向来自 occupancy fixture，库内真实 grant、Attempt、外部 ID 均为零。真实 worker、供应方终态及新 Take 选用待单独验收。 [配置分流](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-service/integer-service.ts:79) · [operator 路由](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/server/integer-product.ts:390) · [发送前授权](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-domain/integer-authorized-store.ts:214) · [真实 worker](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/director-contract/integer_native_h3.py:37) · [单次 POST](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/director-contract/native_h3.py:112) · [原始验收](/home/sean/.local/share/canvas-lab-validation/WAR-164/N6-R1b/native-product-live.json)

**浏览器关闭后的恢复。** 产品启动先对账本地 sidecar，未结算的 `intent/running` 转为 `unknown`。操作者可凭 scope 和 Attempt ID 调用 `poll`，无需 SSE、浏览器连接或浏览器 target。未争议的 `unknown` 有持久 `send.json` 才能启动 history recovery，worker 锁拒绝并行恢复，history 路径只查回执。工作区写入 fence 或运行中的画布写入会暂拒 `poll`。若只有 started 证据而无 `send.json`，应保留原证据并人工对账。一次 HTTP 错误或断线不足以判断是否已发出。 [启动与停机](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/server/integer-product.ts:520) · [恢复状态校验](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-domain/integer-workspace-authority.ts:257) · [回执恢复](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-domain/integer-external-store.ts:175)

### 用户批准后的最小切换

1. **准备发布产物和私有工作根。** 从已核对的累计工作树构建 Agent 和独立整数 Web 目录，冻结产物摘要。保留 Agent 相对路径所需的编译器、worker 和 schema。WSL 使用 Node 24、两套不同的 `127.0.0.1` Web/API 端口、独立 HOME 和 Chrome profile。新根下建空 `ws`、`backend`，同根放绝对路径的 `product.json`，使用 `integer-product-service/1`。配置和独立生成的 operator、owner、reviewer、browser 凭据设为 `0600`，浏览器只接收 browser 凭据。I4d 配置 `reviewerEnabled=true`，首轮可用角色 HTTP 或正式 MCP，保持 `agentEnabled=false`。 [启动器](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/server/integer-product-launch.ts:9) · [配置与凭据约束](/home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128/infinite-canvas/canvas-agent/src/director-service/integer-service.ts:31)

   ```bash
   node "$AGENT/dist/index.js" integer init "$PRODUCT_CONFIG"
   node "$AGENT/dist/index.js" integer launch "$PRODUCT_CONFIG" "$INTEGER_WEB_BUILD" --initialize-empty
   ```

   用独立 profile 打开输出 URL，检查 `/health`、项目 scope 和实际画布读回。重启复用同一根、origin 和 profile，省略 `init` 和 `--initialize-empty`。有限试用使用另一套试用根，可先用默认禁外发模式。
2. **新建正式《等一下》。** 按实际分配的 namespace、ST/C 配置专业项，绑定只读 I4c Blocking 来源和经核验的 pins，`handoffRoot` 指向新根的 `ws/stories/ST<n>`。用新 Plan 的规范字节准备基准 Handoff。N5 和 R1 测试根保留为证据。旧 R2 视频可作为标明来源的普通参考，原 Take 与选片历史在 I4c 只读查看。用户确认焦距后亲自提交，操作者按序准备 S2 新 CPU 证据和新版 Handoff，停在新版 Gate 待用户决定。需启用 H3 时，为这个干净 Story 配置 `nativeRealPins`，在另获授权后按 Hive 流程取得精确 owner 的租约，确认终态后再释放。 [新故事接续](/home/sean/projects/canvas-lab/docs/validation/WAR-164/N5a-wait-fresh-integer-story-20261128.md) · [专业准备](/home/sean/projects/canvas-lab/docs/validation/WAR-164/N5b1-fresh-story-cpu-offline-compiler-20261128.md) · [I4d 验收](/home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127/docs/validation/WAR-159/I4a-user-acceptance-plan-and-audit-20261127.md:19)
3. **回滚入口。** 停止整数 Launcher 并等待 drain，保留新数据根、分配器、profile 和执行证据，切回原入口及原 profile。新旧短 ID 各自在所属 Workspace 解释，数据库各自保留。 [D2 切换契约](/home/sean/projects/canvas-lab/docs/planning/WAR-164/D2-integer-identity-contract-and-plan-20261128.md:36)

**核验范围。** 实施树 HEAD `1af62f7281e4` 加累计未提交内容。按指定顺序叠加 **17** 份增量清单，核对 **4166** 个普通文件和 **3** 个 symlink，Git 可见路径双向无差集。两轮补丁由冻结 before 在内存重建，**7＋2 次文件修改、8 个独立路径**匹配。**53＋23** 个冻结证据文件的字节数与 SHA-256、**8/8** 个冻结 SQLite 的只读完整性及外键检查通过。本轮未启动服务、重跑测试、读取凭据内容、调用外部模型或执行资源操作。正式切换和新版 Gate 仍由用户批准。 [累计源码基线](/home/sean/.local/share/canvas-lab-validation/WAR-164/N3c-3/cumulative-source-manifest.json) · [R1a 证据清单](/home/sean/.local/share/canvas-lab-validation/WAR-164/N6-R1a/evidence-manifest.json) · [R1b 证据清单](/home/sean/.local/share/canvas-lab-validation/WAR-164/N6-R1b/evidence-manifest.json)
