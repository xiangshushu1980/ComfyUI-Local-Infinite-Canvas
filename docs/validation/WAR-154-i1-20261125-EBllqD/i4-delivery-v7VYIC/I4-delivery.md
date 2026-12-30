# WAR-154 I4 用户级交付与跨项目使用验证

状态：安装、显式 Skill 接入、DCR 真实双项目验证完成；独立交付审阅与新 Codex 无 Hindsight 接续待验收。I1/I2 已通过；I3 延期；G1–G6 另立任务，不属于本轮。

## 发布与来源

- Eric，工具独立 Git 仓库 /home/sean/projects/project-docs-cli；交付工作树 /home/sean/projects/project-docs-cli-worktrees/war-154-i4；分支 war-154/i4，交付提交 c6b025c2b6a25fe994a8f3300131c91ff0040781，已通过独立审阅的 CLI 源码仍为 bbe4ba43bf7b95855a1436314547d0ce7ecb6ff6，运行时代码未改。
- 用户级发布 ~/.local/share/project-docs-cli/releases/c6b025c2b6a25fe994a8f3300131c91ff0040781；~/.local/bin/pdocs 已链接到发布目录 bin/pdocs。未更改 shell startup、系统服务、Hindsight、主工具仓 master 或 Unity 文档。
- 安装从已验收的本地 QMD 2.9.0 runtime 和 Lychee 0.24.2 二进制复制，rg 15.2.0、Node 24.18.0 一并锁定并复制，Python/Git 使用宿主。无需 /tmp 原始运行时路径执行。npm package-lock 与 artifact SHA 见 dependencies/；native runtime 是现场复制，不宣称全量文件完整性锁或全新安装的可重现构建；未测试跨 OS/架构。
- INSTALL.md 说明安装、激活与回滚；默认 exact，PDOCS_ENABLE_QMD=1 或显式 QMD_BIN 才启用 lexical，Lychee 只在授权 audit 时运行；无网络下载、GPU 或额外服务。
- 共享 Project Docs Skill scoped commit 937e3fc6c77ac362d6e34ea562fd4c72f8aa087b，Pi/Codex 链接指向同一文件且 SHA 一致 ff919133f18c438ff259d1bfa59b57a207da3bed234f02e25308c6a4dcad8cdf。Canvas Lab 仅更新 docs/knowledge-governance.md scoped commit d6b6731e44b21260885160bd9e6825a7ed274143；其他工作树与已有修改保留。未推送。

## DCR 实际使用

使用安装后发布包、最小 PATH、隔离临时缓存，未调用 Hindsight（未改宿主机制）。已知当前 WAR-154 权威入口直接 locate/read，未 refresh：2 CLI 调用，147.19 ms CLI 合计，2192 bytes；核对冻结 SHA、原文行 6–11。这里是已知上下文的定向验证，不是盲测或整个 Agent wall time。

独立仓 unity-agent-knowledge（docs/architecture 2 份 Markdown）8 CLI 调用：exact refresh/search/locate/read；QMD opt-in refresh 2 份、GSpawn 命中目标、真实无命中；Lychee 2/2 检查、0 断链、24 外部链接跳过。实际源码 SHA 与原文行 7–10 一致，Unity Git status 与源文件 SHA 前后一致。详见 installed-smoke.json、smoke.py、smoke.txt。首次脚本错误假定显式 tree locate 返回 sources 列表，实际顶层返回单来源；纠正断言后全通过，未修改 CLI。保留 installed-smoke-initial.json。

尚未验收：新会话隐式 Skill 触发、Pi 实际运行、生产全量索引/性能、异机安装、远端备份。后续独立审阅针对交付关键变更及 Codex 显式 Skill 无记忆接续；不重审 I1/I2。文档治理 G1–G6 尚未执行。
