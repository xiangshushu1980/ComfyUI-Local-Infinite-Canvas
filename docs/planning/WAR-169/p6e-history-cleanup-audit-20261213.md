# WAR-169 P6e · 历史清理审计（只读）
正式部署后main f10f254与发行一致，Web361969/SIWC362119/Caller318914 active，health OK。旧正式发行和停写备份保留，不再主动清理Director业务。
## 11个worktree分类
- 保持唯一开发主线：war-169-p6-main-20261212（main f10f254，clean）；当前正式发行另处，不从开发树运行。
- 第一批可提请移除：war-169-p6-c2-20261212 (7530039)、war-172-message-edit-20261206 (detached 4179264)、war-187-maintenance-20261212 (0d7064a)。均已被main覆盖/祖先，tracked clean、无untracked、ignored目录仅依赖与可生成构建缓存，已扫描无已知在用进程、systemd/native配置引用；约1.1G+36M+1.1G（du表观估计，实际释放需考虑硬链接/共享块）。分支/ref继续保留；删除前逐项复查且记录脱离目录的恢复方法。不能把ignored分类等同于已验证所有缓存字节可重建。
- 待确认进程后第二批：war-169-p6-c3-20261212 (d721385)、war-169-p6-c4-core-20261213 (f10f254，实际C6分支)，同为main祖先/相同SHA，clean，无untracked，ignored仅依赖/构建缓存，合计约2.2G表观空间；现场发现长时间存留的bash/rg/head/cut进程组（C3根161910、182700，C6根341445），疑似旧诊断扫描但未证实归属，不终止、不删目录。C4根303587也有类似进程，C4整体保留。
- 保留：war-169-p6-c4-20261212（10 tracked WIP及10独有提交）；war-179-r1-r2-20261208（4 tracked WIP、16 untracked、81独有提交、实验日志）；war-159-i4e-v1-20261204（56独有提交、112未跟踪docs、忽略实验日志及本地配置目录）；war-169-v1-integration-20261202（Git公共库所在根及1 untracked）；war-169-native-generation-20261203（1 untracked）。不做删除或搬迁。
- 原 /home/sean/projects/canvas-lab 是独立旧仓库，含25个tracked修改/删除及18705个未跟踪文件（以docs/evidence为主）。继续作为研究文档/证据权威入口，不能替换成新版仓库或盲提交。原仓库origin不是新版发布remote，未经确认禁止push。
## 发行
现有18个发行（包括新正式版和上一回滚版）。本次不建议立即批量删除；保留新正式、上一版unified-0d7064a-war187、停写备份；其余16个需后续按依赖/回滚和独有附加文件核查，不能仅凭历史名称判定。历史原RUN_ROOT完整保留。
## 下一步授权
建议仅批准第一批3个已合并、无现场引用的worktree目录移除，保留全部历史分支和提交；不得git clean全仓库、删ref、删旧repo/资料/发行、终止未确认进程。移除前再查进程、tracked/untracked/ignored以及外部依赖，发现变化即停靠。第二批可在确定残留扫描进程归属并获授权后处理，或者直接保留。此轮只读审计完成，尚未释放空间。P6f以单一主线+固定发行+独立runtime为收口标准，不以消灭所有历史目录为目标。
