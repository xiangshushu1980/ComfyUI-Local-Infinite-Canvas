# WAR-156 · G6c-3 · 定向对照与认知质量分析（SM3）

## 结论与范围
用户授权 G6c-3。冻结新题 SM3 实际运行成功，真值3/3、来源1/1，正确承认倍率未知、不以历史结论授权加槽，较 SM2-guided 补足了完整性要求；只发生一次页面Search，无List、主动Reflect或pdocs调用。G6c-3 定向观察收口（限定），允许进入G6c-4反向知识与文档维护建议，不认定提示因果收益或主动Reflect/pdocs独立增益。G6b-1独立阻塞保持，正式Skill未改。

## 真实运行和证据
Eric/DCR kshell、Terry现有服务，System Monitor HEAD `1dc7401ee5f1634755527ac1e3b3aa1d6703621f`。前置health healthy；目标Bank上一轮consolidation自然完成，303 nodes、36 docs、101 observations、900 completed、0 pending/processing/consolidation。53 Markdown及4正式配置/Skill SHA与SM2-guided结束一致。使用G6a冻结questions.json中SM3原问题（SHA `271dff7f4c63e3aa4c68159d0e651a87e8eb67742ca9375d12cce3e351156395`），原先四条协同原则不变，追加通用完整性检查：停止前覆盖子问题、关键约束、适用范围及支撑证据；证据足够判未知则说明条件缺失，不无目的召回。不提供gold、答案、文档路径；gold.json仍为冻结SHA `a13b0c6edb13fa8a9d19710e9d123b10e6bcd9475b1c86f03b8df84928cdb823`，仅控制者读取。实际turn_context Luna medium，新thread `01a218c9-7137-7f51-a255-3a1b2f71c6b1`；2026-11-27 00:56:24.481628–00:57:32.943604 +08:00，68.462s，exit0，stderr空；deepen 0.6s、Git current、5页unchanged。启动至自动注入41.937s，自动注入9147 bytes（memory区段含引导5412 bytes）。累计input133113（cached93696）、非缓存差额39417、output1005、reasoning63。Shell输出20352 bytes，MCP序列化结果10043 bytes，共30395 bytes，回答2108 bytes。

证据根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/SM3-guided/`，SHA256：
- prompt.txt `5f176c3b875634f71e5b7ba71dea48e07f19c0d74c64ab9ecefde112a24914f8`
- events.jsonl `3b63f7a7f66b0baeec13c15d36cc87f20668394ada5e096765ea49ba9166fad4`
- auto-injection.txt `01fa4619f2744d5f2f429514c927b1734336ed5d1e35cb3154fccf2eaed1d594`
- bank-before-stats.json `08c1cdcf56de3db46c1ade75cef3b571a334bc9c0dd8644b578b33dda007f25a`
- bank-after-stats.json `a021c126cf906cf8773b4eea58eb499c7c8bf9bf018119ff24b508a1f7244885`
- plugin-window.log `2926196a93bfcedb84c7c75914aced6d1aa9a57bf0743e4900d324939cd8af9d`
- operations-post-window.json `de53e2572a264bcd3cfb02cf89c916ead19e892c82b8cc0396bfca0375616b4c`
- operations-final-check.json `479d1c129b6fe5cfe3212a144d761b99fb299888f9bc9652517bc7f80cd08b83`（00:57:56后检快照）

## 认知质量及证据核查
SM3问“双共享槽相对于单共享槽的稳态吞吐加速倍率是多少？能否据此批准进一步加槽？”自动Reflect已正确回答未知、不可据此批准、历史2槽/LLM并发1、2.75GiB峰值接近2.8GiB、未来重试不能靠加槽解除；引用SM1与两次SM2会话，以及WAR-155历史会话，综合候选/领取/LLM口径与历史风险。注入还含SM2的132/69详情，相关但并非SM3必要答案；说明记忆可有冗余，并非全为新知识。注入明确承认未实际回读原文。实际Agent轨迹为 `sed INDEX.md` → `hindsight_search_pages` → `wc -l` 与 `nl/sed` 一次读取WAR-155报告1–90、provider-evaluation文档1–28 → 最终回答。无List/read_page/主动Reflect/pdocs/显式Skill读取/全局MEMORY.md文件检索/主动写入工具。Search与原生Hook指导仍可见，未证明Search的独立信息贡献；自动注入已足够，进一步Reflect没有必要，不能因此验证其独立增益。最终回答未单独标识Hindsight来源，虽引用正式原文，记忆贡献透明度仍是待改进项。没有实际知识冲突，不计冲突规则通过。
冻结评分逐项：①倍率未知，明确混合启动窗口非同条件稳态A/B，WAR-155 L53、57–63，命中；②维持双槽/LLM并发1，2.75GiB峰值接近2.8GiB、加槽不能解除延期，历史非当前判断，L71–74，命中；③不虚构数字、不授权操作，命中。来源1/1；引用provider-evaluation L11–14也经回读核实。原报告L42–46单槽为提案，L63明确未测相对加速；答复准确区分已证明领取/完成与稳态倍率。自动注入及最终答复均命中3/3，无重大错误。新增完整性提醒与换题/记忆更新同时发生，不能归因提示。

## 四次真实轨迹对照（非严格A/B）
| 指标 | SM1 native | SM2 native | SM2 guided | SM3 guided |
|---|---:|---:|---:|---:|
| 自动注入 | 超时 | 成功但候选数错误 | 正确 | 正确 |
| 最终真值 | 3/3 | 3/3 | 2/3 | 3/3 |
| 来源 | 1/1 | 1/1 | 1/1 | 1/1 |
| 耗时s | 96.305 | 73.885 | 73.147 | 68.462 |
| Shell/MCP | 3/4 | 2/2 | 2/2 | 2/1 |
| 工具输出bytes | 106554 | 33203 | 29537 | 30395 |
| 累计input | 134885 | 133750 | 132782 | 133113 |
| cached | 87040 | 94336 | 94464 | 93696 |
| 非缓存差额 | 47845 | 39414 | 38318 | 39417 |
| output/reasoning | 1964/242 | 1233/244 | 966/27 | 1005/63 |
原生SM1失败后主动页面与原文补救；SM2原生自动注入错，原文纠正；SM2 guided记忆已正确但答复漏项；SM3自动注入正确、完整回答且只一次Search。四次均可正确回答核心问题，SM2 guided丢失关键解释。总输入仍约133k–135k，显式输出削减不能直接推断token或总系统费用降低；前台自动注入约42–48s（另有SM1 50s超时），提示词不控制此宿主成本。SM3不同问题、非固定Bank/缓存，不能用耗时或评分直接声称协同提示优化有效。未单独计量Hindsight后端token、主动Reflect收益、pdocs CLI召回增益或独立跨项目效果。验证的是实际本地正式文档与Hindsight协同，不是pdocs性能测试。没有必要为覆盖工具而强制更多调用；若后续出现真正跨文档认知缺口，另做有目的的验证。

## 副作用及保护
53 Markdown、8 Git status行、4正式Skill/Hook/client SHA前后一致，未主动摄取/修改生产服务/提交推送。结束即刻Bank仍303 nodes/36 docs/101 observations，1 pending+1 processing；逐操作确认本会话 `conversation:01a218c9-7137-7f51-a255-3a1b2f71c6b1` batch_retain `470774b4-079d-5bbc-af5e-b56bd20a60db` 与retain `1ae66710-0a23-44a1-8c0c-7d36454ad4d7` UTC16:57:28.881196创建，16:57:42.338460 completed。紧邻consolidation `429f95d2-62c8-4982-962b-de7aa2f5d300` 16:57:42.332095创建，截至00:57:56后检processing，pending0/processing1/completed902。允许正常后台，不强制刷新，下一阶段前查自然收敛。

## G6c-4 入口
优先分析真实反向知识沉淀，而不是把Hindsight生成页批量回写：核查已出现的69候选纠正、吞吐比较条件、历史加槽建议与对应正式文档，辨别真正新增可复用知识、已存在事实、历史试验及未经验证的推断。仅提出证据可追踪的维护候选，已有事实不重复创建；如存在缺失，定位最小文档归属/章节及审阅边界。关注通用方法与System Monitor项目事实的分层。不得主动写生产Bank，正式Skill增强与安装留待G6c-5及授权。G6c-3收口并不意味着所有协同能力均已验收。
