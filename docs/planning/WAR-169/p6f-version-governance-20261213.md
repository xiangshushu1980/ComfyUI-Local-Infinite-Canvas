# WAR-169 · P6f 最终版本治理与维护规则

日期：2026-12-13

## 当前权威布局

- 唯一正式开发分支：main，HEAD f10f254fdf2aaaf5f379237e3fc47300edc6ffc1。
- 正式工作树：/home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212
- Git 公共仓库：/home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202/.git；不可删除其宿主工作树。
- 历史文档和证据：/home/sean/projects/canvas-lab；不是正式开发工作树，不整体替换或清理。
- 正式发行：/home/sean/.local/share/canvas-lab/releases/unified-f10f254-war169
- 回滚发行：/home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187
- 独立创作数据：/home/sean/.local/share/canvas-lab/runtime
- 停写备份：/home/sean/.local/share/canvas-lab/maintenance-backups/war169-p6e-20261213-iOHalI
- 独立参考素材：/home/sean/.local/share/canvas-lab/archives/war-173-h3-examples-20261213

## 工作树和分支

| 保留工作树 | 分支 / 理由 |
|---|---|
| war-169-p6-main-20261212 | main，唯一正式主线 |
| war-169-p6-c4-20261212 | C4 冻结 WIP，独有提交及未提交源码 |
| war-179-r1-r2-20261208 | 独有提交、WIP、实验成果 |
| war-159-i4e-v1-20261204 | 独有提交、研究文档和实验资料 |
| war-169-v1-integration-20261202 | Git 公共仓库宿主，跟踪 upstream/main |
| war-169-native-generation-20261203 | 有未跟踪内容，保留 |

除这六个工作树绑定的分支外，保留 backup/war-169-pre-c2-20261212（0d7064a）及 backup/war-169-pre-c3-20261212（7530039），共八个本地分支。main 是唯一正式开发主线，不把历史分支当作新任务基线。

新任务原则上从已验收 main 创建一个候选工作树，放在 /home/sean/projects/canvas-lab-worktrees/，命名 war-<issue>-<purpose>-YYYYMMDD。明确独立并行任务才增加工作树。结束前检查 tracked/staged/untracked/ignored 独有内容、提交可达性、其他任务依赖、进程 cwd/open-fd、服务和配置引用。确认无保留价值后使用非强制 git worktree remove；分支单独审计。未合并或有 WIP 的工作树先保留，不能为目录整洁强制删除。

## 历史引用

| archive ref | 完整提交 |
|---|---|
| refs/archive/war-172-message-edit-20261206 | 9076cfe384164191899919ce48c9be548c08f177 |
| refs/archive/war-179-tela-admission-pre-amend-20261208 | dea3e2ad8eac7f559d4a94bfba187a9ed2bf0bb8 |
| refs/archive/upstream-sponsor-review-20261210 | 63f6c597911a18954ea7ae26aa0b56dea27fbfce |

最后一个引用同时保护其父提交 1bdfe9241e92782293e034d090cf3259049d343b。2026-12-13 P6f 两个补充 ref 已通过 Git 原子事务创建；git fsck --full --no-reflogs --unreachable --no-progress 返回 0，无不可达 commit 输出。archive ref 不是开发分支。已合并分支优先 git branch -d；非祖先但已核实补丁等价的历史分支，必须先归档原提交再单独清理。禁止未审计的 gc/prune/reflog expire、全局 git clean -fdx。仅有 upstream 远端，本轮未 push；archive refs 是本地保护，不等于异机备份。

## 发行与回滚

当前 Web 和 SIWC 服务直接引用固定版本目录；不引入 current/latest 软链接，不修改正式服务。发行代码和构建产物不得原地更新；runtime 独立，不随发行移动或删除。现行日志目录仍位于正式发行内，未来日志迁移需单独审核。

每次正式发布从验收的 main commit 构建，记录完整 SHA、Node/pnpm 版本、锁文件、发行校验清单；停写备份 runtime 和恢复所需配置。候选构建、隔离验证、批准部署、验证服务及客户端之后才切换正式入口。保留当前正式发行与上一版已验收回滚发行。回滚按部署记录及配套备份执行，不能直接用旧程序覆盖新 runtime；恢复数据前先保护新的创作成果。回滚实际切换不在本次清理验收范围。

旧发行只有在源码 commit 可达、锁文件匹配、运行/配置/脚本/任务引用排除、独有源码或非 Git 资产和日志完成审计与必要归档后方可删除。删除采用明确路径，逐批验收；记录磁盘变化、当前发行 checksum、回滚及 runtime、备份、服务健康。历史版本从 Git + lockfile 和必要的独立归档重建；本次未逐一重新构建全部16个旧发行，不承诺旧构建产物逐字节重现。

## 素材归档

非 Git 素材放在 /home/sean/.local/share/canvas-lab/archives/<topic>-<date>/，记录来源、用途、恢复路径及 SHA256SUMS。WAR-173 六个 H3 媒体已单独保留。恢复到候选工作树，再按正常构建部署流程发布，不直接写入正式发行。

## 收口记录

P6e-1 工作树 11→6，P6e-2 分支 15→8，P6e-3 发行 18→2。两批工作树和发行清理累计释放约19.77 GiB（现场文件系统可用空间差值）。正式代码未修改，旧 Director/D7/Simple/TaskPack/Coordinator 冻结。保留全部已知独有成果，不做业务架构治理，不执行上游 push 或实际回滚切换。

后续从 main 开展新任务；C4、WAR-159、WAR-179 等保留成果只按独立任务的最新用户决定处理。详见同目录阶段记录及 README。

## P6f 最终现场复核（2026-12-13）

- Eric 恢复连接后重新读取上次超时写入：三个文件与两个 archive ref 均未落盘；本轮补写并回读校验。
- main HEAD 不变，clean；6 worktrees、8 local branches、3 archive refs、2 release dirs 全部满足。
- Git fsck 返回 0，无不可达 commit 输出；未执行 GC。
- 正式发行 392/392 SHA256 验证通过；WAR-173 归档 6/6 SHA256 验证通过。
- WAR-169 索引的相对文件链接全部存在；规划分类入口已追加，不覆盖历史文档。
- Web、SIWC 均 active，WorkingDirectory 指向当前正式发行；Web health ok=true、protocolVersion=12。runtime 与停写备份均约139 MiB，未由本轮改写。
- 本次 WSL 启动时间 11:21:24。外部 strata-caller.service 当前 inactive/dead、UnitFileState=linked、Result=success，本次启动无该服务日志；此状态与此前清理时 active 不同，未证明原因，也未启动或修改 Caller。Strata 模型服务亦未启动。该事项不属于本次仓库治理范围。
- 未进行实际 GPU/LLM 调用、浏览器创作或回滚切换；仅做本次清理与治理范围内验收。
- 以上治理资料保存在原历史文档仓库及 releases 根目录；未将文档提交到正式 main，也未配置或推送私有远端。
