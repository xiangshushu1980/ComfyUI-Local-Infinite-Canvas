# WAR-184 · R5c-2d E5 · 旧工程复杂性与复用边界核查
2026-12-10，Chat定点核查及E1–E4综合，Conditional Pass（供E6独立设计，不冻结）。最新用户明确决定：“之前的那套可以完全重新设计。” 此决定优先于此前兼容/最小修改的假设。
## 1 版本与范围
systemd canvas-lab-web.service active MainPID440，发布90ae2b8；V1开发工作树 war-159-i4e-v1-20261204 HEAD 0ce98ac。旧研究目录只作文档入口。ai-director/src、server/src/models、director插件src定点diff共31文件5755增/207减（含测试，不能直接等同生产代码规模/质量）。未全面复查每个开发提交。首条组合命令被工具安全检查拒绝，未执行，后续定点只读查询成功。无Worker/Astra/Strata调用。
## 2 实际复杂性及耦合
发布目录相对路径 packages/ai-director/src/director-domain：DomainStore(store.ts:124) → TaskStore(task-store.ts:22) → GateStore(gate-store.ts:22) → AuthorizedStore(authorized-store.ts:17) → RevisionStore(revision-store.ts:21) → TakeManagerStore(take-manager.ts:58) → ServiceStore(director-service/runtime.ts:72)。共享DB及方法，非独立服务。个人运行 personal-canvas-pool.ts:19–43恢复Story绑定，创建professionalText/scriptStage的DirectorRuntime，workflowRunner为deny-runner；旧nativeH3固定流程接口存在不等于当前个人profile实际可运行。原生Canvas生成另走E3所证路径。
- runtime.ts:552–572固定阶段入口要求源、N父版、冻结目录、契约与Skill SHA，编排tasks/deps及workflow grant；:574–580旧整体分析入口；:780–812旧生成要求Plan Gate、Segment、manifest、batch；authorized-store.ts:99–146批次与GPU lease。旧任务图与逐层批准不是新专业方法必需。
- server/src/models/director-text.ts:672–790阶段绑定、重试及配置hash；:1038–1052已有stageDefinition与agentDefinition分支，共用ToolLoopAgent。:394–397 mainWrite将正式保存绑定当前角色主会话；:956–962交互画布工具受限。新设计可重选宿主、角色、权限和上下文组织；不预设必须沿用这套professional runner或以最少代码改动为目标。
- plugins/canvas-lab-director/src/operator.tsx:118,167,184,196旧角色及Gate UI；tools.ts:10,40旧context查询；旧UI不作为新流程强制约束。
- E2已证S/MD来源与版本、对象/Blob、资产库；WK/CP和CD依赖script/N；旧RevisionStore及TakeManager包含精确依赖、失效传播和人工审核门槛。E3已证普通Canvas Agent具备生成和图片感知，专业Agent缺接口；E4已证单媒体播放、取帧、技术处理，缺粗剪与合成。应按新设计重选能力，既可复用原语也可替换专业数据中心和执行路径。
## 3 实际数据只读证据
同E2定位5个domain.sqlite，mode=ro/query_only，0错误。合计 processes16、tasks19、attempts19、task_deps3、workflow_grants19、revision_edits1、script_sources4、script_candidates10、MD版本4；generation_batches/resource_grants/attempt_permits/plan_reviews/plan_decisions/task_revisions/take_assessments/take_choices/creative_decisions均0。相关表均在5库存在。只说明当前检查范围中实际持久化使用，不能推断历史其他数据不存在或功能无价值。没有删除、迁移或改写记录。
## 4 E6设计边界（用户最新决定）
新专业创作体系允许完全重新设计，包括Agent形态与职责、Skill组织、工作流/Coordinator、作品知识结构、产物/引用/版本模型、工具调用及交互。既有体系作为工程能力和经验候选，而不是架构约束；不要求兼容旧N、阶段、任务、Gate、专业角色或旧Schema，也不预设必须重用DomainStore、professional runner。复用优先仅在简单可靠且服务新目标时；不要因历史投入保留无必要复杂性，也不要因重设计权利而重造已满足需求的原生Canvas、成熟工具、模型后端、媒体库、身份与存储原语。用户决定授权重新设计，不授权立即删除旧工程、数据、上线或迁移。独立新路径、保留旧版本/数据、何时迁移/退役需后续决策。
建议从新短片创作任务反推最小充分系统：A+原文+专业方法+必要可定位依据与采用决定为第一候选；B同素材同方法同模型近预算比较共享理解价值，C只按实际痛点；专业分析为持续能力非固定阶段。保持真实生成、媒体感知分级、粗剪/成片、局部修订与用户视听反馈。程序处理确定性机械工作、资源互斥、文件引用/提交、版本冲突与可复现渲染；Agent负责专业判断。不可把移除旧多层Gate理解成取消GPU互斥、用户授权、任务状态、失败恢复、数据完整性等真正工程保障。
## 5 分类供独立设计
- 候选复用：原生Canvas/普通Agent生成工具及图片查看、模型路由与登录、后端生成与资源互斥、媒体资产/播放器/取帧、FFmpeg、版本/来源/CAS/幂等原语（不指定旧存储实现）。
- 重新设计：专业Agent与方法消费、作品数据及决策组织、专业工具/创作执行、职责及会话协作、实际媒体引用、局部修订；必要时替换旧专业模块。
- 真缺口：专业创作到生成/真实媒体感知的闭环，声音身份及素材关联，最小剪辑方案/粗剪/最终渲染；E3/E4限制仍有效。
- 暂不作为Baseline必经：旧N强制产出、T0/T1/T2/T4固定阶段、全任务DAG、多层创作Gate、强制Take双审、旧专业数据投影与符号体系；历史数据仍保留。
## 6 下一步
E5 Conditional Pass。新对话进入E6，Astra独立主导候选工程设计，Chat组织、比较及审核；先读本报告、E1–E4与R5c专业设计结论，不默认重读历史。先选新体系再决定复用/替换，不以减少旧代码修改量为唯一目标。明确现有部署、开发差异、真实验证未知，实施与真实生成须后续讨论，不在E6擅自实施/删除。
