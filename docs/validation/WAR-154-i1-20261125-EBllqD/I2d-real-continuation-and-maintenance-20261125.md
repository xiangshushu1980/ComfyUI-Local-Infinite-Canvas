# WAR-154 I2d 真实接续及小规模增量维护
2026-11-25；冻结 CLI 766aa02，未改代码、生产 Skill、Hook、Hindsight 服务或 GPU。原始证据 [i2d-M95Fyf](i2d-M95Fyf/task.txt)。选择 WAR-153 Done → WAR-154 I4 真实交接。范围 docs/validation/WAR-153，独立临时 cache，3份 tracked_clean 文档，refresh COMPLETE。I2c 的 50MB 派生 cache 原位于 docs 内，存在未来扫描回收副本风险，已迁出到 /home/sean/.cache/pdocs-war154-evidence/i2c-Ho8Q2D-cache，仅归档不复用QMD绝对路径；原始查询及报告未改。后续 cache 必须置于语料范围外。
## 接续
ChatGPT DCR 本对话具备现行 WAR-153 Issue 和 Skill 上下文，不是全新盲测；没有主动调用 HS。7次 CLI（1次超出行范围，已修正），stdout 11413 bytes，CLI累计474.19ms，实际从首次工具调用到结果写入41s（含协调间隔，不含事先读Issue/Skill），三项正确。原文和答案见 direct-calls.jsonl/direct-result.md。
Sol 6.2 Medium 独立新会话，--ignore-user-config --disable memories --disable hooks --ephemeral，stdin /dev/null。thread 01a21240-f17b-7473-8ab4-0637999ad133，63s exit0。16次实际命令均为wrapper，其中15次进入CLI日志（5次非零退出；额外1次 wrapper 参数拒绝未进入CLI日志）；stdout16308 bytes、CLI累计954.79ms，累计 input255281/cached209024/output1746/reasoning69；不等于文档 token。规则和Hook事实正确，但首轮种子只给Done及资料入口、未给最新归档决定，Sol将旧R3报告中待归档描述误作现状；严格3项计2/3。不能归因CLI检索失败。保留原件，进行有现行Issue摘要及正确命令用法的定向复验，非独立盲测/公平性能A/B。R3报告保留历史状态；正式接续应以现行Issue对照原文。
## 真实增量
复制I2c gen1的派生snapshot到项目外独立临时cache，关闭QMD，docs全范围刷新COMPLETE gen2。新增4、删除0、更新0。协调器按source_id和sha对两代数据定位本任务新增 I2b-closure 与 I2c-retrieval-comparison 两份，2/2路径、来源、未跟踪状态、SHA正确；另2项不审查。结果 delta-refresh.json/delta-summary.json。CLI仅输出聚合变化统计，明细由协调器对派生快照比较；不是真正增量扫描或公开候选清单API。新报告分类为研究/证据，不重复写入共享知识正文；已有Linear入口足够，本轮无需新增全局知识导航。直接使用固定 Lychee 离线原始两文件检查：3/3链接成功，exit0；delta-link-check.json。未改或清理正式文档。
## 当前状态
Sol 定向复验已完成（18:31:07–18:31:35，28s，exit0；thread 01a21242-5ab4-7c01-a33e-84569f2ee368），2次CLI/2次命令，stdout 6723 bytes，CLI 169.74ms，0次非零退出，全部命令通过wrapper=True。三项定向核对3/3正确：归档与旧报告差异、Hook实测、I4职责及未证事项。首轮失败与各次证据保留。I2d限定验收完成（不等于新ChatGPT盲测或受控性能对比）；未完成I2e。I2e重点包括QMD范围/状态契约、Lychee覆盖与异常报告/分页、缓存隔离与来源准确性，以及本轮观测的使用指引问题；不扩大G1-G6。
