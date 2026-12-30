# WAR-156 · G2 文件与章节精确重复候选

状态：G2 本机实施、定向测试、完整回归及真实样本只读核验通过；按用户确认的执行策略，由 ChatGPT 直接实施与验收，不启动独立 Astra 审阅，G4 的关键独立复核仍保留。冻结目标 982ce98aa2f6445ffb5060c46259af4094b843a0，父基线 ae9a7cf18ea5273a3519ca623d083e39e1e9521e（G1 独立 Ready）。依据 G0d-minimum-development-and-acceptance-20261125.md §4、G1-R2 最终独立复核。

## 最小实现与范围

新增 pdocs duplicates，默认指定根 worktree，可显式 --tree 或 --all-trees，沿用 --scope、--limit、--offset。复用 scan、section_outline、原字节 SHA、Git eligibility、_audit_page；不新增依赖、索引或后台服务，不改检索或维护检查点。文件、完整标题子树、非空白直接正文分组；同文重复位置分别报告，父子或整文件覆盖以 covered_by 标记，组数有重叠不相加。每成员带 source_id、tree、path、文件 SHA、范围、标题路径、组 SHA、成员数及镜像提示；同路径不同文件字节单列 variants。路径类别、历史/模板、代码围栏、空标题等仅为提示，不代表语义、权威或删除结论。以逐成员分页控制 8 KiB；独立页面比较 observation_sha256，观察变化需重启分页。缺失范围、不可用树、不可读/变化、稀疏缺失、非 UTF-8 章节等明确 INCOMPLETE；已核验文件 SHA 仍可报告，排除忽略、嵌套仓及 symlink。没有全库原子快照、近似识别或语义重复推断。

## 验收

- 五组隔离测试 5/5 PASS（4.604s）：精确文件/段落/不同标题正文、非同字节近似、同源范围与父子包含、历史模板及围栏、四类范围/排除及跨 worktree 版本、105 条成员分页、快照与 Git index 不变、原字节 SHA 逐项复算。
- I4 固定发布依赖 QMD 2.9.0 与 Lychee 0.24.2，CPU 模式，完整 unittest 日志 79/79 ok、末尾 Ran 79 tests in 46.586s / OK，0 skipped；DCR 进程回读却报告 exit code 1，与测试日志不一致，故以完整测试日志及 79 条 ok 独立计数为测试通过证据，不宣称进程退出码正常。py_compile、git diff --check 通过。
- System Monitor 当前真实范围 docs/knowledge/reports/research/jev，45 个文件，1 页 3931 bytes，0.120s（扫描加证据复算），0 文件重复组、0 子树重复组、1 直接正文重复组（3 个 Jev 历史报告第 2–6 行），3/3 原字节复算一致，覆盖完整、0 诊断、1 嵌套 vendor 排除。G0b 现行运维文件和独立历史证据完整 SHA 与 G0b 冻结记录一致，读前读后不变；不建议因候选删除历史证据。临时 PDOCS_CACHE 未写入任何数据。未更改真实项目。

## 原始证据

- G2-targeted-20261126.log SHA256 42f01f8de81a5ffd0c48e1a790602031eb82b6c7b40c39bb1c96690120bd70bb
- G2-regression-20261126.log SHA256 741647625727d33662eb5a4651e1b8fc473e95d553147b93c3b6baf7d61822da
- G2-real-sample-20261126.log SHA256 f9f4defe0939e15cce9477b0be38bdb05cb8997bf7c998b16ce17f424cb69d9d

## 后续

进入 G3a 本地 Markdown 引用关系，沿用 Lychee 验证，不重造完整 checker。G2 暂未做语义与近似匹配、全库原子快照或大型项目性能专项；G5 按实证决定是否需要优化。当前生产 I4 不变，不合并、不推送、不安装、不改 Skill 或 Ledger。
