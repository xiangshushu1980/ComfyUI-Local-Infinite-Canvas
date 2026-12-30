# WAR-164 · R5c 前置核查与接续停点

日期：2026-11-30  
状态：**Preflight 已保存；R5c Agent 真实 Story 只读接线尚未执行。**

## 1. 本轮问题诊断

Eric 与 DCR 没有掉线。DCR 账号为 kshell@live.cn，Eric 在线；正式 Canvas Web 3000、Canvas Agent 17373、Gateway 8190 均在监听。R5b 独立体验 Web 3318 / Agent 17475 仍运行，Agent health HTTP 200、codexBusy=false、conversation ready、两个 MCP ready、浏览器 client 1 个；远程终端无活动会话。没有重启或清理任何服务。

R5c 前置探查遇到的错误是**诊断脚本路径/Schema 假设错误，不是 Canvas Lab 或数据库损坏**：
- 曾假设 handoffs/ 位于 frozen-authority/.../ws/stories/ST1/，实际 N5a product.json 的 professional[0].handoffRoot 指向外部目录：/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1。因此前一条 FileNotFoundError 是路径假设错误；正确 handoffRoot 存在，含 3 个 handoff 子目录。
- 曾按旧库不存在的 versions.kind 查询原 I4c DB；实际 legacy schema 用 object_id、id、sha256，没有 kind 列。改用 PRAGMA table_info 后只读查询成功。
- 首次媒体校验把 take_choices.digest 误当作媒体 SHA；该字段实际是选择命令摘要。正确媒体 SHA 来自选中 Take 的 version.sha256，并与 attempt.result_sha 及 take_assessments.media_sha 一致，R2 文件精确匹配。
- 这些均为只读检查脚本错误；没有执行写入、删除、迁移、重启或授权动作。

## 2. R5b 证据纠错

从隔离 HOME 原始 CodexEventHistory 重新解析 MCP tool receipts，修正了 R5b 证据提取器的两个字段：
- C1/ST1 storageRevision=23（原报告误写 None）。
- Director objects 是 **3 个**：SC1/V1、S1/V2、S2/V3（原结构化报告误将嵌套 MCP text receipt 当作空列表）。

真实 Agent turn、8 次 MCP 调用、全部只读、0 禁止工具、0 process/task/attempt、11 条历史消息及其余结论未改变。更正后的报告 SHA256：a4307b1740c8245dafd37777dbc2965695a209e878e08d87a253850b13718ce1；结构化证据 SHA256：b40e06d042fdd038d1026da039b3600d7a19c81c565c9667633dfd257a1f287b。

## 3. 原 I4c《等一下》真实历史（只读）

原始 Story 根：/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story  
数据库 SHA256：4922d6deed0636a13381ebcebc110bc2ccfc4d8d9a8d2f0425c2cecd0e33917d；SQLite quick_check=ok。当前只读观察：
- 6 objects / 5 versions / 4 attempts / 4 tasks / 4 processes。
- 当前 Take 选择表 1 条，选择记录 1 条。
- 用户真实选择：Take take-83ab7dbe0e46852adf70ed443d872210，Version 2f226876-9fa1-412d-b15e-a7220957e86c；选择命令 WAR44-I3E-OWNER-A-CHOICE-20261127，verdict=selected、actor=local-owner，当前选择指针同样指向该命令。
- 对应真实 H3 Attempt 4fe1e6e6-1423-4ab3-93a5-3906756423b1，executor h3-native、state success、result SHA 与媒体 SHA 均为 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb。
- 原始 R2 视频 blobs/36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb，1454132 bytes，SHA256 精确匹配。
- 这是用户在 I3e 实际观看并选择的真实 Take A（用户称 TAKE01）；原 Story、选择、媒体和证据必须保持不变。

## 4. N5a 整数重建与 N5b2 测试数据的关键区别

N5a 来源报告：docs/validation/WAR-164/N5a-wait-fresh-integer-story-20261128.md。原始 Plan SHA d8b8159b212f39d7bbcbe7c37cb18492923f625202eecb81f3923051eb134698，重建 namespace ws-4252a25c-f1ca-4b9e-a86d-45d4356a72de；整数身份为 E1/V1、E2/V2、E3/V3、SC1/V4、S1/V5、S2/V6、SEG1（无版本）。

**R5c 应使用 N5a 冻结副本，不使用当前可写的 N5a/N5b 工作根：**

| 数据 | 当前只读观察 | 含义 |
|---|---|---|
| N5a frozen-authority/workspace-r2 | SQLite quick_check=ok；7 objects、6 versions；0 attempts/tasks/processes/Take choices/Gate decisions | N5a 基线冻结副本，没有 Take；可作为制作 disposable copy 的来源 |
| N5a workspace-r2 live DB | SQLite quick_check=ok；8 objects、8 versions、4 attempts/tasks/processes；1 Take choice | 后续 N5b2 已在此工作根执行受控测试，不再是纯 N5a 基线 |
| N5b2 测试 Take | take id=1 / V8，引用相同 R2 视频 SHA；choice verdict=rejected，actor=N5b2-controlled-test-not-user-approval | 这是受控 loopback 测试候选，不是用户选择的 TAKE01，不得冒充真实历史选择 |

N5a product.json 中 professional[0] 绑定的 sourceRoot 是原 I4c Story，handoffRoot 是上节所列 N2c-2c2 compiler-copy 路径。必须验证该配置与冻结 SC1/V4、S1/V5、S2/V6 完全匹配，不能因路径存在就直接当作当前有效 handoff。

## 5. 当前 Agent 绑定为何不能直接拿来做 R5c

R5b 预览 original-integer.json 当前 professional=[]，运行时按该配置文件所在目录绑定自己的 ws/ 和 backend/；其当前 namespace ws-f10700ec-af62-4426-810e-23d187fc887c、C1/ST1 是 R5b 隔离样例，不是 N5a《等一下》整数 Story。不能仅在聊天 prompt 里要求 Agent“切到”等其他 Story。

R5c 应先从 N5a 冻结副本制作**一次性 disposable workspace copy**，再根据 N5a product.json 校验后构造严格匹配的 original-integer.json professional binding。通过原 Canvas Agent 内置聊天通路执行只读验收；不建立第二种 Agent 架构，不修改当前 R5b preview 配置或正式服务。如何安全接入这份独立副本（独立 preview 实例或等价隔离方式）留给下一对话按现有 remote-control guide 与实际启动入口决定。

## 6. 明确未做事项

- 未对原 I4c Story、真实 Take A、原视频、冻结 N5a authority 或 live N5a DB 写入。
- 未复制/修改任何数据库；未修改 original-integer.json、product.json、Agent 服务配置或 UI。
- 未审批、派发、租约、修订、Take 选择、GPU、H3、Codex 推理或真实生成。
- 未重启/停止服务；未清理浏览器或体验数据；未 Git commit。

## 7. 下一步（新对话接续）

1. 先读取 Linear WAR-164 最新正文及本报告；复核 R5b 更正哈希。
2. 读取 canvas-agent-remote-control.md（同一新对话第一次 Canvas 操作前），核对原编辑器基线和当前 preview/production 连接。
3. 只读校验 N5a frozen authority 与 N5a product.json professional binding、Plan/Shot blob SHA、handoffRoot 下具体 package/manifest 是否精确对应 SC1/V4、S1/V5、S2/V6。
4. 从冻结副本建立 disposable R5c workspace；不得直接运行在 frozen-authority 或 N5b2 live DB 上。
5. 用现有 Canvas Agent 内置聊天面板的会话/发送机制，GPT-6.2-Sol Medium，完成一次只读真实《等一下》整数上下文、Director Plan、媒体引用与历史 Take 关系验收。仅读原真实 Take A 的历史引用；不得在整数副本中伪造为新 Take 或用户选择。
6. R5c PASS 后再讨论原编辑器需要恢复/保留的最小旧功能范围；任何 UI/交互新增、删减或改变先征求用户确认。最后才做正常 Chrome 用户验收与正式切换/回滚核验。

**停点：** R5b 限定 PASS（含本轮勘误）；R5c 仅完成只读前置核查，尚未执行 Agent 真实 Story turn。WAR-164 保持 In Progress，WAR-159 I4d 继续暂停。
