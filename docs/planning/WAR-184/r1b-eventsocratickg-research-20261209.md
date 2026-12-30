# WAR-184 R1b · EventSocraticKG 初轮研究（2026-12-09）
用户授权进入下一研究对象；R1a NKW 两轮研究收口，不表示架构采纳。
NKW 作者补充：Qiuyu Tian 第一作者，12位作者，东南大学、北京中关村学院、南京师范大学、ZhuiWen Technology；与 STAGE 作者高度重合。研究目标为长叙事理解，非确认的商业产品。未发现退出/停止维护公告，不推断原因。来源 https://arxiv.org/abs/2606.05724 https://www.alphaxiv.org/abs/2601.08510v6 https://paperity.org/p/373979265/narrative-knowledge-weaver-narrative-centric-retrieval-augmented-reasoning-for-long-form
## R1b 证据与成熟度
William Rosengren, KTH Royal Institute of Technology; AKBC 2026, 2026-10-28, pp108–127, DOI 10.18653/2026.akbc-1.9. 原论文20页 https://aclanthology.org/2026.akbc-1.9.pdf ，官方入口 https://aclanthology.org/2026.akbc-1.9/ 。已核正文、p110/p113截图、算法与实验。未发现对应公开源码、版本、许可证或独立复现/社区评价；SocraticKG是不同系统，不能混同。以下为论文设计/作者实验，不是源码验收。
## 方法
§3.1–3.4 / 算法1–3：实体、事件两种节点；参与边、事件间因果/时间边，无实体间直接边。10实体类、12事件类、9关系类。2000 token 窗、400 overlap；每块三次LLM：5W1H自包含问答（非六字段配额）、从QA提取实体（name/type/aliases/description）、QA与实体列表提取事件/段内关系。程序构造参与边（含名称匹配fallback），稳定块ID。跨块实体和事件分别以完整描述embedding聚类，LLM确认，阈值从高至低扫两轮，合并后重新嵌入；事件阈值更严格，重复行动不应合并；重写canonical IDs。实体旧向量保留指针，事件旧向量移除。未确认跨段直接建立新因果边，主要靠合并连接原有段内图。
查询：一次问题embedding，事件/实体双路召回，实体邻接事件，再事件间无向2-hop扩展，预算裁剪，返回实体、事件、关系描述表，不返回原始chunk且检索阶段无生成LLM；最终答复仍用LLM。确定性ID查询如实体事件链、共同参与、已记录因果路径可程序执行；并不保证全局时间排序、事实真值、认知/观众状态或完整证据。作者说明结构查询价值未用QA实验直接测量。
## 钥匙案例（人工示意）
老林、钥匙、铁盒统一身份；9点放置、10点取走是不同事件；小明目睹放置、中午老林否认、下午小红见空盒并怀疑小明；第四场回叙10点。5W1H问答明确谁/何事/何时，未知地点和动机不得补写。共同参与查询：老林+铁盒→放、取；钥匙事件链→放/取（是否抽取发现的关联取决于图）；小红+小明共同提及不等于共同在场。实体参考：同钥匙/铁盒、有/无钥匙状态与取出动作；导演：知道真相的事件在第四场表现，不能把叙事顺序混为事件时间。该系统无原生观众揭示线、命题真假和视觉连续性保证，需原文/专业分析补充。
## 实验与代价
5部书332题，主评判Sonnet4.6，两其他模型Qwen3-32B/DeepSeek-V3.2重评同一批答案（非独立复现）。Table4 by-Q / post-cutoff TTK：LightRAG 7.33/7.48，eSoKG 7.21/6.74，E²RAG 7.12/7.16，LightRAG-15K 6.73/6.53，pureLLM 4.70/2.47（无检索且无全文，不是全文强模型基线）。eSoKG强于一致性，叙事/主题较弱；未见新书上总体领先。Table6 HP构建tokens 3.27M vs 1.34M/1.12M；Table7每问总token 14867 vs LightRAG 28867 / E²RAG 15534 / 15K 14516；检索LLM token 0但embedding及回答仍有成本；相对全量LightRAG约140问才回本，短片未验证。附录C 10个主角只有5完全合并，其他有残留节点；无合并准确率独立测量。
## 与NKW/Canvas的关系
NKW强调情节/叙事线与分层取证；eSoKG强调事件作为实体关联中介、局部状态变化与程序查询。Canvas已有统一ID、事件/时间/claim/reveal/源锚；可研究5W1H覆盖检查、双路事件召回、实体/事件分别消歧、共同参与查询，未证明必须改Schema或删除实体间关系。保留原文回查，尤其短片全文可读；不以无原文查询为产品原则。强模型(Luna级别)全文+Skill与轻量索引对照未做。未启动模型/GPU/Astra，不改代码，不自动进入R2。
