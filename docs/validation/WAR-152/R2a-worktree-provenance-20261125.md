# WAR-152 · R2a 多 Worktree 来源、版本及治理验收
日期：2026-11-25；状态：R2a 隔离生命周期及真实只读盘点通过；非生产实施。
## 1. 范围
Eric Hotmail 在线；读取 WAR-152（无新增评论）；同一对话既有 Skill 规则沿用。复用 R1a mdq/Lychee 0.24.2、R1b QMD 2.9.0 (aa247d0)。真实 Canvas Lab 工作树仅只读；所有创建、commit、rename、delete、worktree remove 均限定一次性临时测试仓库及其派生索引。未改两套 Skill、真实工作树内容（仅新增 WAR-152 研究证据）、生产服务、Hindsight、GPU。
## 2. 真实盘点
git worktree list --porcelain 自动发现13条、12可用、1 prunable 跳过；docs 下实际文件枚举与 git ls-files/diff 结合，排除 symlink、WAR-152自身证据；嵌套独立上游仓库 director-skill-upstream (c65ae0d14457053efb1e354c7e7f7e120d97fad1) 单独记录，不读取正文；ignored 35只盘点元数据。全量扫描4460.61ms、读取错误0，非原子快照，文件读取前后 mtime/size 检查。5183个正文实例（clean4974/modified8/untracked201），SHA256唯一698，484重复组，30组同内容异路径；重复实例4485（86.53%）。10个同路径多内容版本，全部无来源时 AMBIGUOUS；其中 WAR35 contract proposal 4版、agent README 3版、远控规范2版、knowledge-governance 2版。其余见 live-inventory.json。17对同路径不同SHA用 Python 标准库 difflib.SequenceMatcher 行序列相似度筛选，15对>=0.8；仅同路径近似版本候选，非全库近似重复检测，不判定语义冲突或现行有效性、不删除。48个嵌套仓库Markdown此前R1a盘点已记录，本轮跳过其子树。
## 3. 来源契约候选（待R3评审）
内容对象 SHA256（实际bytes）与位置对象 root/path/branch/HEAD/git status/staged 分离。一个内容索引可关联N个来源；同相对路径多个hash明确返回AMBIGUOUS，不自动择最新mtime、主树或高score；显式worktree可定位唯一版本；通过Linear入口/用户决定/有效文档规则核对现行。回读前验证源仍存在且hash一致；漂移报告刷新，不用缓存代替原文。重命名、commit、同内容新增来源只更新映射；最后来源消失才从派生语料移除内容，不触碰原始文档。测试用完整hash作为副本文件名以稳定索引ID；会损失原始路径的检索信号，生产需评估标题/原路径元数据过滤、候选过取后按来源筛选是否足够，不声称已实现QMD原生版本筛选。
## 4. 隔离真实 Git 生命周期
临时git仓库复制真实 WAR117 README 加独立marker；基线2文件、2唯一。新建agent-test工作树后4实例/2唯一，无新增内容；同一文件在新树修改并创建untracked、ignored文件后6元数据实例/4唯一，新增2；unscoped AMBIGUOUS，显式两树 FOUND，旧hash回读失败，ignored未检索到；重命名untracked文件不新增或删除内容且查询来源更新；commit后status clean、HEAD更新而内容不变；仅移除临时测试树后2实例/2唯一、2独有内容移出索引，查询旧标记无结果，共享内容来源保留1个。每阶段实际QMD collection add/update + 6 marker queries断言通过；fixture初建208.01ms、后续140.39–149.20ms（小样本，不代表全库）；源扫描10.44–21.53ms。无自动监听/并发保障、全库增量性能尚未证。
## 5. 真实跨树断链
Lychee offline + anchor-only，对10个同路径多版本文档在其所属12工作树分别执行，实际105个文件实例、1020条引用：684成功、320排除、16错误；约30–35ms/树。16错误是8个隔离树重复出现的2类相对断链：docs/agent/README.md -> machine-roles.md；docs/agent/canvas-agent-remote-control.md -> canvas-agent-remote-control-20261112.md。主树两个目标均存在且git status ??，不能按主树存在判定分支链接有效；本轮不复制、不提交、不修复，需治理并行任务核对历史/现行语义。仅版本差异范围抽查，非全库断链验收。另临时fixture有效文件1/缺文件1/坏锚点1正确判定（exit2）。
## 6. 证据
r2a-20261125-zFhiNl/：probe.py 95813a895ec1a6a3bb1e0bdef70b82c63f5087d0014c6c42e0015cc213bf025b；live-inventory.json f5e4c6c22a92e383919d7fa1cb9c6e223fbfe926a35b2926f576f5938fc7bd34；fixture-results.json 11ba241d69215c42eed4c7473d8d92b9f4c6badc1269fa4e65204faee4ab519b；fixture-lychee.json bbc69b9a1b8722f7940f3c3e5646b3c52927832754e3d2ece3272dc3b1445616；live-version-links.json 29c2770a601c84cd30227fa9bd9f328e49229e4a01d15962879e3f71f14cd15f。所有SHA为SHA256。新增文件未提交Git。临时仓库与运行时保留供复验，不部署。
## 7. 下一步
R2a核心来源与生命周期验收通过；R2b CPU多语语义检索对照Agent关键词改写，固定真实语料与真值，不引入共享DB；R2c 独立Agent检索任务验证有效版本、效率与阅读量；R3再确定最小适配及是否部署。全库断链、跨路径近似重复、版本排序/过滤召回、并发、数据备份及自动监听为待证项；本次发现不构成对原文治理的执行授权。

