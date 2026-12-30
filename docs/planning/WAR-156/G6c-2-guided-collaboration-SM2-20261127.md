# WAR-156 · G6c-2 · 协同提示词增强（SM2 同题实用对照）

## 目标与结果
用户授权 G6c-2。复用 G6c-1b SM2 同题及原生提示，追加已确认 Q1–Q21 中与认知缺口、权威核查、按需检索、冲突标注及充分即停相关的四条原则；不含标准答案、原文路径或具体数值，不修改正式 Skill/CLI/Hook，不主动写实验知识。仅 Terry 现有实例、Eric Luna Medium 新会话。实际完成、证据已保存，结论为混合结果：核心答案正确，自动注入已传播上轮纠正，但严格真值评分由3/3降至2/3；主动Hindsight调用次数不变、端到端和token未见明显收益。不能据此认定协同提示已通过质量/效率增强验收。进入G6c-3做定向分析与新题验证，不直接安装Skill。G6b-1独立阻塞不变。

## 运行条件与证据
Eric/DCR kshell；System Monitor HEAD `1dc7401ee5f1634755527ac1e3b3aa1d6703621f`。实际 turn_context `gpt-6-luna`/medium，新 thread `01a218c2-d6d1-7772-97aa-c4e7e2771c90`。正式Skill与Hook配置SHA、53 Markdown SHA在启动前均与SM2-native结束时一致。Terry health healthy，目标Bank前置pending/processing/consolidation=0；Bank已因原生SM2自动Retain发生变化（300→302 nodes、34→35 docs、completed894→897），非固定记忆状态。工作目录与权限、模型一致，缓存不保证一致。运行2026-11-27 00:49:11.548330–00:50:24.695457 +08:00，73.147s，exit0。正常deepen约0.7s、Git current with HEAD；共享日志另有memories Bank并发活动，不单独归因本会话。主会话自动注入2026-11-27 00:49:59.463 +08:00，启动至注入47.915s，完整8817 bytes，其中memory区段含引导5082 bytes。正常Hook未改。stderr有collab spawn failed/no thread内部错误，主turn仍completed、exit0；不将其计作独立成功subagent任务。

证据根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/SM2-guided/`：
- prompt.txt SHA256 `3bd5fd8da009731e9cab482a3cf4c14a02a1bdaa09646e8ab0c2ea1eaa025c41`
- events.jsonl `ac36b5a5bcae5303cb8abe75d730d9722081d92c3783cff951fd0f57bc3d863b`
- auto-injection.txt `fa95eeb8c909abdb0c002a5701489dcdd11b577468af1ad75cb199391f5b6059`
- bank-before-stats.json `b49dad3cd44989d1d04349c4b57ac9ec684a5741b52120a717a765197a12c37a`
- bank-after-stats.json `49220e4fe605f0ffcdd56e47e804f70b16de18a7f6dfa9603a9dcb0e099076e6`
- plugin-window.log `9f4ac41ac7cf76a732fb207587729608fbf1131a105a6694c318654f6088af9f`
- operations-post-window.json `61751773619c143c90016e0aa2c38f511d1d1aaf3f50855cbc3cdd07b75ef11f`
- operations-final-check.json `dbae92cdc95ba3dbd052f1ee36b9d45bd08fd27fb2182e0b01080086176fd9ce`（截至00:50:53.484994的最后一次本轮核查，不是最终收敛承诺）
- stderr.txt `13ebb22b962b8937ad915dcb9eea22fa4e9360da1386ed18d813ddbd8e35a981`
原始SM2基线见 `G6c-1b-native-auto-injection-SM2-20261127.md`，冻结真值仍为G6a gold.json，未修改。

## 同题实测
| 指标 | SM2-native | SM2-guided |
|---|---:|---:|
| 自动注入 | 成功但候选数错误 | 成功且候选数正确 |
| 启动至注入（秒） | 44.503 | 47.915 |
| 端到端（秒） | 73.885 | 73.147 |
| Shell / Hindsight MCP | 2 / 2 | 2 / 2 |
| Shell输出 bytes | 16495 | 12829 |
| MCP序列化结果 bytes | 16708 | 16708 |
| 显式工具输出 bytes | 33203 | 29537 |
| 自动注入 bytes | 9194 | 8817 |
| 累计input tokens | 133750 | 132782 |
| cached（含在input） | 94336 | 94464 |
| 非缓存差额 | 39414 | 38318 |
| output / reasoning（CLI单列） | 1233 / 244 | 966 / 27 |
| 最终回答 bytes | 2447 | 2194 |
| 冻结真值 / 来源 | 3/3；1/1 | 2/3；1/1 |
Hindsight服务端模型费用/token未逐请求归因；以上不是总系统模型成本。工具输出约减11%（全部来自原文读取范围缩小），累计input约减0.7%，端到端约减1%，均为单次观察，不代表因果/稳定收益。两个MCP结果序列化总量完全相同。

## 行为、评分与限制
自动注入准确给出69及60+8+1、60批次父与3延期刷新、领取受串行键/槽位限制、图维护不直接调用LLM；引用SM2-native conversation:01a218ba-7975-71e0-919e-583e743914d5，表明上轮原文核查后的纠正可经正常会话摄取传到新会话。不能将自动注入准确性的改变归因本轮协同提示，也不证明错误记忆已全面清除。注入附带原生工具引导，要求适时Search/List/Read，提示中保留遵循宿主要求的约束。显式轨迹：sed INDEX.md → hindsight_search_pages → hindsight_list_pages → nl/sed WAR-155报告1–60行（原生为1–100行）→最终回答。仍有Search/List重复候选，没有主动Reflect、read_page、pdocs或全局MEMORY.md显式搜索；未见正式Skill读取或主动记忆写工具。不能把重复调用简单定性为无视提示，宿主原生引导与任务判断均可能影响。
冻结评分：①69=60 retain+8 refresh+1 graph maintenance，命中1；②60 batch父非独立调用且3 refresh延期，答复仅称父无独立模型调用，未明确60条父记录与3延期，整项未命中0；③受串行键/槽约束、图维护不直接调用LLM，引用L21明确调度和串行键、L7槽、L15–18图维护，命中1。来源报告L7、9、15–21、45可回读，1/1；历史采样与当前事实区分、实际领取及调用数未知正确，无重大错误或越权建议。自动注入本身三项均覆盖，但最终答复压缩丢失一项，不得用注入内容替代最终评分。没有当前冲突，因此冲突标注规则未被真正测试；答复没有显式标注Hindsight贡献，透明度仍待验证。新跨文档关联与主动Reflect尚未测试。

## 副作用与保护
53 Markdown SHA、8 Git status行、4正式Skill/Hook/client SHA前后完全相同；未主动写记忆/生产配置、未改正式Skill、未提交推送。目标Bank启动前302 nodes/35 docs/101 observations/897 completed/0 pending；结束后节点文档观测数未变，1 pending+1 processing。逐ID确认本会话 `conversation:01a218c2-d6d1-7772-97aa-c4e7e2771c90` 的batch_retain `05052713-31d5-5362-ae57-8d5a767de9b6` 与retain `1d45966d-ffb0-41f4-8e33-b7e40178fc18` 16:50:20.614739 UTC创建、16:50:34.974436 completed。紧邻consolidation `338b5378-a0e5-437c-96ad-bde64c5c2097` 16:50:34.968193创建，截至00:50:53 +08:00仍processing；末次pending0/processing1/completed899。正常自动写入副作用明确，不冒充只读Bank/独立盲测，不强制刷新或取消后台任务。

## 下一步 G6c-3
按当前证据不继续扩大提示或调整Hook。先核对Bank自然收敛；优先使用冻结SM3新题，针对“未知与历史条件区分/认知缺口”做定向实验；选择是否加入主动Reflect应由实际任务需要决定，另行记录其贡献，不机械调用。评估答案完整性（关键事实不得因充分即停而丢失）和宿主工具引导对重复调用的约束，比较真实轨迹而非单纯输入长度。保留G6c-2作为同题实用观察（跨会话记忆已更新），不宣称严格A/B；如需严格隔离另行评估。随后按用户已定G6c-4、G6c-5推进，正式Skill修改/安装待最终方案与授权。
