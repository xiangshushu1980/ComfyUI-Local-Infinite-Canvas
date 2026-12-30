# WAR-156 G5a-1 / G5a-2b 真实维护基线（2026-11-26）

结论：局部主题基线通过，非全仓接受。Eric DCR Hotmail，ChatGPT 直接执行。生产 pdocs bbf61a4412915a076a2cbd3d19a67d1bee72c9ef；System Monitor 单树 /home/sean/projects/system-monitor-shushu，HEAD 1dc7401ee5f1634755527ac1e3b3aa1d6703621f。固定 scope docs、knowledge、reports、research/jev，默认 PDOCS_CACHE；AGENTS.md 单独保护。依据 G0d、G4e、G0b 及正式 Skill/M2。未继承 G4c 合成状态。

初查 UNINITIALIZED，显式 init --empty，revision 5f9bb2fbc6a524a83a91484cf15d0f7fc36f3bb7e2c8b4ca85972829468e7b67，0 accepted、45 待核。完整 changes 三页（21/21/4 含排除项），45 changes，0 unknown。核对 G0b 原记录、实际正文、INDEX、WAR-155 槽位摘录；现行运维、专业方法、历史证据职责合理，双共享槽与旧单槽历史并存有明确时间语境，无新增有效知识，不编辑。历史原区段 SHA f3c41b8f14f0033138d38be25792096af33ea3944668780e7b4bc727ec7bc3d4，原完整备份 SHA 8421fa21f256669edcff4778f8fdc98e7687bba679c8e0666a32aaf128c1a351 均现场复核一致。未重新采集 Terry。

正式 Lychee 0.24.2 offline COMPLETE，45/45 文件，0 broken、timeout、诊断错误，71 外链跳过（未证外部有效性），git diff --check 无输出。显式确认四文件 INDEX、运维、方法、历史依据；其余 41 保留 pending（不是历史新增）。确认前完整分页与文件 SHA 校验；确认后完整分页与预期差集一致，46 Markdown SHA 前后不变（含 AGENTS）。新 revision 0948065018c8c9457c3a019c5d6635cf976f56b705e96de672ddf69d7d10a33b，unchanged 4，added 41，modified/deleted/unknown 0。

证据：[G5a-2b-baseline-evidence-20261126.json](G5a-2b-baseline-evidence-20261126.json)，SHA 8c505c304fa57a60cc24d4af0765fa5452d9184e6aa4a630a3845d4e5705b710，包含完整确认前后分页、明确接受 SHA 与全 Markdown 清单。审计摘要为现场观察，不是完整原始审计输出。

成本：两个主 Skill 19559 bytes、M2 11152 bytes，合计 30711 bytes（另有本轮 operations.md，未计入）；三核心正文 38911 bytes；一次完整 changes 分页原始输出 17927 bytes、0.450 s（本机 subprocess 合计），另有重复扫描、INDEX、G0b、WAR-155 摘录、Linear 和 DCR 开销未完整计量；不声称实际 token 或总时长收益。分页输出限制值得观察，扫描性能不构成当前瓶颈。

下一轮 G5a-3：沿用同一 scope/tree/revision，比较完整 pending 路径及 SHA 与冻结证据，验证已接受主题无变化、未决保持 pending、不新增知识、不改正文、不 refresh、不 confirm；不能将 41 pending 称为全范围零变化或完全验收。之后 G5a-4 真实小增量（无真实输入时按 G0d 使用明确隔离样本，不伪造生产事实），G5a-5 独立新会话接续及成本评估。不改 Hindsight、Ledger、生产服务，不提交或推送。当前报告与证据在 Canvas Lab 任务目录，未提交，非异机备份。
