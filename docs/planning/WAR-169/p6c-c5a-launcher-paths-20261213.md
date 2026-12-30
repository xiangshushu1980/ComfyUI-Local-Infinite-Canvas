# WAR-169 P6c C5a · 启动器与运行路径治理
- 输入 aaec126ae31882dab5e35a5b716ee75cbee5218f，候选 02cf47c895ad38762e6a3fbdea66c87b79b91d20，branch war-169-p6-c5a-20261213，复用独立 C4-Core worktree；新版 main d721385 不变。11 文件 295 新增/10 删除。
- 正式启动器 native/launch.sh、host.mts、director.mts 为发行额外文件，现行正式 Web PID 19456 发行 unified-0d7064a-war187，SIWC PID427 仍在历史工作树。候选将启动器及构建脚本版本化，源码/UI/Skill 相对发行根，RUN_ROOT、日志、端口、origin、Node、真实工作流设置和工具显式配置；隔离模式仅新临时数据、非生产端口、不注入真实本地生成适配器。保留现有 Director 兼容层，不改创作业务。
- 原内部 Host->Director 固定 origin 与 Director->Host 固定3000改为显式传参，原直接调用默认保持。已有 Director 连接配置不覆盖，冲突拒绝，缺失独占创建；任一子进程退出监督停止另一端。未变更 systemd。
- 隔离 launcher 10/10，初次测试误将无 Origin 的 403 当作失败，改验证预期403及合法 origin 的只读状态后通过，原日志保留。原适配器回归18/18。固定 SHA git archive 离线重建于带空格临时路径，CLI/UI、Director 插件构建及清单通过，重建发行再运行 launcher 10/10；临时发行已清除。Vite chunk size warning，无构建失败。
- 仅基线依赖树离线复用，非独立锁文件安装或字节可重复构建证明；非完整发行激活回执、全插件构建或生产验收。未验证异常子进程退出的专门故障注入。未触生产数据、服务启停、真实GPU/模型/Hive、合并、部署或外部Caller升级。
- 下一 C5b：只读清点实际 RUN_ROOT 内绝对路径、权限、符号链接、注册表与数据库引用；明确稳定 runtime 目标和 SIWC 脱离历史工作树，候选模拟迁移。真实停写备份/数据迁移/SIWC 重启/生产切换须另行批准。C5c旧依赖最小隔离，C6底座回归；原C4/R5b继续冻结。

证据：evidence/p6c-c5a-20261213-JGp8Lm/SHA256SUMS，SHA256 ca832b0087eb8616f279ba334bc415a56acf5b0718abb7bd971166d988935575。
