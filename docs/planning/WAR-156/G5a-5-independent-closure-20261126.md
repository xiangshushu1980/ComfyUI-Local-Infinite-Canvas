# WAR-156 G5a-5 独立新会话接续验收（2026-11-26）

结论：G5a-5 局部功能接续 PASS，G5a System Monitor 样本收口。用户新会话只给 WAR-156、阶段和 Eric Hotmail；当前 ChatGPT 直接读取正式 Skill、Linear 正文及最近评论（0），按入口获取 G5a-4/G5a-2b 收口与冻结证据。项目会话环境仍可能有历史摘要，不是严格清空记忆或隔离盲测；现场判断依本次原文及 CLI 证据，不调用 Codex。

## 机械验收

Eric 单树 /home/sean/projects/system-monitor-shushu，HEAD 1dc7401ee5f1634755527ac1e3b3aa1d6703621f，正式 pdocs bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，默认 PDOCS_CACHE，固定 docs/knowledge/reports/research/jev 四 scope。原 G5a-2b 和 G5a-4 JSON 文件 SHA 与 Linear 一致。以相同 root/tree/scope/limit=50 分页 changes --checkpoint（offset 0、21）完整结果逐项等于 G5a-4 repeat，COMPLETE，4 unchanged、41 added（未接受，不是历史新增）、0 modified/deleted/unknown，revision 572f088b1fb1f65a1e8769025652f7347461db2daae4203df55ef5417bd3c2b1。含 AGENTS 的46 Markdown 文件路径与前后 SHA、既有 Git WIP 状态均一致；git diff --check 返回0。历史 §6–6.5 原始区段直接重新计算 SHA f3c41b8f14f0033138d38be25792096af33ea3944668780e7b4bc727ec7bc3d4；原始完整备份本轮未重新读取。只读核验未 refresh、confirm、init 或修改业务正文/导航。

## 知识与边界

AGENTS 与 INDEX 确认项目实际约定和四 scope；INDEX、现行运维、Provider 可复用方法、历史实验入口互相引用且职责明确。现行 Codex/双共享槽是 11-25 最近有据配置，不是此轮实时采样；旧 OpenRouter/TokenHub、单槽及临时关闭 Worker 不当作现行。重读 WAR-155 报告相关原始摘录，重新对照 G5a-4 已写入方法：operation 总数、候选可领取、实际领取终态、LLM 调用、同 Bank 父子聚合、延后与失败、吞吐不能由 Pending 下降推断，均已覆盖；没有新有效输入，原位知识不重复写。此为已有证据的独立语义复查，不是独立新产生外部输入的去重试验。无新增知识记录，仅本任务验收证据。无需重新全库链接审计；继承 G5a-4 的冻结结果，不声称本轮审计重跑或全仓通过。

## 成本与限制

实际加载的两主 Skill 19559 bytes、M2 11152、operations 8146，共38857 bytes；当前 Issue description 7554 UTF-8 bytes（接口重复 text 字段及包装不计，收口前回读另计）；两份交接全文 5757 bytes。业务全文 AGENTS+Provider 方法 5269 bytes；业务摘录及 WAR-155 匹配行 13695 bytes；先前结构及匹配行输出 10941 bytes（含部分重复摘录）；完整 changes 两页原始 JSON 15553 bytes / 0.282s，本机脚本核对后仅输出摘要给模型。两份旧冻结 JSON 共103593 bytes 在本机解析/校验，未全量注入模型。字节为文件/命令输出分类统计，含重读，未计全部连接元数据、DCR 包装、额外工具输出及最终写入/回读，不是实际 tokenizer 或端到端账单。对照 G5a-2b 三核心正文38911 bytes，当前局部读取降低全文依赖，但目标和输入不同，不宣称总耗时/Token 节省。Skill 自身及重复结构输出成本值得 G5b/G5c 继续观察；暂不修改 Skill 或 CLI。

证据：G5a-5-independent-evidence-20261126.json SHA256 0d1cf892c8cf744988bddc833c1829222931c86d22ff4a1446ed585618391530，完整分页、46文件前后SHA、清单、Git状态及核验项。

下一步 G5b：Unity Agent Knowledge 真实项目适配，先核对项目入口、Git/worktree、WIP、现行 Skill/CLI、独立范围和可证基线；不继承 System Monitor 的接受状态，不默认全仓扫描/确认。保留 G5a 41 pending；G5c Canvas Lab 和 G6 后续按任务推进。未修改 Hindsight、Ledger、生产服务，未提交/推送；证据及报告在 Eric 本地，非异机备份。
