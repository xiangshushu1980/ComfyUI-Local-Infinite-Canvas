# WAR-174 · 作品上下文恢复与 Node Talk 初始化候选
2026-12-07，待用户确认，未实施。开发树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，HEAD aef07f1 clean；正式 release unified-a691e86-war175，/health ok、clients=1、hasCanvas=true。保留 WAR-175。权威契约仍在原 canvas-lab 仓库 docs/planning/WAR-174 和 WAR-170，实际检查点在开发树。正式画布 war174-i5-d7、N@1，首版质量缺口见 implementation-checkpoint-20261207.md，不重跑分析、不把已保存分析等同于原文事实。

## 1 现场依据
packages/server/src/models/director-text.ts contextSummary 只提供角色、画布节点引用、近期任务、N ref；spawnInternal 对 nodeRef 强制 parent，已有父归档直接 conversationPrefix；execute 只检查 initPrefix/sideMode；manageInternal 的 replace 只允许主会话。packages/workbench/src/stores/use-professional-agent-store.ts ensureNodeTalk 无主会话时自动 spawn 主会话；node-talk-panel.tsx 只有清理及关闭，显示上次引用版本。professional-chat-fork.ts 提供完整工具对边界、前缀摘要、历史分叉及编辑。已有 script/latest、script/objects、script/object、script/query、knowledge/read、knowledge_catalog、knowledge_read、knowledge_query、script_source、agent_context 复用。独立 Node Talk 不能以无 parent 判为主会话；listAgents、chat、execute、manage、UI筛选和写权限均需检查。D5 既有测试要求子会话继承前缀相等，整改后改为前缀保持、节点初始化仅追加，保留继承与隔离测试。

## 2 候选方案
统一从正式知识按作品/角色构建轻量工作初始化视图，不另存权威知识，不调用模型生成摘要。以同一固定 N 读取总览与关键专业结论、章场摘要索引、覆盖范围、少量未决项、当前源/知识版本及工具入口。优先已有权威短结论、MD 摘要/标题和精确引用，超预算标明省略/按需读，不把临时草稿或画布文本当正式结论，不把报告/推断当事实。总览如有既存错误必须依原文核验，不自动改写 N。初始目标主会话约 1–2k tokens、节点新增约 0.5–1.5k，实测再调整，不承诺硬 token 精确值。Skill/AGENTS 仍由宿主配置加载一次，业务初始化不写进共享系统前缀，不改基础配置缓存机制。
- 新主会话：创建/replace 只初始化当前正式知识，不复制已删历史；没有正式知识时明确未分析/不可用。首条消息前无需模型调用。
- Node Talk：按业务 identity 唯一活动对话；有主会话继承最近完整归档（原前缀保持），另追加当前节点的精确版本、短正文/摘要、关联场/事件/MD/证据引用和原文范围读取入口；如父前缀已有相同作品初始化版本则不重复全局知识。无主会话时独立创建节点会话，自动获得全局轻量知识+节点包，绝不自动产生主会话；显式识别 nodeTalk 为分支，保留 Side Talk 权限，不能提交正式N或创作决定；需要时用户主动进入/创建主会话。无父前缀时继承状态显示无主/独立而非失败。已存在的节点对话不随主会话删除或替换而删除。
- Side Talk：保留以主会话为父、当前完整前缀继承与独立语义；父归档缺失/未初始化时补轻量知识；不能把 Node Talk 当主会话。主会话替换时保留既有 Side Talk 归档语义，不改变 Edit Message。
- Node Talk 重置：单一“新建节点对话”动作，旧活动对话归档只读，当前主对话最近完整前缀+最新节点及作品知识初始化新活动会话；无主走独立路径。关闭保留；现有明确删除入口保持；运行中禁重置，确保唯一活动 identity 和失败时旧对话可用。旧归档可在现有历史列表读取，不新增历史面板。
- 每轮互动前轻量核对 N/S 及目标对象版本，与上次实际注入的版本比较，只变更时追加短通知和必要新节点包，不改写既有前缀，不静默换历史精确引用；明确当前/历史/已移除/不可用；涉及旧结论先查当前版本，显式历史问题仍按旧 ref。旧会话首次升级补一次轻量初始化，隐藏宿主消息并兼容编辑边界；不默认清空历史。
- 不改变 D7 分析方法、实体/导演专业逻辑、数据存储、原文或正式 N；不新增通用框架。

## 3 待确认 QA
Q1 推荐 C：无主时 Node Talk 独立建立，不创建主；有主保留继承。A 保持强制自动创建；B 无主禁止打开。
Q2 推荐 C：新建/重置归档旧活动会话（只读），保留关闭和明确删除语义。A 删除旧对话；B 只保留当前清理再创建流程。
Q3 推荐 C：历史不重写，发送前轻量版本比较，仅发生变化时追加提醒/必要节点更新，并支持显式旧版查询。A 每轮全量刷新；B 仅手动重置更新。
三项均为推荐候选，用户确认后实施。权限识别为必要技术条件，不新增业务授权。

## 4 验收计划
先受控回归：有/无主、空白新主、Side Talk、既有节点续接/重置/归档/忙拒绝、版本变化/历史只读、权限与前缀、刷新重启、N/S不变；领域与宿主及必要UI构建。再正式《玻璃房》war174-i5-d7（核对目标项目及正式 N@1 SHA），真实 Luna medium，依用户要求逐场景专业问答、原文证据及关联工具调用，记录实际输入/cacheRead/output/context、请求/耗时与初始化体积，未报记未知。保留先前首版 N 已知质量缺口，不在验收中伪造/自动重分析，主会话的问答测试明确仅讨论以免修订N；核对前后 N/S SHA。部署只重启相关宿主，保留 WAR-175，验证健康及页面刷新、重启后恢复，保存证据、Git和Linear，停靠人工体验。尚未执行任何代码修改、部署、Luna或DB变更。必要时对候选中独立分支权限/归档/缓存边界发起 Astra High 定向审核。
