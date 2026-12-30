# I4 安装器定向修复

唯一 P2：原 install-local.sh 的 && 链在已暂存/未暂存修改时未可靠退出。新版本使用独立 git status --porcelain --untracked-files=all 查询和非空检查，失败或非空明确 exit 2。交付提交 22e87b149e7b9035e496f66313292dd0f12c2fdf，生产 CLI、launcher、Skill 不改。四种异常（unstaged/staged/untracked/status failure）真实执行安装器均 exit 2，未建立发布目录；干净实际工作树成功安装。使用先前持久化发布的依赖，不依赖原临时目录。清单 9/9，pdocs.py 与 launcher 同旧发布逐字节相同。双项目十次 CLI smoke 全通过；Unity 原文和 Git 状态不变。用户级入口已原子切换至新发布，旧 c6b025c 发布保留用于回滚。未推送或合并主分支；待单项独立复核。不重开既有续接或 I1/I2 验收。

证据：dirty-preflight.json、test-installer.py、install.txt、release-check.txt、installed-smoke.json、smoke.txt、activation.txt。
