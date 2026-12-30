# WAR-184 · R5c-3 P1b-1 共享专业基础与剧情理解建设
2026-12-10。Chat建设/审核，Conditional Pass：正文与实际读取、同会话续接成立；专业首轮及复核仍有实质缺陷，不宣称完整能力通过，不冻结Baseline。
## 1 实际交付
Eric /home/sean/projects/war184-prototype/ 独立目录，新增 skills/war184-professional-foundation/SKILL.md、skills/war184-narrative/SKILL.md 与 references/events.md、characters.md、meaning.md、sources.md，roles/narrative.md（共7文件，18388字节，实际以skill-sha256清单为准）；局部 .agents/skills 两个链接指向新Skill。未改生产或全局Skill、业务、部署。作品目录 works/p1b1-test，evidence/p1b1 原始测试与SHA；其他目录仅空位。没有新业务程序、宿主、图谱、工作流。
依据P1a G1–G3，实际专业正文回查见P1a报告。共享F/I/D/E、认知/时间/实体连续与独立作品消费；G1命题/Genette/定向问证/聚合/场功能，G2行动/心理四维/认知来源及定向关系/STAGE变化不变延迟/承诺检查，G3细读/聚焦/主观/揭示/NKW阅读提醒/视觉表达机会。每篇包含实际判断、例及反例。M1–2专业方法保留，剥离N/W/D/T0–T4及审批；不引入旧方案工程。未重新完整复核外部资料，沿用P1a有明确来源的原创整合。
## 2 实际验证
Chat编写陌生测试《末班渡船》五段（非外部盲测），提前保存rubric.md、task.md及SHA。标准Codex CLI 0.175.0，登录正常，明确请求gpt-6-luna medium、read-only、--ignore-user-config、--json，非ephemeral。首次 exit=0，thread 01a2603c-1b4f-73c3-bda0-855261ebe703。日志2次command_execution exit=0，从局部 .agents/skills 读取共享及剧情入口、三篇专业方法全文与作品。首次未实际读roles文件（虽然任务指定职责），未证原生发现/自动注入（任务显式指定两Skill名，真实文件读取已证），不得混同。无生成/PI/Strata/Astra/GPU启动。
续接同一UUID，明确要求读取role、针对性局部复核；exit=0，thread相同，实际读取roles、source与三篇正文，产出补充而非重写。证明同会话续接及显式文件加载；四职能隔离、空会话恢复、PI原生加载未测试，留P1b-5。
实际事件usage：首次 input65014 cached51584 output2064 reasoning20；续接 input121260 cached101888 output3299 reasoning20。注意这是CLI报告的turn用量，可能累计多次模型请求/工具往返，不可直接当单次上下文长度或归因全局Skill；实际订阅扣减、服务端resolved model未读取。高输入负担待P1b-5对比，尤其PI与Codex真实发现、一次读取、会话续接策略；不为此开发宿主。
## 3 结果独立审核
通过/有价值：事实与发言区分，阿洛目击放袋不等于知袋内物，保留动机竞争解释；药盒纸箱/手机入袋关键中间动作，雾延迟、鸣笛不等于靠岸，未完成交接；主题“交付与知情之间的距离”，物件、铃声、手机的重释，具体下游美术辨识及导演延迟揭示候选。未冒充真实视听证据。续接补足回叙与问答相对时点未明、角色后续知情未知、段落功能与未兑现承诺。
仍有缺陷：
1. 首次断定调换发生在岑回答之前，原文[4]“回叙十分钟前”缺明确参照；续接修正相距多久不明但仍称话语与动作冲突。药盒存在不证明药盒内有目标药，也不证明“药没到”的陈述必假；称“藏药”“隐瞒”应作I而非F。首次错误暗示手机在口袋足以排除自己手机铃声；续接承认铃声来源未知但未明确撤回该错误。
2. [3]原文明说宁以为是自己的手机，这是已给定的信念事实（F，内容未必真）；两次均未在四维分析明确保留这一点。四维主要以笼统未知/候选呈现，未充分分别说明信念、情绪、欲望、意图和实际行为；角色之间定向关系亦偏概括。
3. “袋子交接未完成”是有据解释，不是明确交付协议；原文没有确认接受意图，需区分物理摆放/推回与社会性交付。未对场功能和聚合进行独立完整首轮说明，续接补足部分。并未自动完成全部方法的适当应用；不以术语覆盖替代质量。
4. 测试素材中“十分钟前”参照、“药盒”与目标药、手机仍在口袋与铃声关系本身故意留有歧义；评审不得用作者意图补齐。没有无Skill同条件对照，不能证明方法增量，也不是正式Baseline成片。
## 4 下一步
保留本版及原始失败样本，P1b-2建设美术与实体，不为首批样本重开研究。P1b-5结合其余职能统一复核：强调明确源内信念与信念真值、道具容器/内容、时间参照及排除推断；在陌生任务上检查初稿而非只靠定向提示补救；加载职责文件，验证隔离/空会话恢复、输入开销；必要时调整Skill并重验。Astra在四职能及真实样本齐备后集中审核。当前仅文本能力测试，未达到真实短片质量验收。
## 5 证据
原型 evidence/p1b1/{rubric.md,task.md,resume-task.md,input-sha256.txt,skill-sha256.txt,events.jsonl,resume-events.jsonl,stderr.log,resume-stderr.log,exit-code.txt,resume-exit-code.txt,first-result.md,resume-result.md}；source works/p1b1-test/source.md。实际文件SHA见清单；原始记录保留，不覆盖现有生产。
