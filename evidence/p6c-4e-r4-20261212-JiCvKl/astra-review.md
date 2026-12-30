# WAR-169 · C4e-R4 独立定向最终审阅

| 项目 | 审阅对象 |
|---|---|
| 固定候选 | `fce0e36b2ff8463a31c8cac5d6ce1d84280c3a26` |
| 原审 C4 | `727b0a2c31f06108bc066165bbbe5602d400670b` |
| 已接受 C3 | `d7213856e2c629769d042c7d01cc6cd39e2137f4` |
| 原审缺陷 | P0 × 0，P1 × 6，P2 × 4，共 10 项 |
| 审阅方式 | 仅使用提供的补丁、候选源码、测试源码和实施报告，独立静态推演 |
| 原问题处置 | **FIXED × 6，PARTIAL × 4，OPEN × 0** |
| 本次未解决的已确认缺陷 | **P0 × 0，P1 × 4，P2 × 4，共 8 项** |

**当前候选仍需定向修订，建议暂缓合入。**

R1–R3 已经消除了原审的大部分直接反例。专用 redo 提交、执行身份传递、逐步派发检查、只读候选探测隔离等设计方向均值得保留。

剩余问题中，最重要的是恢复记录仍能接受破坏会话历史的有效 JSON、资源 gate 对部分已观察到的加载状态矛盾仍可能执行卸载、首次 D7 初始化可能持久化错误的主会话绑定，以及正式执行前的确定性拒绝仍可能将 Coordinator 置于无法继续派发的故障状态。

以下判断均为静态审阅结论。我没有执行命令、测试、工具或网络请求，也没有读取提供材料以外的文件。实施报告中的 PASS 和复现结果仅作为辅助证据。

---

# 一、原审十项逐项处置

| 原 ID | 处置 | 独立审阅结论 |
|---|---|---|
| P1-1 | **PARTIAL** | 普通发送及编辑发送均已携带捕获的 Run ID，旧页面直接发送已被阻断。Workbench 两个 Store 的刷新顺序仍允许新 Run 配旧聊天内容发送。 |
| P1-2 | **PARTIAL** | 正常提交、CAS 冲突、写入中断及合法 journal 恢复有明确保护。语义损坏但结构合法的 journal 仍可能被接受并清除。 |
| P1-3 | **PARTIAL** | 最终 cold-load 和 Responses profile 检查已修复。加载成功回执后的矛盾健康样本及驻留模型重新加载前的归属处理仍有缺口。 |
| P1-4 | **FIXED** | 成功 HTTP 的 SSE MIME/body 强制检查，以及原审已知的矛盾 completed 回执均有直接保护。SDK 多步工具和真实超时仍存在未充分验证的边界。 |
| P1-5 | **PARTIAL** | 正式选择、owner preflight、任务冻结参数、Host 准入和派发复查均已接入身份。首次 D7 初始化仍可丢失期望身份，另有正式任务失败语义问题。 |
| P1-6 | **FIXED** | 显式替换完整传递目标身份，最终重新解析及存储队列内 channels CAS 共同覆盖原反例。 |
| P2-1 | **FIXED** | 已知 SIWC bridge 路径、空查询、空 fragment、尾斜杠及兼容 loopback 前缀已基本收敛。 |
| P2-2 | **FIXED** | Node reset 区分历史绑定与新继承绑定，并纳入专用可恢复提交。 |
| P2-3 | **FIXED** | 初次 503、idle/disabled 后失败和 resident 后失败均不会再被原提前返回隐藏。另有异常成功 DTO 的新增边界。 |
| P2-4 | **FIXED** | 远程候选独立启动，本地只读证明有整体预算，晚到的候选检查不直接修改租约故障状态。 |

这里的 PARTIAL 表示原问题所涉及的安全或一致性目标仍有具体反例。各项遗留问题在下文只计一次。

## 1. P1-1　普通聊天会话代次

**代码链路**

- `agent-chat.tsx` — `send`、`submitEdit`
- `node-talk-panel.tsx` — `send`
- `use-professional-agent-store.ts` — `sendProfessionalMessage`
- `models/director-text.ts` — `professionalChatRequest`、`chat`、`submit`、`start`

现有修复确实覆盖以下顺序：

1. 页面显示 Run A。
2. 另一客户端将其替换为 Run B。
3. 页面仍使用 A 调用发送。
4. 客户端 Store 已更新时，本地检查拒绝。
5. 客户端 Store 尚未更新时，HTTP 请求仍携 A，服务端拒绝。
6. 若替换发生在 `flush()` 或 `chat()` 的异步读取期间，排队后的 `start()` 仍有旧 Run 检查。

HTTP 缺少 `expectedRunId` 也已被 schema 拒绝。可信进程内的兼容入口没有绕开 HTTP schema。

但 `refreshProfessionalAgents()` 先发布新 Run，随后才刷新聊天归档，因此仍存在下文 **F5** 的跨模块显示代次问题。

## 2. P1-2　会话替换持久化提交

**代码链路**

`manageInternal` / `spawnInternal(reset)` → `commitReplacement` → `FsStorage.replaceProfessionalConversation` → `persistProfessionalReplacementJournal` → `applyProfessionalReplacement` → `clearProfessionalReplacement`

正常路径的修复充分覆盖了原审的两个写入顺序问题：

- 主聊天 CAS 冲突发生在 journal 提交前。
- 关联 Run 保存中断及新主 Run 保存中断发生在 journal 提交后，可以使用同一组固定 ID 向前恢复。
- 失败后 `replacementUnconfirmed` 阻断后续 `read/list/commit`。
- 正常完成后才通知监听者。
- `stableRead` 使用 epoch 检测跨越提交的单次读取。
- 恢复使用 `rawRead`，没有在当前提交中等待自身读屏障。

不过恢复记录的解析规则允许缺失必要历史对和损坏的 Run 身份。该问题直接影响原审要求的历史保留，见 **F1**。

## 3. P1-3　最终 loaded 状态及归属

**代码链路**

`strata-real-io.ts::assertProfile/load` → `strata-lifecycle.ts::executeRun/dispatch/clean` → `strata-lease-protocol.ts::fenceAndConfirm`

下列直接反例已经处理：

- 推理前从 `true` 翻转至 `false`，最终 profile 拒绝。
- 冷加载前从 `false` 翻转至 `true`，不发送 `/load`。
- 第二次工具推理再次执行完整派发检查。
- `StrataLoadNotDispatched` 将明确未进入 transport 的失败与 ACK 不确定分开。
- 已进入 transport 的失败仍经过原有 FIFO 清理协议。

但 `/load` 成功回执后的 `loaded:false` 被普通 `paused()` 吸收，以及既存 `loadAttempted` 在驻留模型消失后继续有效，仍可能错误保留卸载权限。见 **F2**。

## 4. P1-4　成功 HTTP 及 SSE 终态

**代码链路**

`professionalProvider` → `strataResponsesFetch` → `normalizeStrataResponses` → `ToolLoopAgent` → `execute.generate`

以下原反例已可直接从源码排除：

- 200 缺失 MIME。
- 200 `text/plain`，包括参数中夹带 `text/event-stream`。
- 204 或缺少 body。
- 缺少终态的 EOF。
- 提前 `[DONE]`。
- 多终态和已解析的终态后续事件。
- `response.completed` 携带显式非 completed 的 `status`。
- completed 携带非空 `error` 或 `incomplete_details`。

非成功 HTTP 仍直接交给 SDK，401 分类没有因适配器改变而丢失。

此外，`generate()` 仍检查 `finishReason === "stop"`、非空文本、完整上下文及取消信号。历史省略 `status` 的 completed 回执保留兼容性。

**原审已知成功错误归档反例可以关闭。** 对 SDK 在更复杂的非成功工具流中的行为，见后文未证实风险。

## 5. P1-5　正式 Process 和 D7 执行身份

**代码链路**

`formal-models.ts` → `script-node.tsx` → `read-http.ts` → `runtime.ts` → `professional-text.ts` → `DirectorTextRuns.start/execute`

已确认有效的保护包括：

- 正式候选保留 64 位执行身份。
- 既有主会话必须满足 provider 和执行身份。
- 既有 Strata 主会话不能自动改选远程模型。
- 正式 Process 和 D7 start 在 prepare/import 前进行第一次检查。
- 实际 personal-local owner 路由在创建 Coordinator 任务前再次检查。
- Process 通过 `...params`，D7 通过显式字段，将冻结身份传到执行器。
- Host 对独立 task session 同样执行 `assertFormalMain`。
- 正式 SDK 每次发出请求前重查模型绑定、主绑定及密钥。
- 无身份的旧任务参数仍可解析。
- 没有重新引入旧的 stage 模型绑定体系。

但首次 T0 的普通主会话创建只传 `groupId/model`，丢失了已经验证的身份。另有正式任务确定性失败被当作不确定故障的问题。见 **F3、F4**。

## 6. P1-6　模型替换目标身份

**代码链路**

`ProfessionalModelPicker.change` → `manageProfessionalConversation` → `professionalManageRequest` → `resolveRoute` → `replaceProfessionalConversation`

分别考察三个漂移时间点：

| 配置变化时机 | 当前防护 |
|---|---|
| 候选读取后、请求抵达前 | `expectedExecutionIdentity` 与重新解析身份比较 |
| 第一次解析后、作品上下文准备期间 | `latest` 再次解析并检查 `fresh` 绑定 |
| 最后解析后、实际归档写入前 | 同一存储 commit 内比较 `expectedChannelsDigest` |

渠道记录摘要仅在内存中参与比较，没有被加入持久化 journal。

对于明确携带 selection 的替换，原审确认的身份漂移问题已关闭。初次 spawn 和内部旧调用方采用的不同兼容规则不改变该判断。

## 7. P2-1　SIWC 地址规范化

`professionalEndpoint` 已被注册表、健康检查和 provider 共同使用。

| 输入 | 当前行为 |
|---|---|
| `http://127.0.0.1:17390` | 规范化为 `/v1` |
| `/v1` | 接受 |
| `/v1/` | 规范化为 `/v1` |
| `/private` | 拒绝已知 bridge 的非标准路径 |
| `/v1?`、`/v1#` | 拒绝 |
| 其他合法回环端口的 `/compatible` | 保留前缀并追加 `/v1` |
| ChatGPT 配置指向 8082/8083 | 拒绝 |

`recoverSubscription()` 虽仍保留独立的 origin/path 限制，但其 route 已从统一注册表解析，原审给出的已知 bridge 地址集合现在一致。

旧 `/v1/` 身份可能需要显式重绑，这是已经披露的兼容代价，没有发现静默改写历史绑定的路径。

## 8. P2-2　独立 Node Talk 重置

`manageInternal()` 不再把旧 Node 的组和模型作为新建输入。

`spawnInternal()` 使用：

```ts
parent ?? reset ?? input
```

有主会话时核对当前父绑定，无主时核对原独立绑定。历史记录使用旧 `reset`，新 Run 使用重新解析的 route 和新 generation。

Node 请求还检查：

- 当前 Node 原始记录。
- 父 Run 及角色活动范围。
- 父聊天归档摘要。
- 新旧 Node 记录对。
- 最终渠道摘要。

原来的 Luna 独立 Node → Terra 主会话 → Node reset 反例已关闭。

直接重新 spawn 同一已有 Node 仍可能因绑定不同而拒绝，但当前 `ensureNodeTalk()` 会优先打开已有会话，显式 reset 已有正常恢复路径。无需将普通 spawn 改造成隐式模型切换。

## 9. P2-3　资源未知状态

`CanvasStrataStatus` 的提前返回现已要求 `!stale`，`stale` 对应 `query.isError`。`canReleaseStrata()` 同时拒绝 stale。

因此首次失败、缓存 idle 后失败、缓存 disabled 后失败、缓存 resident 后失败均可进入未知状态，并隐藏释放入口。

新增的 DTO 校验仍不完整，见 **F8**。

## 10. P2-4　只读候选探测隔离

`listProfessionalModelCandidates()` 现在先构造各自独立的异步工作，远程候选无需等待本地 `strataStatus`。

- 本地 attestation、status、health 共用 3.5 秒预算。
- 单次 health 请求及解析 body 受 2 秒预算限制。
- Workbench 和正式插件均合并调用方信号与自身 deadline。
- `inspectStatus()` 不调用 `markFault()`。
- `protocol.check()` 将信号传递给共同锁及 occupancy 查询。
- 控制性 acquire/load/release 没有被通用的提前返回 race 包装。

即使 `contract.identity()` 中部分系统调用在预算到期后继续完成，`assertProfile()` 返回前的信号检查仍会阻止继续执行后续资源探测。

当前材料支持关闭原反例。这里不推导所有底层同步调用都能严格在 3.5 秒内结束。

---

# 二、已确认且尚未解决的问题

## F1 · P1　语义损坏的 redo journal 可以通过恢复校验，造成历史丢失

**关联原项：P1-2**

**位置**

- `packages/server/src/storage/professional-replacement.ts` — `parseProfessionalReplacement`
- `packages/server/src/storage/fs-storage.ts` — `recoverProfessionalReplacement`、`applyProfessionalReplacement`
- `packages/server/src/models/professional-replacement.test.ts`

### 最小反例

使用已有替换故障 fixture，在 journal 已持久化、任何目标行尚未写入时中断。

正常 journal 包含：

1. 新历史主聊天。
2. 新稳定主聊天。
3. 历史主 Run。
4. 两条关联归档 Run。
5. 新稳定主 Run。

构造仍为合法 JSON 的损坏记录，只保留稳定主聊天及稳定主 Run 两条变更，其他字段和这两条记录的 `before/after` 完全不动。

当前解析器要求：

```ts
changes: z.array(change).min(2)
```

以及：

```ts
if(!chats.has(j.threadId) ||
   !runs.has(j.threadId) ||
   runs.get(j.threadId)!.before===null)
    throw ...
```

这份缩减后的 journal 满足全部条件。

历史配对循环只验证**已经出现**的历史记录，无法发现整个必要历史对都已消失。

随后：

1. `FsStorage.open()` 获得工作区锁。
2. `parseProfessionalReplacement()` 成功。
3. 两条稳定记录均匹配 `before`。
4. `applyProfessionalReplacement()` 覆盖原主聊天和 Run。
5. `clearProfessionalReplacement()` 删除 journal。

最终旧主聊天丢失，原关联会话仍保持活跃，恢复却返回成功。

另一个独立构造方式是保留完整 journal，仅删除新主 Run 的 `model`、`groupId`、`skillSha` 和 `modelBinding`。当前 Run 校验使用有限字段加 `.passthrough()`，同样允许这种损坏状态落盘。

### 严重性判断

这里确认的是恢复解析器对语义损坏记录的错误接受。正常原子 rename 和进程 SIGKILL 是否自然产生这种损坏，没有证据可以断言。

不过候选明确承诺 malformed journal 保留并拒绝开库，而实际恢复可能不可逆地移除原聊天。因此按 P1 处理。

### 最小修复

继续使用现有专用 journal：

- 给完整提交内容增加独立完整性摘要，覆盖变更集合及全部 after 内容。
- 区分主替换和 Node reset 的合法记录形态。
- 对已有有效主聊天要求恰好一组必要历史聊天及历史 Run。
- 验证新活动 Run 的必需身份、模型绑定、generation 和状态。
- 核对历史 Run 与原 Run 的身份关系、关联父指向及允许的记录变化范围。

不需要引入通用数据库事务或密钥签名系统。

### 回归测试

从真实生成的 journal 分别：

- 删除完整历史对。
- 删除一条关联归档 Run。
- 删除活动 Run 的模型身份。
- 替换历史 Run 的原 `runId`。
- 将关联父指向改成无关 UUID。

覆盖第 0 行和部分行已经应用的恢复点。均应拒绝开库，保留 journal，且不再改变任何磁盘目标记录。

---

## F2 · P1　加载成功后的相反健康证据仍可能触发未知模型卸载

**关联原项：P1-3**

**位置**

- `packages/server/src/models/strata-real-io.ts` — `io.load`
- `packages/server/src/models/strata-lifecycle.ts` — `executeRun`、`clean`
- `packages/server/src/models/strata-drain-barrier.ts` — `barrier`

### 反例 A：POST 已确认，但随后观察到模型未加载

目前真实 adapter 在进入 transport 后执行：

```ts
const x=await json(strata,"/load","POST",{},300_000,signal);
if(x?.status!=="loaded"||!(await health()).loaded)
    throw paused("Strata 加载未确认");
```

顺序如下：

1. 获得有效租约，最终 cold profile 为 `false`。
2. `/load` 返回 `{status:"loaded"}`。
3. 紧随其后的 `/health` 报告 `loaded:false`。
4. adapter 抛出普通 `MODEL_TASK_PAUSED`。
5. `executeRun()` 的 catch 只对 `StrataLoadNotDispatched` 做特殊处理。
6. `loadAttempted` 仍为 `true`，`quarantine` 仍为 `false`。
7. `finally` 进入 `clean()`。
8. `clean()` 的新健康样本为 `loaded:true`。
9. `quarantine || !loadAttempted` 为假，允许进入 `fenceAndConfirm()`。
10. FIFO barrier 可以发送真实 `/unload`。

关键是第 3 步已经取得成功加载之后的明确反向证据。它在 `executeRun()` 其他阶段会导致 quarantine，在 `io.load()` 中却只被当成普通加载失败。

### 反例 B：驻留模型已消失，旧 loadAttempted 仍赋予清理权限

1. 先前运行成功，`resident=true`，gate 留有租约及 `loadAttempted=true`。
2. 下一次运行观察到 `current.loaded=false`，进入重新加载路径。
3. 在再次调用 `io.load()` 之前，`waitMemory()`、GPU 检查或其他预检失败。
4. `loadAttempted` 仍沿用上一次运行的值。
5. 清理阶段重新观察到 `loaded:true`。
6. gate 仍可能依据先前那次加载尝试发送卸载。

这条反例甚至不需要本次进入 `/load` transport。

### 后果

两条路径均可能在已经观察到模型加载状态发生不符合预期的变化后继续执行卸载。

租约 ID 正确只能证明当前持有 Hive 租约，不能单独证明此时重新出现的模型来自本次加载行为。

### 最小修复

- `/load` 明确成功但随后观察到 `loaded:false` 时，传播专门的加载状态矛盾错误。
- gate 对 transport 内外出现的明确加载状态矛盾都执行 quarantine。
- 观察到原驻留模型消失时，立即撤销旧 `loadAttempted` 所代表的加载归属证据。
- 保留普通 transport 超时、ACK 丢失时现有的 FIFO drain 协议，不把它们统一改成未发送。

### 回归测试

分别覆盖：

- `/load` 成功 → health false → cleanup health true。
- resident → health false → memory 拒绝 → cleanup health true。
- resident → health false → GPU 检查失败 → cleanup health true。
- 正常 ACK 丢失且确实由本次加载成功的既有恢复用例。

前三者断言零 `/unload`、零 DELETE、保留租约并进入 faulted。最后一者保留已有安全清理行为。

---

## F3 · P1　首次 D7 T0 初始化重新解析模型时丢失冻结身份

**关联原项：P1-5**

**位置**

`packages/server/src/models/director-text.ts` — `start` 中的首次 T0 初始化，以及 `spawnInternal`

### 最小反例

没有 Script 主会话，正式 D7 任务冻结身份 A。

`start()` 最初执行：

```ts
const {route,apiKey}=await this.resolveRoute(
    role,
    {groupId,model,expectedExecutionIdentity:input.expectedExecutionIdentity},
    ...
);
```

此时身份 A 正确，现有主会话为空，`assertFormalMain()` 通过。

随后在 `identifyConfig()`、配置检查或存储读取期间，将同组同名渠道由 A 改为 B。

首次 T0 继续执行：

```ts
if(!(await this.storage.read<Run>("privateConfig",key(mainId)))?.value)
    await this.spawnInternal({projectId,role:"script",groupId,model});
```

这里没有携带先前冻结的身份。

`spawnInternal()` 随后执行：

```ts
const {route}=await this.resolveRoute(role,parent??reset??input);
```

从当前配置重新解析到 B，并创建新的普通主聊天及主 Run，绑定 B。

之后 stage Run 仍使用最初的 A。正式 SDK 派发检查能够拒绝 A/B 不一致，但此时普通主会话已经以 B 创建并持久化。

### 后果

- 用户提交的任务以身份 A 获得批准。
- 系统实际建立了身份 B 的普通 Script 主会话。
- 正式模型请求可能被后续保护成功拦截。
- 新建的持久主会话仍保留 B，后续普通交互可能使用用户没有选择过的目标配置。

这属于修复后仍存在的实际新增正式业务副作用，不能用最终零模型请求消除。

### 最小修复

首次 D7 自动初始化明确继承已经通过检查的身份。

可在内部 `spawnInternal` 增加受信任的期望 route/identity 参数，或为该创建路径传入冻结的 `professionalExecutionIdentity(route)`，再使用同一解析规则。

需要保证初始化产生的 Run 绑定与当前正式任务绑定一致，发现漂移时在第一条主会话写入前拒绝。

无需为 D7 增加独立模型绑定架构。

### 回归测试

针对无主会话的真实 stage host fixture：

1. 让正式 owner preflight 和 `start()` 首次解析 A 成功。
2. 在首次 T0 自动 spawn 前改变渠道为 B。
3. 保持 group/model 不变。
4. 验证没有创建 B 的主 Run 或主聊天。
5. 验证零模型请求，任务进入确定性失败，后续显式新任务可正常执行。

当前新增 `script-stage-host.test.ts` 主要覆盖错误 identity 和已存在主绑定漂移，无法覆盖这个交错点。

---

## F4 · P1　正式任务在明确未发送时可能进入 Coordinator 全局故障

**性质：正式身份修复未覆盖的失败语义**

**位置**

- `packages/ai-director/src/director-service/professional-text.ts` — `nativeTextExecutor`
- `packages/ai-director/src/director-service/runtime.ts` — `step`、`kick`
- `packages/server/src/models/director-text.ts` — `validateFormalSelection`、`manageInternal`

### 最小反例

使用已有 Luna 主会话。

1. 正式 `script/process` 或 `professional-text/start` 完成 owner preflight，确认 Luna。
2. 在 Coordinator 尚未获取 native prior 之前，另一项已完成空闲检查的模型替换提交，将主模型改为 Terra。
3. Coordinator 完成 `claim()` 和 `beginSend()`。
4. `nativeTextExecutor()` 的 GET 得到 Terra 主会话。
5. 发生以下判断：

```ts
if(prior&&(
    prior.role!==job.role ||
    prior.groupId!==job.groupId ||
    prior.model!==job.model ||
    ...
))throw Error("native main thread unavailable");
```

这时本次任务尚未执行任何 `/api/models/director-text` POST。

然而 `runtime.step()` 的非 stage 路径只将 `NativeTextTerminalError` 识别为确定失败：

```ts
if(!(e instanceof NativeTextTerminalError))throw e;
```

普通 Error 继续进入 `kick()`：

```ts
this.#fault=e instanceof Error?e.message:"director loop failed";
this.#store.recover(this.#scope.projectId);
```

之后：

```ts
if(this.#closed||this.#fault)return;
```

当前 Runtime 将停止后续自动派发。

### 并发成立的原因

`assertCoordinatorDeletionIdle()` 与 owner 创建任务分别发生在两个服务中。前者是一次异步快照检查，后者可以在该检查通过但替换尚未提交时创建新任务。

R1b 的 `expectedScopeDigest` 只能保护 FsStorage 中的 Run 集合，不能察觉只存在于 Coordinator SQLite 中的新任务。

因此上述交错不需要绕过现有 API。

此外，即使不发生模型切换，preflight 后普通交互抢先运行，同样可能使 `prior.status === "running"` 触发这条确定未发送的普通异常路径。

### 后果

一个可以本地确认尚未发送的任务可能：

- 被按不确定执行结果处理。
- 阻塞后续正式任务。
- 导致模型切换被未结任务保护继续拒绝。
- 需要人工处理或重新启动 Runtime。

现有修改只将部分 native POST 409 转换为已知失败，尚未覆盖 POST 前已经查明的拒绝。

### 最小修复

对于能够证明当前 attempt 尚未 POST 的身份不兼容或主会话不可用：

- 使用 `NativeTextTerminalError` 或已有等价的确定未发送结果。
- 在 Coordinator 中记录失败并保留明确原因。
- 不将可证明的前置拒绝升级为全局 `#fault`。

对网络中断、已提交请求但 ACK 丢失、未知 receipt 等仍保持现有保守处理。不能把所有异常统一转为可重试失败。

### 回归测试

通过实际 `DirectorRuntime` 注入上述交错，断言：

- 被拒绝 attempt 的 native POST 和模型请求均为零。
- 任务明确失败，无 unknown、无自动重发。
- `snapshot().fault` 保持为空。
- 随后正确选择的新任务可以继续完成。
- 实际 POST 后丢 ACK 的原有 unknown 保护不退化。

---

## F5 · P2　Workbench 新 Run 与旧归档存在可发送的混合显示窗口

**关联原项：P1-1**

**位置**

- `packages/workbench/src/stores/use-professional-agent-store.ts` — `refreshProfessionalAgents`
- `packages/workbench/src/components/agent/agent-chat.tsx` — `professional`、`thread`、`managedBusy`、`send`
- `packages/workbench/src/components/agent/node-talk-panel.tsx`

### 最小反例

1. 页面 A 的两个 Store 均处于 Luna 会话 A。
2. 页面 B 将主会话替换为 Strata 会话 B，稳定 `threadId` 不变。
3. 页面 A 刷新 Agent 列表，取得新 Run B。
4. `refreshProfessionalAgents()` 执行：

```ts
store.setState({available:true,agents,error:""});
```

5. 随后才执行：

```ts
await Promise.all(
    [...changed,...removed].map(
        a=>refreshManagedChat(projectId,a.threadId).catch(()=>{})
    )
);
```

在第 4 和第 5 步之间，`AgentChat` 从 Professional Store 读取新 Run B，却仍从 Chat Store 渲染旧归档 A。

`managedBusy` 没有包含该归档刷新阶段。用户发送普通续问时携带新 Run B，服务端 CAS 完全通过。

若 `refreshManagedChat` 失败，异常被吞掉。下一次相同 Agent 列表刷新还可能因为 Run ID 和 status 已经相同而不再进入 `changed` 集合。

Node Talk 使用相同组合方式读取 `agent` 和 `thread`，并且 `prefixItems` 也可能来自新 Run。

### 严重性判断

原审中“页面模型标签仍为旧模型却派发到新模型”的直接漏洞已经修复。这里模型标签可以是新模型，但聊天正文和用户正在续问的上下文仍是旧代次。

因此将剩余问题定为 P2，而没有重复保留原 P1。

### 最小修复

把受影响会话的归档刷新纳入前端不可发送状态：

- 发现 Run 发生变化时，标记该线程的归档待同步。
- 对应归档成功读取并确认仍对应预期 Run 后，恢复发送。
- 失败时保留待同步状态和刷新入口。
- 防止较早刷新请求晚到后覆盖新状态。

这是组件内部一致性要求，不需要服务器提供跨请求全局快照。

### 回归测试

真实 Store + 组件，延迟或拒绝 `refreshManagedChat`：

- 模型已切换、旧正文仍可见时不可发送。
- 归档刷新失败后不可发送。
- 同一 Run 的后续刷新能够恢复。
- Node reset 期间同样不会接受混合代次发送。

---

## F6 · P2　正式选择预检使用具有自动画布写入副作用的 Agent 列表

**性质：P1-5 修复引入的前置读取副作用**

**位置**

- `plugins/canvas-lab-director/src/formal-models.ts` — `readScriptFormalSelection`
- `packages/server/src/models/director-text.ts` — `listAgents`、`present`
- `plugins/canvas-lab-director/src/operator.tsx` — `presentKnowledgeUnlocked`、`presentScript`

### 最小反例

1. 当前作品已有一项已提交但尚未成功呈现的专业文档，或者已有待自动呈现的知识候选。
2. 主会话的远程执行身份已从 A 漂移至 B。
3. 用户启动 Process 或 D7。
4. `readScriptFormalSelection()` 并行调用候选接口和 `/director-agents/:projectId`。
5. `listAgents()` 在返回 Agent 列表前检查待呈现版本，并执行：

```ts
void this.present(projectId,next.ref,next.sha256,"auto")
```

6. 随后客户端才执行 `selectFormalModel()` 并因身份漂移拒绝。

`present()` 会进入实际 Canvas 插件工具，`presentScript()` 和专业文档呈现可执行 `transact`、`flush`。

因此有条件出现预检拒绝，但本次预检所调用的列表接口已经触发画布变更。

### 边界

这是对既有业务版本的自动呈现。没有证据表明该路径调用了新的正式模型、提交新候选或创建错误的 Coordinator 任务。

原有轮询也能独立触发同样的呈现，因此不应把所有并发观察到的画布变化归因于正式启动操作。

不过当前新增的 preflight 调用链本身确实包含这条写路径。

### 最小修复

为正式模型初选提供纯读取的主绑定信息，复用现有 `validateFormalSelection` 和主 Run 读取规则。

可将该读取入口扩展为返回受限的主绑定 DTO，避免正式预检调用完整 `listAgents()`。保留现有列表轮询的自动呈现行为。

### 回归测试

使用具有待呈现文档的真实 Host fixture，禁用其他轮询来源，制造 main identity 漂移。

断言预检拒绝期间：

- `callProjectPluginTool` 为零。
- 画布 `transact/flush` 为零。
- import、directory、Coordinator task 和模型请求均为零。

---

## F7 · P2　Strata 的 Script 交互修订工具与 Coordinator 接收 schema 不兼容

**性质：原审未证实风险，本次取得完整调用链后确认。该问题在原 C4 路径中已经存在。**

**位置**

- `packages/server/src/models/director-text.ts` — `agentDefinition` 中的 `candidate_apply`、`script_candidate_revise`
- `packages/ai-director/src/director-service/operator-http.ts` — `/director/operator/script/revise`
- `packages/ai-director/src/director-service/professional-text.ts` — `textParameters`
- `packages/ai-director/src/director-service/runtime.ts` — `startScriptRevision`、`step`

### 最小反例

1. Script 主会话合法绑定 Strata。
2. 现有源为 S@1，已有可修订的正式知识 N。
3. 本地模型调用 `script_candidate_revise`，生成一项可通过业务校验的有效修改。
4. Host 执行：

```ts
this.directorCommand(run,"script/revise",{
    groupId:run.groupId,
    model:run.model,
    ...
});
```

此时 `run.model` 为：

```text
qwen4-35b-a3b-ud-iq4_xs
```

Coordinator 路由明确要求：

```ts
model:z.enum(["gpt-6-luna","gpt-6.1-terra"])
```

因此 `op.parse(input)` 必然拒绝，返回 409。

即使只放宽 HTTP schema，`startScriptRevision()` 随后使用的 `frozenTextParameters` 也继承了相同的远程模型枚举。

`candidate_apply` 在确实需要修改 N 的分支具有同样的问题。无需修改 N 的直接 decision 保存路径不受此反例影响。

### 后果

本地 Script 主会话对模型暴露可调用的修订工具，并且 instructions 明确要求在部分情况下调用，但合法修改永远无法通过这条提交链路。

运行事件中的 `tool-error` 不自动终止整个 `generate()`。若模型随后返回有效解释，聊天仍可能正常结束。工具失败和正式修订成功必须分别判断。

这里没有证据证明 Strata 能进入正式模型推理。`runtime.step()` 的 `interactiveRevision` 分支明确在本地验证并生成回执，未调用模型执行器。

### 最小修复

选择与现有产品边界一致的处理：

- 若允许本地交互修订，将本地修订来源身份与正式推理模型选择分开，在无模型执行的 revision 分支保留真实来源身份。
- 若当前阶段不允许该能力，应关闭对应工具和强制调用指令，并给出明确的能力提示。

不能将 Strata 来源伪装为 Luna，也不应直接放宽所有正式任务的模型枚举。

### 回归测试

使用 Script 主会话、真实 Coordinator schema 和模拟 Strata ToolLoop，覆盖：

- 有效 `script_candidate_revise`。
- 有 patches 的 `candidate_apply`。
- 无 patches 的 `candidate_apply`。
- 正式 Process/D7 仍拒绝 Strata。
- revision 路径正式模型请求始终为零。
- 不允许的提交不得被界面呈现为已保存。

---

## F8 · P2　异常成功资源 DTO 仍能被隐藏成空闲，或显示无效释放入口

**性质：P2-3 新增响应校验的剩余缺口**

**位置**

- `packages/workbench/src/lib/agent/professional-routing.ts` — `readStrataStatus`、`canReleaseStrata`
- `packages/workbench/src/components/canvas/canvas-strata-status.tsx`
- `packages/server/src/server/director-text.ts` — `/strata/release`

### 最小反例

以下 HTTP 200 正文可以通过当前校验：

```json
{
  "state": "idle",
  "canRelease": false,
  "leaseId": "11111111-1111-4111-8111-111111111111"
}
```

`readStrataStatus()` 仅在 `canRelease === true` 时校验 lease，因此该响应会被组件当成正常 idle 隐藏。

第二个例子：

```json
{
  "state": "resident",
  "canRelease": true,
  "leaseId": "invalid"
}
```

同样通过，因为客户端仅要求非空字符串。

`canReleaseStrata()` 将显示释放入口，实际 release API 却强制 `expectedLeaseId` 为 UUID，必然返回 400。

### 后果

- 自相矛盾的资源状态仍可能呈现为正常隐藏。
- 用户可能看到一个无法执行的释放按钮。
- 客户端与服务端对可接受租约身份的判断不一致。

现有服务端 lease fencing 仍然有效，未发现这些异常 DTO 能够直接释放其他租约。

### 最小修复

按真实 gate 输出约束验证资源 DTO：

- `disabled/idle` 不允许携带 lease。
- `resident` 必须携带有效租约身份。
- `busy/faulted` 允许符合现有生命周期的无 lease 状态。
- 任何可释放状态都必须有有效 UUID。

对矛盾响应统一显示未知并禁止释放。

### 回归测试

在现有 `professional-routing.test.ts` 基础上增加：

- idle + lease。
- disabled + lease。
- resident 缺 lease。
- 可释放状态携带非法 UUID。
- 上述错误后重新恢复有效 idle。

浏览器测试同时检查提示和可操作按钮。

---

# 三、重点审查后未发现需要新增缺陷的部分

## 3.1 专用提交记录、锁及读取屏障

以下结论限定在同一个正常持有工作区锁的 `FsStorage` 实例内。

| 对抗顺序 | 静态判断 |
|---|---|
| 旧主 CAS 失败 | journal 尚未写入，关联对象没有部分归档 |
| 关联 Run 在准备期间变化 | 活动集合摘要及逐条摘要拒绝 |
| Node 父聊天在准备后变化 | `readChats` 摘要拒绝 |
| 配置在最终解析后变化 | 当前 commit 内的 channels 摘要拒绝 |
| 持久化 journal 后进程退出 | 合法 journal 可按固定 ID 向前恢复 |
| 部分目标行已写入 | 恢复允许 before/after 混合，并先核对完整目标集合 |
| 已有目标行被外部改变为第三态 | 拒绝覆盖并保留 journal |
| 最终清除 journal 后 ACK 丢失 | 当前实例进入不确定状态，重开读取已完整落盘的数据 |
| 读操作跨越替换点 | epoch 改变导致重新读取 |
| 提交期间其他普通写入 | 原提交队列串行化 |
| 监听者读取 | 全部应用并清除 journal 后才通知 |
| 当前提交等待自身读屏障 | 专用应用路径使用 raw 读取，未发现相应死锁 |
| 旧数据无 journal | 通过缺失文件分支继续打开 |

`writeDurableDiskJson()` 的临时文件、文件同步、rename、目录同步，以及清除前再次同步目标目录，构成了合理的软件持久化边界。

F1 的修复应集中在恢复内容的可信完整性和语义约束，无需重做整个持久化方案。

## 3.2 只读候选与资源控制隔离

`boundedReadProbe` 仅用于候选读取和 health。

`inspectStatus` 对晚到的失败返回观察结果或传播取消，没有调用 `markFault`，也没有调用 acquire、renew、release。

当前真实 `protocol.check` 仍会使用共同 flock，故其“只读”指不改变租约生命周期。不能据此声称它永远不会产生锁竞争，但没有材料证明该竞争已经导致错误交接。

## 3.3 正式远程路由及旧任务

已提供的正式执行链路完整保留：

- `textParameters` 的正式远程模型枚举。
- `resolveRoute(..., false)` 排除 Strata。
- `assertFormalMain` 检查已有主绑定。
- 新任务通过 frozen parameters 传递执行身份。
- D7 `stageExecution` 和 `planSha` 原结构保持不变。
- `nativeScriptStageExecutor` 的恢复模式拒绝缺少对应 receipt 时重新发送。
- 已收到的 stage 结果仍检查 task、attempt、request、skill、baseConfig、plan、归档及新增身份。
- `afterReceiptSettled` 的允许重试清单不包含 `MODEL_CONFIG_CHANGED` 或 `CHANNEL_UNSUPPORTED`。

旧任务缺少冻结身份时，仍依靠已有绑定及当前合法 route 进行检查。对于本来就没有持久身份的历史数据，当前代码没有虚构旧身份。

未确认存在隐式回退至 Strata、自动替换已有本地主会话、恢复旧正式 binding 架构或改变 D7 计划语义的路径。

---

# 四、仍需区分的假设与验证缺口

下列事项不计入八项已确认缺陷。

| 风险 | 已知事实 | 尚需验证 |
|---|---|---|
| SSE `response.incomplete` 或 `response.failed` 携带与类型矛盾的内部状态 | 新增语义校验集中在 `response.completed`。其他终态仍直接传给 SDK | 使用实际 SDK 验证 failed/incomplete 携 completed 状态、缺失原因、异常 error 时是否可能 `finishReason=stop` |
| SSE `event:` 与 JSON `type` 相反 | 适配器按 JSON `type` 判断终态，保留原 SSE event 名 | 当前 Strata 协议对 event 名的权威性及 SDK 如何使用该字段未提供，不据此确认错误归档 |
| 非成功 SSE 工具步后继续推理 | Host 最后检查整个 ToolLoop 的 finishReason，`tool-error` 可进入后续步骤 | 模拟第一步产生工具调用后以 incomplete/failed 结束，第二步返回正常 stop，验证最终归档及实际工具执行次数 |
| 超时发生于已经执行中的工具 | 创建工具定义时使用外侧 `signal`，SDK 接收的是另行组合的 `streamSignal` | `professional-sdk.test.ts` 新测试直接抛出 TimeoutError，未覆盖正在等待工具、刚好进入保存、流式取消等真实 deadline 顺序 |
| SDK 工具执行与冲突终态 | 流适配器可以在完整终态到来前向 SDK 交付合法工具事件 | 测试工具已开始执行后出现冲突终态，验证不产生成功 assistant 归档，并能准确呈现已经产生的业务副作用 |
| 读取状态接口与候选接口的差异 | 候选使用 `inspectStatus`，普通 `/strata/status` 仍使用可能调用 `markFault` 的 `status()` | 是否需要将普通 UI 状态查询也视为完全无副作用的观察，应根据既有资源监测契约决定 |
| 显式 release 与 Host close 交错 | `busy` 保护可拒绝第二次 release，但 `active` 只记录 gate 执行任务 | 延迟 drain，并发调用 close，核查宿主关闭错误传播、心跳存续和最终释放，不据此推断重复卸载 |
| 旧任务的首次交付恢复 | 新 job 有期望身份时，旧 `prior.modelBinding` 缺失会导致恢复拒绝 | 如果要求旧的未绑定 rejected delivery 能被新任务继续认领，应明确兼容策略。当前拒绝是保守行为 |
| 身份检查完成后配置再次改变 | 正式 dispatch 在 `fetch` 前重新解析 route，并检查固定请求目标 | 不要求跨服务分布式事务。没有取得证据证明当前实现会把已冻结的 A 请求实际发往 B |

其中，我建议对真实 SDK 的**非成功工具步后续执行**和**运行中工具超时**给予最高验证优先级。它们与简单文本 SSE 拒绝用例的结算路径不同，现有测试不能相互替代。

也不应把上述假设直接升级为“已经错误执行 GPU 工作”或“已经保存错误业务成果”。

---

# 五、建议定向整改范围

建议保留当前 R1–R3 的架构和大部分测试，追加以下有限修订。

| 优先级 | 修订范围 | 最低验收条件 |
|---|---|---|
| P1 | F1 恢复 journal | 语义损坏及缺行记录拒绝恢复，完整合法记录仍幂等恢复 |
| P1 | F2 加载归属 | 成功加载后的相反状态、驻留消失后预检失败都不能误卸载或释放 |
| P1 | F3 D7 初始化 | 首次 T0 不得建立不同于冻结执行身份的主绑定 |
| P1 | F4 正式失败分类 | 可证明未发送的拒绝不进入全局故障，无 unknown，无自动重发 |
| P2 | F5 前端代次 | 新 Run 与旧聊天混合时不可发送，刷新失败可恢复 |
| P2 | F6 正式纯读取 | 漂移拒绝的预检不会自行触发画布自动呈现 |
| P2 | F7 本地交互修订 | 工具暴露、实际 schema 与无模型 revision 执行能力一致 |
| P2 | F8 资源 DTO | 矛盾状态显示未知，可释放身份与服务器校验一致 |

建议新增测试使用现有的隔离存储、真实 native host、Coordinator fixture、模拟 HTTP 和实际 SDK。无需为了本轮审阅启动真实 Strata、提交 GPU 任务、激活生产服务或迁移外部 PI。

---

# 六、最终计数与判定

### 原审处置计数

| 原严重程度 | FIXED | PARTIAL | OPEN | 原始合计 |
|---|---:|---:|---:|---:|
| P0 | 0 | 0 | 0 | 0 |
| P1 | 2 | 4 | 0 | 6 |
| P2 | 4 | 0 | 0 | 4 |
| **合计** | **6** | **4** | **0** | **10** |

### 当前未解决的已确认缺陷

| 严重程度 | 编号 | 数量 |
|---|---|---:|
| P0 | 无 | 0 |
| P1 | F1、F2、F3、F4 | 4 |
| P2 | F5、F6、F7、F8 | 4 |
| **合计** | | **8** |

原项 PARTIAL 与对应 F 编号没有重复计数。F7 为原审未证实、此次根据完整源码确认的存量问题。第四节中的假设全部排除在计数之外。

现有修订已具备继续定向收敛的基础，不需要推翻共享注册表、原生 ToolLoop、专用 redo、现有 Coordinator 或 Strata gate。固定候选 `fce0e36b` 尚未达到可接受的最终一致性和故障处理标准。

**最终判定：TARGETED REVISION**