# WAR-156 · G3b 轻量结构与显式导航覆盖

状态：ChatGPT 直接实施、本机与真实样本只读验收通过，未调用 Astra；保留 G4 关键独立复核。冻结提交 72c956d9d68ee4091edb0f77147f7cd90b81b193，父基线 ffa318615544a9a64f78b92a759ff3eac73f4b37。依据 G0d §5 和 G3a 冻结成果。

## 实现与边界

新增 pdocs structure，沿用 --root/--scope/--tree/--all-trees/--limit/--offset，复用 G2/G3a verified capture、G1 ATX outline 和 G3a Markdown parser，无新增依赖。按 tree 和直接所在目录统计文件数、原字节体积、解析文件/标题数（不重复累计子目录）；逐文件报告 SHA、物理行数、H1–H6 计数、首/最大层级、不同入链来源与出链目标数。缺 ATX 标题及层级跳跃只作结构观察，不强制 H1、模板或组织形式。

可重复 --index 声明显式仓相对 Markdown 导航入口；不自动猜 INDEX。只沿当前 tree、当前扫描范围内已观察到文件的解析链接遍历，报告直接及传递可达性；自链接不算外部文件入链，重复链接不增加不同来源数，循环可终止；未观察到或 scope 外目标单独计数，不穿越未观察节点，不将锚点或链接合法性冒充已验证。无入链与导航不可达分别报告，已声明的索引不因无入链成为孤立候选；缺失入口使 INCOMPLETE 且未观察可达性为 null，其他不完整覆盖的负面观察标为 provisional。历史、证据与模板路径提示不代表可删或失效。无自动编辑、删除、强制目录配置或跨系统图谱。README 已记录行为和限制。8 KiB 分页及 observation_sha256 核验，scope/index 各有 2048-byte 元数据预算。

## 验收

- 新增 5 组隔离测试，覆盖重叠 scope、目录体积、标题层级和围栏、显式/无 INDEX、可达循环、同源重复、自链接、跨 scope 目标、历史/模板提示、部分覆盖、缺失根、双 worktree、多导航入口、分页与观察变化、缓存与 Git index 不变、缺解析器。首轮 4 PASS/1 ERROR 原因是扩大范围后历史文件由外部范围中的链接接通，原断言仍预期它保留候选；校正为候选消失、实际入链 1 且可达。保留首轮日志，最终 5/5 PASS（5.106s）。
- I4 固定 QMD/Lychee 依赖、CPU 模式，完整 90/90 PASS、0 skipped（56.343s）；UNITTEST_EXIT=0，DCR 外层退出码 0；py_compile 和 git diff --check 通过。
- System Monitor 原四 scope（docs、knowledge、reports、research/jev）：45/45 原始文件 SHA 独立复算不变、11 个直接目录、295 个 ATX 标题、0 标题候选、81 条本地 Markdown 链接使用、0 scope 外/未观察目标。显式 docs/INDEX.md 后 44/45 可达（含 INDEX），唯一无入链且不可达候选 research/jev/README.md，标记 possible_history_or_evidence。无 --index 时导航不可达不评价，只有 2 个无入链候选（INDEX 本身及该 README）。通过 G3a 全部引用结果独立重新遍历，所有可达性、不同入链来源计数与无入链候选真值一致。两轮各 6 页，最大页 7921/7876 bytes，耗时 1.548/1.558s（含分页重复实时扫描）。缓存未写、真实文件未改。G3a 真实离线 audit 45/45、0 broken 仍为基线，本轮不修改链接，不宣称重新校验所有锚点。

## 原始证据

- G3b-targeted-initial-20261126.log SHA256 a5b51394321f0b9ff5317046ca296bc50c994bdf0fb50456fe2892834fa5c547
- G3b-targeted-20261126.log SHA256 3ea6f5398526171c103ab5e325e31ac0c23e45a20e5c3434bd736d110263a2c4
- G3b-regression-20261126.log SHA256 542181f80167bb33214309e4183cdebecacd0a3de89a6335c20c7428366afba0
- G3b-real-sample-20261126.log SHA256 76a9019d6eb55f8e8d354c00db26ceabc7a6a22123a9e6593c6497d2cfea80ab
- G3b-real-probe-20261126.py SHA256 fd73320b49bb84b9943b08bb9bfcb63839c60ca2ab1203789c95a40e8a5a5fd5

## 下一步

G1–G3 CLI 基础能力已本机验收（G1 独立 Ready）。进入 G4 例行维护闭环：按 G0d 更新隔离 Skill 流程、实现真实维护样本闭环，补齐固定 Markdown parser 发布依赖，先离线隔离验证并完成必要独立审阅；生产安装、合并、推送与 Ledger 清理均未授权、不执行。G5–G6 原计划不变。
