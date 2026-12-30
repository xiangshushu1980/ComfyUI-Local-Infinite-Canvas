# WAR-169 · P6c-C2 · main 整合验收（2026-12-12）
状态：C2 PASS，用户已明确批准 main 整合；下一 C3 内存准入。生产部署、真实资源验收及外部 PI 迁移仍未授权。
## 整合
R4a 最终候选 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 已获得独立 Astra 6.3 Medium ACCEPT，原104基线+193资源=297/297，附加18通过17原条件跳过，总315通过0失败；tsc原三诊断，完整SHA包双构建一致。本轮复核52/52 R4a证据，未重复计算测试。main 和候选 clean，旧 main 0d7064ab85b449fd67469b034720afe71e950379 是候选祖先，11个独立提交、28文件3357新增68删除。创建 rollback branch backup/war-169-pre-c2-20261212 指向旧main，然后 git merge --ff-only 固定候选SHA。main及候选均指向75300398d02c1ee1dfb4eace9eca22d85a8bd9d5，tree d486ef2d72ca003f48aacf173f38083bdd41f4ee，逐字节同一Git树、无额外提交或冲突，两树clean。未推送任何远端，唯一upstream官方远端不作为自主发布目标，未创建私有远端。保留候选分支、所有其他worktree及历史脏工作区，不清理或覆盖。
## 运行边界
Web 正式仍在 ~/.local/share/canvas-lab/releases/unified-0d7064a-war187，SIWC仍原WAR-159工作树，PI仍 ~/.pi/worker。Web19456/SIWC427/Strata33427/PI33466、NRestarts及PI/Hook文件指纹整合前后一致；gpu:0仍strata-caller。未启动/重启服务、真实GPU、Hive写入、签发activation、安装候选或改外部PI。C2技术整合不等于生产切换，固定端口/实例核验非原子窗口、17条件跳过、真实迁移待验收依旧保留。回滚仅记录可追溯旧SHA及备份分支，不执行实际回滚。
## 后续
按已批准P6b-4规划进入C3内存准入：在隔离候选上从受保护来源恢复hive-memory-admission及必要接线，保持采样/阈值及真实配置不变，验证新计算准入与释放恢复分离；再C4通用路由、C5运行路径解耦、C6组合回归和发行候选。真实正式切换与GPU测试仍单独审批。
证据 evidence/p6c-2-main-20261212-I6rcan/SHA256SUMS。
