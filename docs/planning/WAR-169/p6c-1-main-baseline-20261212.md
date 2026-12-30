# WAR-169 · P6c-1 · 统一 main 及隔离基线验收（2026-12-12）
状态：C1 PASS，停靠 C2 前的独立安全审核。用户已批准P6b-4整合方向及C1；不再重复询问已批准方案。
## 主线建立
新版Git仓库 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202 原无main，正式0d7064ab85b449fd67469b034720afe71e950379及旧维护树clean复核。通过git worktree add -b main建立 /home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212，从正式SHA起步，单次禁用checkout hooks以避免未知副作用。原9 refs全部不变，仅新增refs/heads/main；现有worktrees、旧根、正式release及历史研究不搬移。1310/1310 tracked文件（内容/执行位）与正式release一致，测试后再次核对；新main clean，HEAD未增业务commit、未设置remote或push。
## 隔离依赖与测试
使用已验收正式release中的独立node_modules副本（cp -a --reflink=auto），20个依赖根，74081常规依赖文件与生产不共享inode；4518 symlink无断链/外部解析，未复制生产workspace/配置/凭据/运行产物。未安装或下载新依赖。Node24.18.0、pnpm11.22.0。测试进程使用独立临时HOME/TMPDIR/XDG，unset已知凭据变量及真实RUN_ROOT/agent session，受控本地HTTP、临时SQLite、test concurrency2；不启动正式native launcher、不访问真实模型/GPU。实际工作目录及命令见test-commands.txt；私有测试目录路径已记录，未清理。
Server 52/52 PASS（28.25s）、Director 52/52 PASS（21.89s），与WAR-187 M6a的104项测试名称及重数逐项完全一致（无新增或遗漏），0 fail/skip/cancel，退出均0。全仓库构建、全量tsc/浏览器/真实模型/GPU不是本轮范围，历史已知限制不变。未新增业务功能，WAR-179待C2-C4选择性吸收。
## 正式运行与证据
Web PID19456、SIWC427 active/NRestarts0，原cwd和health正常；外部strata-caller仍持gpu:0，无卸载/抢占或配置修改。所有原refs复核不变。证据 evidence/p6c-1-20261212/（源与依赖隔离、前后refs/worktrees、原始测试日志、命令、退出、现场状态、最终核查及SHA256SUMS）。权威文档仍旧根，最终入口统一在P6e；不要误将新增main当已部署。
## 下一步
C2之前完成P6b-4遗留Astra High限定只读独立安全审核（此前exit124未通过，优先缩小至资源所有权/续租/释放/异常恢复及图形准入）；有结论后根据具体问题微调C2计划。实际实施不得回退新版Tela/WAR-187、不得释放外部PI租约、不得修改模型配置或恢复WAR-174实验；C3拆分内存新计算准入与free；C4通用路由及会话；C5路径解耦。真实GPU、正式切换、生产数据迁移、私有远端/推送、不可逆清理另行用户确认。
