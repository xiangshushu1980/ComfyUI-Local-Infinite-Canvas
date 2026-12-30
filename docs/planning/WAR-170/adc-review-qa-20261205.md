# WAR-170 ADC · Astra High 审核吸收与待确认 QA
2026-12-05。候选 adc-candidate-20261205.md；审核 evidence/adc-astra-review-20261205/review.md。HEAD 0c4b62d4622333bf8299f8b658d8f8fcb5ab9dd3。Astra gpt-6.2-astra high，18:47:42–18:50:34 +08，172秒，exit 0，Conditional，2 P1 / 2 P2 / 1 P3。只做设计，不实施。主协调者吸收如下，非二次独立审核。
## 处置
- P1 唯一权威：接受保留现 N 快照/完整首次 Process stage/Coordinator 结算；首版局部 typed patch 只改已有 ref，程序从明确父版合成并整体校验完整 N，单发布点、幂等及父版冲突；Markdown 独立专业知识及程序化 N 展示，禁止同事实双写。长期 Markdown + 最少结构化依需求逐域设计，不提前迁移 N，不重复 W/D 全部设计。
- P1 上下文：接受首版 append-only，不裁剪原生消息或 provider metadata。保留 Skill 和原文精确复用契约；新增范围读只证明该范围。后续 checkpoint 单独验证，明确终态、未决/失败线索、归档和新上下文回读。Side Talk 保留现有继承/隔离，工具集不同，缓存公共前缀实测。
- P2 身份：接受避免重编旧号、跨命名冲突。用户已确定 uint32 按作品/类型递增不回收，保留为 ADC 新业务身份原则，不因审核删除；首版已有对象局部修订沿用原 ref（以 N@版本+对象限定），不扩大到旧 Director scope 重构。新增对象的程序分配、历史占号、幂等、2^32-1边界与跨命名空间统一解析为后续新对象接入前置，未确认不重编旧数据；与用户确认首版是否提前实施分配。内部 UUID/SHA 不暴露。
- P2 工具：接受轻量 facade；初始化、目录、分项读、回执只返回业务 ref、真实版本、状态、必要错误。程序保留真实底层 receipt/目标；NPC 不依赖模型可见回包中底层节点 ID。source 锚：明确冻结版本+唯一短片段/范围，重复歧义则要求定位；程序校验 UTF-16。现完整首次 stage 对应的 SHA/role/approved 等确定性字段由宿主构造，若改原文工具复用契约须另外验证；首版保持完整原文工具兼容。R5 不变。
- P3 缓存：接受每请求口径/整轮分列、同模型同工具集同任务对比、缺统计未知、缓存不设 PASS 门槛。真实会话的 14023/3274/cacheRead=0 为整轮数据；不证明压缩收益。已保存只读档案统计 actual-archive-metadata.json（不含原文、私有 reasoning 内容）。
## 用户 QA（待确认）
Q1 现有 N 首版：A 保留完整 N 权威/局部 patch/程序化 Markdown 展示，独立 Markdown 存专业笔记（推荐）；B 立即将 N 正文权威迁往 Markdown 并重构现有编译/投影。新 W/D 仍按 P1/P2 最少结构+正文设计。
Q2 身份推进：A 新对象开始实际创建前实现 uint32 按类型程序分配；已有引用继续带 N@版本解析，不重编旧 Director；本轮首版仅修订已有对象（推荐）；B ADC 首版一起统一专业对象分配及映射，仍不迁移旧实验数据。二者均坚持已确定 uint32、永不回收。
Q3 上下文：A 先精简源头、append-only，保留原生 tool exchange，手动新建会话和现有 Side Talk；请求级实测后另定 checkpoint（推荐）；B 首版加入手动 checkpoint 并独立验证 provider 重放、业务复读和缓存，禁止自动逐轮压缩。
## 后续
用户 QA 确认后写正式 ADC 冻结稿、更新 Linear 权威入口，再 D1 分支节点、D2 节点交互、D3 NPC 表现。此时只完成设计，不直接实施 ADC，不抢跑 E2。验证计划：N SC3 局部修订、旧版本读取及父版冲突、Side Talk 事实/未知/前序依赖、同版恢复/布局/NPC 目标；真实模型请求级统计与工具体积。保留 P1/P2 四消费视图及原有 R5 语义。未运行实现测试/真实专业模型/GPU，未变更代码/作品/服务。
