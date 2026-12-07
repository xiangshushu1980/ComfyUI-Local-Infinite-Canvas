# WAR-175 · Director 运行锁自动恢复与机器重启可靠性

## 当前结论（2026-12-07）
独立于 WAR-174 的基础设施修复。起点 056c989，修复代码 a691e86；正式 release unified-a691e86-war175。基于原正式 release unified-a8e80cf-d7，仅替换四个运行源码文件及 release launcher 路径/日志目录，沿用已构建 Web、插件和订阅服务。未改专业分析业务逻辑、数据 Schema、画布 UI、模型或 GPU 工作流。

## 根因和实施
原 DirectorRuntime 以 wx 创建空 director-loop.lock，正常退出 unlink，构造失败清理；异常退出遗留空文件。任意一个作品锁遗留都能使 PersonalCanvasPool 初始化失败。业务离线验证、身份迁移和 StoryRegistry 绑定也依赖文件存在，需同步替换，避免两种锁语义并存。
复用已有 Linux util-linux flock。打开稳定 inode（O_CREAT/O_NOFOLLOW/O_NONBLOCK；普通文件且单硬链接），将 fd 传给 flock -x -n -E 75 3，父进程保留同一 open file description。关闭 fd 或进程死亡，内核释放；不以 PID、mtime、boot ID 或文件内容判断，不存在 PID 复用风险，不设超时抢锁。活动锁获取失败仍拒绝。文件永久保留，禁止运行中 unlink/替换；错误时 fail closed。离线核查和迁移持有两根目录锁（规范路径排序），注册绑定使用同一锁，身份迁移调用校验持锁对象和 inode。没有新包或新服务。
升级边界：旧 wx 实现无进程身份，不能判定仍运行的旧实例；必须先停止旧版并确认所有监听/进程退出，再启新版。本次已执行。新版之间允许自动接管空的旧遗留文件；禁止旧版与新版同时运行。回滚旧版需要在确认新进程停止、所有锁均未持有后人工移走持久锁文件，不能直接切旧版启动。不得把文件存在误判为运行中。

## 受控验收
- 复核 inherited fd 原理：acquire=0、contender=1、released=0。
- 定向 5/5；新增稳定 inode、旧空文件、伪复用 PID/旧 boot 内容、符号链接拒绝、重复 pool 真实拒绝、子进程 SIGKILL、双作品原文保持和再启动。
- AI Director 全量 142/142 PASS，30.57s（较前 140/140 增加两项）。原 offline recovery / authority transfer 及 WAR-174 累计发布回归仍通过。
- 无模型调用/GPU 执行。

## 正式部署及实测
- 切换前五个注册作品 SQLite quick_check=ok，任务均为终态。备份原 90-d5-release.conf；保持原 workspace、Registry 和数据目录，不复制/迁移作品。旧 Web 服务 stop 于 12:40:05，30 秒超时 SIGKILL 后停止；3000、17380 无残留监听。新 release 从正式旧 release 复制，四个源文件逐个与 a691e86 比较；只修改 90-d5-release.conf 的两处 release 路径。原 release 保留。
- 新 release 启动成功，Director READY、Web HTTP 200，MainPID 10642，SIWC active。所有五个作品锁均通过真实 flock 竞争拒绝（返回 75）。
- 12:41:02 对 Web/Director service cgroup 执行 SIGKILL，systemd 12:41:05 自动重启（NRestarts=1，MainPID 10886），整个检测脚本 5.45s。Web HTTP 200，Director READY，SIWC active。未删除任何锁。
- 正式部署前后及 fault 前后 read-only SQLite 全表行指纹、Registry、workspace chats/projects/scripts 的文件指纹完全相同；四份 JSON 整体 SHA256 均为 9b4bc2ee00c2a050855d2ddec5fb4e559a16048d99358355e1a775e0f47a0d49。WAR-174 原 N@1 与会话不变。

## systemd 检查及未证
WSL2 kernel 6.18.33.2-microsoft-standard-WSL2，PID1=systemd，/etc/wsl.conf systemd=true；sean Linger=yes；canvas-lab.target enabled 且由 default.target.wants 引用；target Wants Web、SIWC，两服务 active；Restart=on-failure / RestartSec=3s / KillMode=control-group / TimeoutStopSec=30s。保留现有自启策略及 retired Gateway，不改服务架构。Linux/WSL 一旦启动，即由现有 systemd 链路拉起画布，内核锁无跨 reboot 遗留持有。
没有主动重启 Eric 或 WSL，未实测 Windows 冷启动到 WSL 拉起的完整路径。Windows Scheduled Tasks 可见 382 项，按 WSL/udev/Canvas/DCR 关键词未找到明确的启动项；不等于不存在其他启动机制。未修改 Windows 启动计划。下次计划内重启时复核自动启动、HTTP 和五锁。
旧版停止时的 30s 超时属于宿主优雅退出问题；本修复证明即便强制结束，锁不阻塞恢复，不声称已修复宿主 shutdown 超时。未引入额外基础设施。可以返回 WAR-174 人工体验；冷启动实测待下一次正常重启。

## 证据入口
本工作树 docs/planning/WAR-175/evidence/；原始证据留在 Eric，不提交含生产会话文件名/配置的本地清单及日志。
- targeted.log SHA256 e624eb513ad6382203bbf75069f4079ad3b8cf0acd77126232a67610fcc70bc4
- domain-full.log SHA256 30afce8de6927e36158bfdc340dddb3e6e7f472573ae5bd38c33ebc920fd4c05
- production-before.json / production-after.json / fault-before.json / fault-after.json（四份同 SHA，见上）；inventory.py 为可复现检查。
- systemd-recovery.log SHA256 dd94920a31601b6ef6b2b7506f45f8c547affae43bab419fb5de02e0a4fffc7e
- deploy-director.log / deploy-preview.log / fault-director.log / fault-preview.log；previous-release.conf 原配置备份。
