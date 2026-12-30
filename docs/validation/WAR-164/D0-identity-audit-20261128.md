# WAR-164 · D0 只读身份审计基线
日期：2026-11-28；记录本会话 D0 已观察结果，D2 保存；不是重新运行全部探针。Eric DCR kshell；Linear WAR-164、WAR-162 Done、WAR-159 I4c 已验收。原数据/服务未修改。

## 基线
源树 /home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-159：
- I4b2c/I4b2c-final-source.patch SHA256 6edbd630b5dbd07eb419786108b94f1b2cb629b0743403e3f1abfc7f5912ff31。
- I4c/P02/P02-source.patch SHA256 e9d6632d9ec209a4582d8104ef52ae54b49f1b90feedce62390d4c542de94089。
D0 对累计 patch 最终 blob 46/46 匹配（P02 两文件以内存反向处理后对照），P02 git apply --reverse --check 通过。D2 再核 HEAD、两补丁 SHA、P02 reverse check 一致；未重新验证 46 blob 或全部 untracked 文件，N0 再冻结。

## 实际接口样本
I4c 隔离 HTTP 17467，story/director-scope.json 绑定；health hasCanvas=true, clients=2, codexBusy=false（D0 时点）。stdio MCP 真实 client 调用 dist/index.js mcp，隔离 HOME，无模型调用；MCP pretty JSON。以下统计 UUID/SHA 的出现次数，不是唯一对象数或 token。
| 接口 | UTF-8 bytes | UUID | SHA256 |
|---|---:|---:|---:|
| HTTP director snapshot | 16578 | 93 | 35 |
| HTTP list | 1185 | 0 | 0 |
| HTTP resolve S02.V1 | 460 | 1 | 1 |
| HTTP inspect T04.A1 | 2260 | 12 | 7 |
| MCP director_list | 1792 | 0 | 0 |
| MCP resolve | 520 | 1 | 1 |
| MCP inspect | 3010 | 12 | 7 |
| MCP canvas_get_state | 5977 | 12 | 15 |

Snapshot UUID 19 个不同值、3348 字符；SHA 2240 字符；合计 5588 字符（33.7% 原始响应字节）。Canvas state 6 普通节点、0 连线、projectMatches true。list 已精简；resolve/inspect 暴露原 UUID/SHA；默认 Agent 说明要求真实 canvasId、list→resolve→长 ID/SHA 写入。D0 未保存新的原始 response 文件，以上为本会话观察记录；N0/N5 如可复现则记录脱敏原始对照、序列化方法与对象范围。未测真实 DOM 长 ID 数、真实模型 prompt/token（tiktoken 未安装）；冻结故事仅见非生成 compiler probe，不将 manifest 等同真实 prompt。

## SQLite 只读检查
I4b1b-handoff/story/domain.sqlite (R2) 与 I4b1b-gate/story/domain.sqlite (R3)，immutable read-only，WAL 0，schema V11，均 37 表、64 FK 约束、quick_check ok、FK 0。
| 样本 | objects | versions | processes/tasks/attempts | business_ids | UUID 文件路径 |
|---|---:|---:|---|---:|---:|
| R2 | 6 | 5 | 4/4/4 | 11 | 18 |
| R3 | 6 | 8 | 6/6/6 | 14 | 27 |
R2 四条冻结 attempt request_json (bytes,UUID,SHA)：(1324,7,5),(1324,7,5),(2690,17,14),(1351,7,6)；R3 另两条 (1429,7,6),(3502,18,22)，六条 UUID 合计 63 次。原始 approval、manifest、证据路径与身份关联；不可原位修改。
## 源码职责与风险
- business_ids 以 project_id/kind/scope/target_id 为键，ordinal 唯一，insert trigger、max+1、不可变与映射恢复；story-registry 绑定 workspace authority root。新契约删除映射，不复用 max+1 存活对象逻辑。Director objects/versions/tasks 等 TEXT 复合 PK；version/process/task/attempt/request/revision-store 使用 UUID，shot object 由 scene/local ID 的 SHA 截断 40 hex，plan revision R-UUID；Web Command UUID。需 N1/N2 清点各实际表及类型。
- TaskStore.manifest 含 project/process/task/role/executor/target/parent/parentBlob/policy/parameters/inputs/dependencies；runtime.frozen 检查 requestSha、身份、字节/哈希输入，再 compilerPrompt 传参数与内容/元数据。不能用业务投影替换冻结请求。
- Web NanoID 涉及节点/连线/图片/项目/存储；IndexedDB/localforage 与 Director DB 分离。director-projection.ts 使用 object:/frame:/primary: 布局键，director layer localStorage director-layout:<canvasId>:<storyId>:。技术详情已有折叠但执行及证据仍有原身份引用。需 N3/N4 查清投影视图与目标、复制、同步。
- canvas/session.ts clientId/connectionId/conversationId/requestId；runtime epoch、临时 .stage 文件等非业务身份与 Codex thread/turn、Comfy prompt、Hive lease、SHA、凭据需按职责区别。
## 结论与限制
D0 足以进入设计，非运行验收；D1 已明确不迁移历史，D2 契约见 ../../planning/WAR-164/D2-integer-identity-contract-and-plan-20261128.md。实际新体系、完整 UI/token 对照、执行器一对一契约、灾难恢复和新隔离环境均待后续验证。没有执行 GPU、H3、Astra 或生产变更。
