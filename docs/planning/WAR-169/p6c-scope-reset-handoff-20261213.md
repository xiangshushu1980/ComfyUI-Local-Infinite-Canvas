# WAR-169 · P6c 维护范围纠偏与接续
状态：用户要求暂停R5b，回到资源治理、版本统一、旧代码/运行路径清理。建议同一Issue新对话接续。不是新的Director实现任务。
权威原方案 p6b-4-unified-integration-plan-20261212.md：C4通用路由，正式专业Process保持原路径，不接旧Simple/TaskPack/schema/专业Skill/Coordinator。当前V1 Director以纯提示词/Skill为主，没有新程序化造物交换契约。R3及R5b针对旧D7的扩展整改发生范围偏移；不能因独审发现旧链路缺陷就默认继续建设旧架构。
下一步仅只读范围审计：按实际当前V1调用链、构建/启动依赖、运行及数据路径确认仍在使用的模块。逐commit/hunk区分A通用资源安全与会话能力；B现有仍使用功能所必需的兼容修复；C旧D7/结构化业务专用整改；D无现行调用但需归档或退役的旧代码。检查C2/C3已合main成果、C4未合候选和R5b未提交改动，提出最小保留/撤回/隔离清单及后续C5/C6/P6d/e/f版本与路径清理路线。不能先认定旧模块可删除；不得把旧D7未修缺陷当作新V1准入条件，除非证实仍存在可达安全风险。现行V1五Skill及V2研究任务不修改；不新建第二套专业架构。待用户确认处置清单才执行代码或清理动作。无需再发起泛化Astra审阅。保留所有证据、历史分支、WIP。

## 现场（只读核对）
2026-12-13T00:06:32+08:00
e018f719a0d51d59459d39aff8e1bd52c26b53f9
9983ce1dbd5f11f6be4cbbf05b6771e265c93301
main: d7213856e2c629769d042c7d01cc6cd39e2137f4
 M packages/ai-director/src/director-service/professional-text.ts
 M packages/ai-director/src/director-service/runtime.test.ts
 M packages/ai-director/src/director-service/runtime.ts
 M packages/server/src/models/director-e1c.test.ts
 M packages/server/src/models/director-text.ts
 M packages/server/src/models/script-stage-host.test.ts
 M packages/server/src/server/director-text.ts
 M packages/server/src/storage/fs-storage.ts
 M plugins/canvas-lab-director/formal-models.test.ts
 M plugins/canvas-lab-director/src/formal-models.ts
 .../src/director-service/professional-text.ts      | 22 ++++++++--
 .../src/director-service/runtime.test.ts           | 50 ++++++++++++++++++++++
 .../ai-director/src/director-service/runtime.ts    |  4 +-
 packages/server/src/models/director-e1c.test.ts    | 25 +++++++++++
 packages/server/src/models/director-text.ts        | 45 ++++++++++++++-----
 .../server/src/models/script-stage-host.test.ts    | 43 ++++++++++++++++++-
 packages/server/src/server/director-text.ts        |  7 +++
 packages/server/src/storage/fs-storage.ts          | 18 ++++++++
 plugins/canvas-lab-director/formal-models.test.ts  |  2 +-
 plugins/canvas-lab-director/src/formal-models.ts   | 10 +++--
 10 files changed, 205 insertions(+), 21 deletions(-)

R5b evidence: /home/sean/projects/canvas-lab/evidence/p6c-4e-r5b-20261212-4tSagw
repro.exit: 0/0
first.exit: 1/0/1/0/2

R5b未提交，未验收通过；不撤销、不暂存、不提交、不合并。R5a原证据及独审原文保留。
