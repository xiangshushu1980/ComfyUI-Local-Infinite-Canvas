# WAR-169 C4 独立最终工程审阅

- **候选版本** `727b0a2c31f06108bc066165bbbe5602d400670b`
- **接受基线** `d7213856e2c629769d042c7d01cc6cd39e2137f4`
- **审阅方式** 仅依据所提供的累计补丁、候选源码和测试源码进行静态审阅。未执行命令、测试或工具，未访问服务，未修改文件。
- **审阅结论** 需要定向修订。主要问题集中在会话切换的一致性、最终派发前的资源状态、流式响应终态和正式任务的配置身份。

C4 整体方向合理。共享模型注册表、注入式本地执行能力、沿用原生 ToolLoop 与归档、独立资源警告、SIWC transport generation 等设计均有保留价值。没有发现需要推倒重做现有架构的理由。

## 一、已确认问题

### P1-1　普通聊天没有绑定用户实际看到的会话代次，切换模型后可能把消息发送给错误模型

**位置**

- `packages/workbench/src/stores/use-professional-agent-store.ts` — `sendProfessionalMessage`
- `packages/server/src/models/director-text.ts` — `chat`、`manageInternal`

**反例**

1. 页面 A 显示 Luna 主会话，用户正在输入消息。
2. 页面 B 将同一主会话显式替换为 Strata，主会话 `threadId` 保持不变，`runId` 和 `sessionGeneration` 已变化。
3. 页面 A 尚未刷新，发送普通消息。
4. `sendProfessionalMessage` 仅在编辑历史消息时携带 `expectedRunId`。
5. 服务端 `chat()` 读取最新的 Strata 主会话，再以其当前 `runId` 进入 `submit()`。

此时服务端内部 CAS 全部可以通过，用户看到的模型与实际执行模型却不同。

同一页面在 `flush(projectId)` 异步等待期间，也存在被其他客户端替换的窗口。

**后果**

可能将原本准备交给 ChatGPT 的内容提交给 Strata，反向切换同理。还可能在用户未针对新会话确认发送时触发本地 GPU 工作。

**最小修正**

普通发送与编辑发送均携带发送动作开始时捕获的 `expectedRunId`。复用已有服务端检查，不需要新增会话锁或持久化机制。

**回归测试**

两个客户端读取同一主会话，客户端 B 完成模型替换，客户端 A 使用旧 `runId` 发送普通消息。断言返回 `STALE_OR_INCOMPATIBLE_THREAD`，新旧归档均不变化，模型请求及 Hive acquire 均为零。

---

### P1-2　模型替换在主归档 CAS 成功前已经归档关联会话，失败时留下部分提交

**位置**

`packages/server/src/models/director-text.ts` — `manageInternal`

**反例**

当前写入顺序为：

1. 创建历史主归档。
2. 保存历史主 Run。
3. 将所有 `related` Run 标记为 `archived:true`。
4. 对稳定主会话执行 `writeManagedChat(..., before)`。
5. 保存新的主 Run。

若第 4 步返回 `false`，函数以 `CHAT_CHANGED` 退出，但前面已经提交的历史副本及关联会话归档不会恢复。

C4 将 `changingModel` 时的处理范围扩大到了全部相关 Node Talk，包括独立 Node Talk。因此原有写入顺序的问题现在会影响更多实际使用中的会话。

另外，第 4 步成功、第 5 步写入失败时，会出现新主聊天内容与旧模型绑定同时存在的状态。

**后果**

模型切换明确失败，旧主会话仍然有效，但 Side Talk 和 Node Talk 已经变为历史会话。第二种失败还可能导致用户继续使用错误的模型身份。

**最小修正**

将主归档 CAS、新主 Run 和关联会话归档纳入同一个可恢复的提交边界。至少应保证主 CAS 失败时关联会话没有发生可见变更，并为主 CAS 成功后 Run 保存失败提供确定性的恢复或补偿。

优先复用已有存储层能力，无需扩展成通用事务系统。

**回归测试**

分别注入：

- 稳定主会话 CAS 返回 `false`。
- 第一个关联会话保存成功、后续保存失败。
- 主 CAS 成功、新主 Run 保存失败。

每种情况检查主绑定、历史副本、Side/Node 活跃状态及重新打开存储后的恢复结果。

---

### P1-3　最终 profile 检查接受与当前操作相反的 loaded 状态

**位置**

- `packages/server/src/models/strata-real-io.ts` — `createActivatedStrataResources` 中的 `assertProfile`、`io.load`
- `packages/server/src/models/strata-lifecycle.ts` — `executeRun` 中的 `dispatch`

**反例 A：推理派发**

`dispatch` 先通过：

```ts
if (!(await health()).loaded) throw paused(...);
```

之后经过 GPU、后端空闲等异步检查，再执行 `assertDispatchProfile`。

此时最新一次 `/health` 已经返回 `loaded:false`，但 `assertProfile` 仅检查：

```ts
typeof h.loaded !== "boolean"
```

因此仍然通过。后续路由、租约、内存检查正常时，Responses 请求会被发出。

**反例 B：冷加载**

冷启动早先确认 `loaded:false`，在实际 `/load` 前的 `assertProfile` 中已经观察到 `loaded:true`，仍然继续提交 `/load`。

**后果**

实际派发可以忽略已经获得的更新状态证据。推理可能进入未确认的重新加载路径，冷加载可能重复发出加载请求。

该问题来自 C4 新增的 profile 检查与既有 gate 的组合，无需质疑 C2/C3 的整体资源协议即可成立。

**最小修正**

让 `assertProfile` 支持明确的期望加载状态：

- 普通候选探测允许任意合法布尔值。
- 实际 `/load` 前要求 `loaded === false`。
- 实际 Responses 派发前要求 `loaded === true`。

若加载前观察到意外的已加载状态，还应保留现有未知归属保护，避免用本次 `loadAttempted` 推断该模型属于本次调用。

**回归测试**

在同一次派发的前后两次健康读取之间翻转 `loaded`，分别覆盖 `true → false` 和 `false → true`。断言对应的 Responses 或 `/load` 请求次数为零，未知加载归属不会触发卸载或错误释放。

---

### P1-4　成功 HTTP 响应可以绕过本地 SSE 终态检查

**位置**

- `packages/server/src/models/strata-responses.ts` — `normalizeStrataResponses`
- `packages/server/src/models/professional-provider.ts` — `professionalProvider`
- `packages/server/src/models/director-text.ts` — `execute.generate`

**反例**

`normalizeStrataResponses` 对以下情况直接返回原响应：

```ts
!response.ok || !response.body ||
!response.headers.get("content-type")
    ?.toLowerCase().includes("text/event-stream")
```

因此，一个 HTTP 200、正文实际为 Responses SSE，但缺失 `Content-Type` 或被标为 `text/plain` 的响应，将跳过：

- `response.completed` 等终态存在性校验。
- 提前 `[DONE]` 校验。
- 冲突终态校验。
- Strata reasoning 规范化。

即使其正文只有部分文本和 `[DONE]`，这个适配器也不会拒绝。

现有测试还明确要求成功的非 SSE 响应原样透传，固化了这一缺口。

**后果**

C4 声称提供的本地流终态保证并未覆盖全部成功 HTTP 响应。最终是否错误归档取决于 SDK 对该响应的具体处理，适配层本身已经失去保证。

**最小修正**

保留非成功 HTTP 响应的原样透传，使本地 401 等错误继续按 HTTP 状态分类。

对于当前明确使用流式 Responses 的成功请求，要求存在响应体且 MIME 类型为合法 `text/event-stream`，否则抛出 `StrataProtocolError`。若希望兼容错误标头，也必须经过同一套流终态验证。

**回归测试**

使用真实 SDK 适配器与模拟 HTTP：

- 200、缺失 MIME、部分文本加 `[DONE]`。
- 200、`text/plain`、部分文本后 EOF。
- 200、空 body。
- 401、JSON 错误体。

前三种应失败且不提交成功归档，最后一种仍为 `STRATA_HTTP_401`，请求均仅一次。

---

### P1-5　正式 Process 忽略已绑定远程模型的 executionIdentity 漂移

**位置**

- `plugins/canvas-lab-director/src/formal-models.ts` — `FormalModel`、`selectFormalModel`
- `plugins/canvas-lab-director/src/script-node.tsx` — `ScriptProcess.start`、`d7`
- `packages/server/src/models/director-text.ts` — `start`

**反例**

1. 主会话绑定远程 Luna，保存的执行身份为 A。
2. 用户改变该渠道的地址或 contextWindow，保留相同 `groupId` 和模型名称，当前执行身份变为 B。
3. 普通 `chat()` 会由 `assertRouteBinding` 拒绝，模型选择器也会显示绑定待核对。
4. `selectFormalModel()` 只比较 `groupId` 和 `model`，直接选择身份 B。

随后存在两条实际路径：

- 使用主槽的正式请求会在服务端遇到 `MODEL_CONFIG_CHANGED`，但此前 UI 已可能执行 `script/import`、画布更新及 Coordinator 提交。
- 使用独立 task session 的 D7 路径，其 `existing` 是该任务自己的线程。首次任务没有该线程时，`start()` 不会对既存主会话执行 `assertRouteBinding`，仅在主会话不存在时初始化它。

**后果**

同一模型绑定发生变化后，普通交互与正式入口的判断不一致。正式流程可能先改变业务状态，再发现主会话不兼容。独立任务还可能直接采用漂移后的远程配置。

**最小修正**

在正式候选类型中保留 API 已经提供的 `executionIdentity`。存在主绑定时，校验 provider 和执行身份，旧记录无绑定时保留现有兼容策略。

对采用主会话选择的正式入口，在发生导入或目录创建等副作用前完成检查。无需为 C4 新增 stage 模型绑定体系。

**回归测试**

构造同名同组、身份不同的两个远程候选，分别验证首次 Process 和 D7 启动均提示显式重新选择，不调用 `script/import`、`script/stages/directory` 或正式提交接口。

---

### P1-6　模型选择器包含执行身份，实际替换请求却将它丢弃

**位置**

- `packages/workbench/src/components/agent/professional-model-select.tsx` — `ProfessionalModelPicker.change`
- `packages/workbench/src/lib/agent/professional-routing.ts` — `ProfessionalSelection`
- `packages/server/src/models/director-text.ts` — `modelSelectionSchema`、`manageInternal`

**反例**

候选下拉框使用：

```ts
[groupId, model, executionIdentity]
```

识别用户选择的具体配置，但真正提交时仅发送：

```ts
{groupId:c.groupId, model:c.model}
```

若用户确认选择身份 A 后，在请求抵达服务端前相同渠道已变为身份 B，服务端 `resolveRoute` 会直接解析 B，并以 B 创建新主会话。

`expectedRunId` 只保护旧会话，不保护所选目标配置。

**后果**

用户确认的目标配置可能与实际绑定不同，同时旧主会话、Side Talk 和 Node Talk 已被归档。后续 `assertRouteBinding` 无法发现这次差异，因为新 Run 一开始就保存了 B。

**最小修正**

显式替换请求增加目标 `expectedExecutionIdentity`，由服务端重新解析并比较。在执行任何归档写入前拒绝不一致的目标。默认创建和旧调用方可以保留兼容处理。

**回归测试**

获得候选 A 后修改渠道地址，使同组同名候选变为 B，再提交选择 A 的替换请求。断言返回 `MODEL_CONFIG_CHANGED`，主 Run、关联会话及归档完全不变。

---

### P2-1　SIWC 路由解析、健康检查与实际执行接受的地址集合不一致

**位置**

- `packages/shared/src/professional-model-route.ts` — `professionalModelRoute`
- `packages/server/src/models/professional-candidates.ts` — `professionalProviderHealth`
- `packages/server/src/models/professional-provider.ts` — `professionalProvider`
- `packages/server/src/models/director-text.ts` — `recoverSubscription`

**反例**

配置：

```text
http://127.0.0.1:17390/private
```

注册表会归一化为 `/private/v1`。

- 注册表接受，且可能选择它作为默认 Luna。
- 健康检查返回 `configuration-error`。
- Workbench 和正式候选过滤掉该选项。
- `resolveRoute` 与 `professionalProvider` 仍接受，并可能实际向 `/private/v1/responses` 发送请求。
- 订阅恢复拒绝该路径。

另一个确定的解析问题是 `/v1?` 或 `/v1#`。空查询和空 fragment 的 `URL.search`、`URL.hash` 可以为空，但 `href` 仍保留分隔符。随后字符串拼接 `/responses` 会落入查询或 fragment，实际 HTTP 路径不再是预期的 `/v1/responses`。

**后果**

默认选择、实际请求以及 UI 判断不一致，可能导致无效请求和错误的订阅恢复体验。

**最小修正**

复用统一的地址规范化函数。对已知 SIWC bridge 确定一致的路径规则，消除空查询和 fragment 分隔符，统一尾部斜杠后再计算身份。保留当前允许的其他兼容回环地址。

**回归测试**

覆盖已知 bridge 的 `/private`、`/v1?`、`/v1#`、`/v1/`，验证候选、默认选择、实际 HTTP 路径和订阅恢复规则一致。

---

### P2-2　独立 Node Talk 在后来建立不同模型的主会话后无法正常重置

**位置**

`packages/server/src/models/director-text.ts` — `spawnInternal`、`manageInternal`

**反例**

1. 尚无主会话时建立独立 Node Talk，默认绑定 Luna。
2. 随后通过支持显式选择的 `spawn` 建立 Terra 或 Strata 主会话。
3. 新建主会话没有经过 `manageInternal` 的 `changingModel` 分支，已有独立 Node 仍保持活跃。
4. 用户点击该 Node 的“新建节点对话”。
5. `manageInternal` 将旧 Node 的 `groupId/model` 作为 reset 输入。
6. `spawnInternal` 自动发现当前主会话，并执行 `assertSelection(parent,input,...)`，直接返回 `FORK_CONFIG_MISMATCH`。

直接重新请求建立同一 Node 时，也可能被 `assertRouteBinding(existing,route)` 拒绝。

**后果**

已有 Node 能保留旧模型继续聊天，却无法使用正常的归档重置操作继承当前主会话。用户只能删除后重建，失去该操作原本提供的历史保留体验。

**最小修正**

Node reset 明确区分旧归档身份和新会话继承身份。存在有效当前主会话时，以当前主会话创建新 Node，并完整保留旧 Node 的历史绑定。没有主会话时才继续使用原独立绑定。

**回归测试**

按照以上顺序建立独立 Luna Node 和显式 Terra 主会话，执行 Node reset，验证旧 Node 历史仍为 Luna，新 Node 继承 Terra，只有一个活跃 Node，generation 已更新。

---

### P2-3　资源状态首次查询失败或已有 idle 缓存后失败时，UI 隐藏未知状态

**位置**

`packages/workbench/src/components/canvas/canvas-strata-status.tsx` — `CanvasStrataStatus`

**反例**

组件先执行：

```ts
if (!message && !pending &&
    (!status || status.state==="disabled" || status.state==="idle"))
    return null;
```

随后才根据 `query.isError` 计算“状态未知”。

以下情况都无法显示未知状态：

- 第一次状态请求失败，`status` 为空。
- 上一次成功读取为 `idle`，后续轮询失败。
- 上一次状态为 `disabled`，服务端状态改变后轮询失败。

当本地运行同时出现 `resourceWarning`，聊天区域提示“请核对顶部资源状态”，顶部却可能没有任何可供核对的内容。

**后果**

资源状态不可确认与正常隐藏呈现相同的视觉结果。

**最小修正**

仅在查询成功且确认 `idle` 或 `disabled` 时隐藏，查询错误时显示轻量的“Strata 状态未知”，继续禁止释放操作。对于未挂载该功能的明确 404，可单独按未启用处理。

**回归测试**

组件测试覆盖首次 503、`idle → 503`、`resident → 503`、错误后恢复为 idle。错误期间不得显示可执行释放按钮。

---

### P2-4　本地健康探测故障可能阻塞远程候选及模型切回操作

**位置**

- `packages/server/src/models/professional-candidates.ts` — `listProfessionalModelCandidates`
- `packages/server/src/models/director-text.ts` — `modelCandidates`
- `packages/server/src/models/strata-real-io.ts` — `assertProfile`
- `packages/workbench/src/lib/agent/professional-routing.ts` — `routingRequest`

**反例**

`listProfessionalModelCandidates` 在启动所有候选的 `Promise.all` 之前，先等待本地 `strataStatus()`。

该回调包含：

```ts
await local.assertProfile(AbortSignal.timeout(5000));
return local.gate.status();
```

但 `assertProfile` 首先执行的 `contract.identity()` 不接收该信号。其内部包括多次串行实例检查、systemctl、文件读取及健康检查。`gate.status()` 也不受上述五秒预算约束。

客户端 `routingRequest` 在 React Query 提供 signal 时，使用：

```ts
init.signal ?? AbortSignal.timeout(10000)
```

实际不会再附加十秒超时。

因此，慢速本地证明过程完全可以让远程候选长时间无法返回。已有“本地状态抛错不隐藏 ChatGPT”的测试只能覆盖已经返回的异常。

**后果**

本地后端异常时，用户可能恰好无法获得切回 ChatGPT 的候选入口。候选探测还可能重复执行较重的运行契约检查。

**最小修正**

为只读本地候选探测设置独立的总时间预算，到期后将本地状态降级为未确认，允许远程候选及时返回。客户端合并 React Query 信号与自己的超时信号。

该处理仅适用于候选读取，不能用于提前放弃仍持有资源锁的控制操作。

**回归测试**

模拟本地身份检查长时间 pending，确保远程候选在约定预算内返回，Strata 不可选，且没有 acquire、load 或 Responses 请求。

---

## 二、尚未证实的问题

以下风险值得补充测试，但现有材料不足以确认最终运行行为，未计入缺陷数量。

| 风险 | 现有证据与建议验证 |
|---|---|
| SSE `response.completed` 与内部 `status`、`error` 矛盾 | 适配器仅通过外层 `type` 认定终态。应使用真实 SDK 测试 `completed + status:failed`、`completed + error`，确认不会成功归档。提供的材料没有 SDK 内部解析源码。 |
| SDK 提前终止消费与冲突尾帧 | 当前适配器测试通过 `.text()` 消费完整流。应增加真实 SDK 的 `completed → failed`、`completed → DONE → trailing data` 测试，确认 SDK 不会在读取冲突帧前结算。 |
| 本地超时与 gate 主动中断的错误分类 | `generate` 使用独立的 300 秒 SDK timeout，外部 gate 使用 600 秒预算。SDK 可能将 abort 表现为流事件、异常或非 stop finishReason。需验证真实 SDK 下不会被统一归为 `TEXT_INCOMPLETE` 或 `STRATA_FAILED`。 |
| 本地 Script 交互写工具与 Coordinator 兼容性 | `candidate_apply` 和 `script_candidate_revise` 会把 `run.model` 传入 `script/revise`。未提供该路由完整的接收 schema 和执行器，无法确认它是否支持本地交互产生的修订回执。不能据此直接断言 Strata 已进入正式推理流程。 |
| release 与宿主 close 同时发生 | 现有 gate 的 `active` 跟踪执行任务，显式 `release()` 没有进入它。并发关闭可能产生 busy 或关闭未确认的结果，需要延迟 drain 的交错测试。现有代码尚不足以证明发生错误卸载。 |

## 三、通过静态审阅的关键边界

以下判断仅表示候选源码中存在相应保护，未宣称测试已经运行通过。

| 约束 | 静态审阅结果 |
|---|---|
| 默认模型 | 默认选择限制为 ChatGPT，优先 Luna，允许 Terra。无远程候选时不会隐式选择 Strata。 |
| 本地启用 | `DirectorTextRuns.strata` 检查注入能力的 caller 和模型名称。当前补丁没有生产激活入口。 |
| 本地角色 | 注册表和运行入口均限制 Script、Entity，Director 不具备本地执行资格。 |
| 正式推理 | `start()` 对非交互、execution 和 stage 请求关闭本地路由。未发现直接将正式 Responses 请求送往 Strata 的路径。 |
| SDK 重试 | ToolLoop 明确设置 `maxRetries:0`，请求禁止重定向。正常工具循环产生的后续推理具有独立派发检查。 |
| 租约身份 | 新 `dispatch` 复用 `protocol.check`、同一租约身份、过期检查、内存 permit 和取消信号。未发现通过错误租约 ID 直接释放其他调用者租约的新增路径。 |
| 清理失败 | gate 在成功生成后捕获清理故障，宿主单独保存 `resourceWarning`，具有保留完整回答的明确路径。 |
| 本地 401 | `STRATA_HTTP_401` 不匹配现有订阅登录正则，SIWC 恢复入口也重新验证远程路由。 |
| SIWC affinity | generation 只加入 transport key，原 affinity-v2 输入保持不变。旧记录缺少 generation 时仍使用历史 transport key。 |
| 归档与工具 | 原生消息、完整工具对验证、编辑分支和上下文边界仍沿用已有实现。未发现另建一套聊天持久化机制。 |
| 状态与释放 API | HTTP 同源保护、`no-store`、显式 lease ID、busy 拒绝和释放后终态核查均有对应实现。 |

## 四、范围和修订建议

建议优先修复五项 P1，然后集中处理四项 P2。修订可以继续使用当前注册表、原生聊天宿主和既有 Strata gate。

其中最值得避免的重复机制是地址、profile 和候选身份规则在注册表、健康检查、provider、插件之间分别维护。收敛已经出现行为差异的判断即可，无需引入新的 Provider 框架或资源管理器。

本次审阅不要求生产激活、真实 GPU 推理、PI 迁移、旧 Simple/TaskPack/stage 模型绑定或新增专业工作流。现有模拟测试源码能够说明预期验证范围，**不能证明真实 Strata 服务、GPU 准入、生产运行契约或浏览器交互已经通过验收**。

## 五、最终判定

| 严重程度 | 已确认数量 |
|---|---:|
| P0 | 0 |
| P1 | 5 |
| P2 | 4 |
| **合计** | **9** |

最需要在接受前消除的反例，是旧页面消息跨模型提交、失败替换留下部分归档，以及实际派发忽略最新加载状态。这些问题均可以通过针对性修改和隔离故障注入测试处理。

**TARGETED REVISION**