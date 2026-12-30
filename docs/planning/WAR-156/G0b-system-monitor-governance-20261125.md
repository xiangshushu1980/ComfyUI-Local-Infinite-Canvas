# WAR-156 · G0b System Monitor 局部真实治理（2026-11-25）

状态：局部样本实际修改与验证完成，未全仓迁移、未提交 Git、未改 CLI/Skill 或 Ledger；下一步 G0c 从本次实际操作提炼工具缺口及成本。
依据：[G0a 治理模型](G0a-governance-model-20261125.md)，SHA-256 13cb5d3ebae9acda8286c8d8496a8b08ef9f048f2d52e171064691d3a2028e7d；[WAR-156](https://linear.app/xiangshushu/issue/WAR-156)。本次 ChatGPT 直接执行，Eric / DCR Hotmail；无 Codex/GPU/生产服务操作。

## 范围与基线

项目 Eric `/home/sean/projects/system-monitor-shushu`，master 1dc7401，单 worktree。读取两份最新版 Skill、WAR-156、WAR-139、WAR-155 报告、项目导航、主机目录和样本全文。原有六份 WIP：AGENTS.md、docs/INDEX.md、knowledge/machines.md、knowledge/terry-eric-egress.md、OpenRGB 报告、WAR-155 队列报告。后两处被本轮编辑的是 INDEX 和样本（均有前次未提交维护）；其他四份逐字未改。保留用户 WIP，不移动或删除已有文件。

## 五层治理及前后对照

| 层 | 原问题 | 实际处理 |
|---|---|---|
| 目录 | 旧项目 docs、knowledge、reports 分散 | 新文件落在 docs/knowledge/hindsight 与 docs/research/hindsight；按性质一级、专业二级。旧运维路径暂留，导航明确过渡结构；不声称已统一全仓 |
| 文件 | 一份文档混合运维、实验、方法 | 保留运维正文；独立历史验证与可复用验收方法，各有独立阅读目的；WAR-155 原报告不动 |
| 章节 | 78 行实验隔在故障定位与恢复之间 | §6 改为证据/知识导航，§7/8 原编号与操作保留；当前配置和限制不因旧实验修改 |
| 知识 | 历史 Provider、单槽/停 Worker、费用与当前状态容易混读 | 保持 Codex、双共享槽、LLM 并发 1 的最近已记录口径；提炼结构合规与事实正确、协议、超时及费用边界、控制变量等六条验收原则，保留样本限制；不把历史证据当实时 |
| 关联 | 旧文档被 INDEX、machines 与 WAR-139 引用，WAR-139 有具体章节引用 | 原路径保留；更新 INDEX、样本内部入口，新增知识/证据互链；WAR-139 六处局部引用已同步，状态不变。WAR-155 正文无待改引用；G0a 历史调查不改 |

### 成果路径（相对 System Monitor）

- `knowledge/terry-eric-egress.md`：现行运维，195 行、10957 字符、15731 bytes，SHA-256 bb9bbf467f16d984fe893c6f329354f4ad55b4842f29172f4ecd2c2ff4277eb0。
- `docs/research/hindsight/20261123-25-egress-provider-evidence.md`：历史网络与 Provider 证据，88 行、12713 字符，SHA-256 cbd37db9369a1d9fefc543a35d60f6b194eeeaab9ecfab5f801e5044f2d1d4f0。原始 §6–6.5 区段 78 行、11941 字符、19015 bytes，SHA-256 f3c41b8f14f0033138d38be25792096af33ea3944668780e7b4bc727ec7bc3d4，写入后逐字比较 PASS；旧编号保留，补充历史语境及来源。
- `docs/knowledge/hindsight/provider-evaluation.md`：现行可复用验收方法，23 行、1611 字符，SHA-256 cf3e3d2358bb5dbc769e3ee9a2401a8f8829713ff7bdd8e9d53c763925df1edd。
- `docs/INDEX.md`：更新两个独立阅读入口及职责说明，SHA-256 2c7d6e4b712a18ad1aae726e2570b4a92e3768670b6da110af5ad6efc33f2753。

原样本 267 行、22298 字符、33919 bytes，SHA-256 8421fa21f256669edcff4778f8fdc98e7687bba679c8e0666a32aaf128c1a351。运维正文减少约 50.9% 字符、53.6% bytes；总知识+证据+方法字符数 25281（较原文增加约 13.4%，不是全库压缩）。方法阅读可先读 1611 字符，不需完整读历史。上述为静态体积代理，不是实测 token、召回或理解准确率。

## 验证与边界

- 原样本及 INDEX 的修改前备份：Eric `/home/sean/.cache/war-156-g0b-17y_s_4z/`，完整原样本 SHA 与基线一致。临时备份不是长期 Git 或异机容灾；历史区段已在项目内原样保留，待授权后按范围提交。
- WIP 及未编辑文件写前写后 SHA 一致：AGENTS.md c6af5a2f8c58e5c3e69e1080e47be8a3aa481d88a49191971d80b707d54c4aa5；OpenRGB 报告 6b95591296f55b0d725acb91db693828884ca25f918c98eaf448258c0431535f；machines.md e3501c7d5231eb14e3005e44acf6303a2518ffd8e7669645b683f607829910a3；WAR-155 报告 0af0072d46703fb1844f3c01b28569954538785d75b0c381cef7450743a5c6c1。
- git diff --check 通过；读取修改后 diff、INDEX、方法及历史区段完整性。
- 现有 pdocs，隔离缓存 `/tmp/war156-pdocs.mlozbn`：scope docs/knowledge/reports/research/jev（四个独立参数），refresh COMPLETE、45 份 Markdown（此前43），无 unreadable、跳过 vendor 嵌套仓；Lychee offline COMPLETE，45/45 文件、0 断链、0 超时、0 诊断错误，71 外链未联网检查。返回仅展示15条外链跳过项但总量明确、无遗漏 findings；不覆盖共享缓存。
- 已读取 WAR-139 更新结果，六处证据引用替换；没有改变任务目标、状态和实验结论。未穷尽所有外部项目或 Linear 历史评论；已检查 System Monitor 指定范围、Canvas Lab docs、Unity Agent Knowledge 中路径引用及 WAR-155 正文。没有实时探测 Terry、重复 Provider 实验或实际模型/召回 A/B；独立 Astra/Sol 未调用。

## G0c 输入：实际操作观察（尚未定开发范围）

1. Git status/worktree、SHA、rg、pdocs 与现有导航足以做基础确定性核验，勿重复开发。
2. 章节界定、原样提取、修改前后对照、未提交证据保护通过临时 Python 脚本手工实现；自然标题边界和跨文件/跨 Issue 引用查找仍需人工组合。历史区段的字节哈希可作为拆分后完整性证据，无须稳定知识 ID。
3. 语义判断不可由链接审计替代：旧配置与当前事实混杂、历史样本限制、有效知识提炼、证据是否可泛化都靠 Agent。旧文档路径保留使绝大多数引用无需改动；具体章节引用仍要重新定位。
4. 现有 pdocs 仅验证文件/链接，不自动识别当前事实、过期结论或章节迁移。例行检查应根据 Git/工作树差异触发，避免无增量生成文件。此次未做重复执行/跨多轮成本测量。
5. 成本实测仅有文件数、字符数、hash、工具结果；没有完整 token/人工时间计时。G0c 应设计轻量可复测指标并基于实际动作确定工具缺口，G0d 再决定最小范围。
