# WAR-156 · G4a Skill 与例行维护流程设计

状态：隔离版 Skill 完成、接口 smoke 通过；不是 G4 真实维护闭环验收，不是独立复核 Ready。冻结提交 8ba3d4dd1110868e042ab5f74680ef3ff67439e0，父基线 72c956d9d68ee4091edb0f77147f7cd90b81b193。依据 G0a 已确认治理模型、G0d §6、G1–G3 冻结成果、最新版 production project-docs / linear-task-collab Skill、WAR-156。ChatGPT 直接实施，0 Astra 调用。生产 Skill/CLI 不改。

## 决策与产物

隔离 worktree skills/project-docs/ 中保留现有 SKILL.md 原规则与 agents/openai.yaml，增加 M1/M2/M3、G0a 新文档分类与旧项目适配；详细例行维护放 references/incremental-maintenance.md，仅 M2 按需展开。保留常规任务收口、明确范围例行维护、深度治理另行授权，不默认扫库/阅读、不因无知识变化制造日志。Git 零字节变化不排除新证据/用户决定。重复知识、矛盾、历史保留及 WIP 由 Agent 判断；CLI 仅机械证据。M2 精确 tree/scope/cache、可证基线、分页及 SHA、局部回读、明确确认；禁止隐式 HEAD 接受、刷新消费、确认未决、缩范围绕过不完整。失败先读回，未完成保持 pending；最新 SHA 不替代已验收原文。Git 优先，检查点仅用于必要连续维护。链接修改按同范围离线 Lychee 前后逐 finding 对照（而非仅计数）；audit 遍历所有注册树、无 --tree 选项。旧版本缺命令使用 Git/rg 并说明不能推进新检查点。不改 linear-task-collab、Hindsight 或宿主 hook，不增加服务、语义状态、知识 ID 或 Ledger。

产物 SHA：
- 候选 SKILL.md cc0210845694202d14cd66e5f8a24858fff3a8033a8f67cc07d065eeb3a2fd52（10395 bytes）
- 候选 references/incremental-maintenance.md 66d62bdf8af1658bc1b6728a8802ec6ba586b3d63dc2764e0a572076169dab35（11152 bytes）
- 候选 agents/openai.yaml 8619a54e8c098122a7f3881394f84ca89b684366e848233a29ad18b6ec363935（42 bytes）

- 原生产 SKILL.md ff919133f18c438ff259d1bfa59b57a207da3bed234f02e25308c6a4dcad8cdf，未修改。

## G4a 实际验证

原 Skill 逐行保留性、agent policy、相对引用入口检查通过；隔离小 Git fixture 实际执行 16 次命令（changes Git/检查点、init、outline 现行/旧 SHA、read、references、duplicates、structure、显式确认/删除确认与再读回），状态符合预期，G4A_CONTRACT_PASS。删除仅在一次性 fixture。暂存 diff 检查初次发现引用手册末尾多余空行，已修正，重新执行 smoke 通过。无运行时代码改动，继承 G3b 90/90 PASS，不声称重新跑过完整回归。真实 Agent 语义判断、多轮闭环留给 G4c。

## G4 后续最小实施与验收

### G4b · 隔离发布候选

复用 I4 固定 QMD/Lychee/rg/node 与 versioned launcher/installer；补齐 G3a/G3b 锁定 markdown-it-py 4.2.0 / mdurl 0.1.2。优先本机已验证离线包或可核验本地制品，固定内容哈希和版本，不依赖 sources venv 或全局 site-packages。缺可信制品时明确缺口和获取方式，不默默改生产。隔离 release 验证 CLI 与候选 Skill，保证正常 launcher 可用；不改 ~/.local/bin/pdocs 指向或覆盖 ~/.pi/agent/skills/project-docs；保留 I4 回退。所有新增命令、原功能、完整回归零跳过，无 GPU/生产写入。实际激活在独立复核后另行授权。

### G4c · System Monitor 多轮真实语料隔离维护

原四 scope（docs、knowledge、reports、research/jev）及 G0b 语料作为复制源；记录原始 SHA、WIP、排除及真实 repo 状态，独立 Git 仓和 PDOCS_CACHE，按可证基线/实验接受清单建立实验起点，不把旧 HEAD 或真实 WIP 自动当已治理。保护原样历史、AGENTS、OpenRGB 等无关 WIP，不操作真实服务。新知识输入明确为合成受控证据/用户决定，非 Terry 实时观测。预注册输入、预期语义裁定、目标文件、最小 diff、应保留 pending 和断链差异，防止结果后改判据。

| 轮次 | 输入和验收 |
| --- | --- |
| C0 基线 | 核对原语料及显式接受依据，旧内容可得性，初始化不消费未决；冻结隔离起点与离线链接基线。 |
| C1 无变化 | 无 pending/独立输入仅机械查询，无正文/导航读写、刷新或 confirm；保留不相关 WIP。 |
| C2 小增量 | 同一受控变更集含有据的新知识、重复、未知矛盾、需保留历史证据；最小权威正文和必要引用更新，重复不更新现行知识，冲突待核，原始证据及 WIP 不变，确认明确路径/SHA。 |
| C3 再执行 | 已验收主题无有效新增则无正文改动；未决项保持 pending，不冒充全范围零变化。另测完全零 pending 无操作路径。 |
| C4 失败/部分确认 | 注入 SHA/revision 漂移及不完整范围，失败不推进；恢复后仅确认已处理路径，未决保留，核对状态字节/revision/实际 diff。 |
| C5 M1 独立知识输入 | 字节零变化但有明确新用户决定/证据时，局部读写；无独立新知识停止，不默认扫描或推进检查点。 |

不能删除不相关 WIP 或冲突项制造零 pending；零变化可用明确独立 fixture 或真实有据裁定。C0–C5 在隔离复制语料运行，真实多项目维护属于 G5。新断链逐 finding 对照，不只数量；旧断链明确基线。实际执行者记录候选 Skill 及送入上下文的正文范围；机器扫描字节与 Agent 阅读分开；不把预置脚本语义裁定冒充模型实测。

成本对照：相同冻结输入复制 A/B，A 用原 Git/rg/旧工具手工组合，B 用新 Skill/CLI；同一执行者、任务与真值。先核验准确性、证据/WIP/未决保护和最小 diff；再记录实际正文文件/范围/字符或字节、CLI/DCR 次数、机械扫描时间、阅读/分析/编辑/验收时间及可得 token。不可测 token 不冒充实际，不以孤立 SLA 阻断。原始输出存 WAR-156 证据目录，不向业务语料添加 Ledger。

### G4d · 收口与关键独立复核

核对 G4b/C 实证、失败、生产不变、原回归、固定发布依赖、Skill 触发；最小整改后 Astra/Sol 必要独立审阅（不将自审冒充独立）。额度不足不阻塞 G4b/C 常规工作；独立 Ready 后才提议安装，未授权不激活。G5/G6 原计划不变，Ledger 清理另行授权。

## 原始证据

- G4a-contract-probe-20261126.py SHA256 c0e32df170e0f2de441906c0129a1e3fd46f1a2ad62be762bcc11f8ed543accb
- G4a-contract-20261126.log SHA256 0e9d4e6507de1584fb07f50d41b1d5c0eaf6f2913685116a9ce2fb78d4b12027
