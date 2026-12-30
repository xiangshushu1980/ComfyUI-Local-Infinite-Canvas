# WAR-169 · P5d-4b 人工验收入口（2026-12-02）

候选 8525971c548a9da0d1d1511a23265e63864be492。独立实例启动 PASS，人工验收仍待用户反馈。
- Eric 本机：http://127.0.0.1:17379/canvas/c6hGX_2qeNf2YRsKGjoPG；Director loopback 17380。systemd user transient unit war169-human-acceptance.service，工作区 human-acceptance-20261202/workspace，仅复制此前 P5a/P5d 隔离测试数据，另建 Story ST01/SC01，初始化 R1；非正式/历史创作 DB。宿主只读 bwrap、独立可写目录/HOME；为人工浏览器访问采用宿主 loopback 网络，与之前无网 namespace 的自动测试有区别。
- 官方 CLI、官方 3D Desk、Gateway、AI Director 均启用；只读 Director token 预配置在测试插件 storage。owner/reviewer 临时 token 文件留在私有测试目录，不输出/不注入普通 Agent；仅浏览/读取验收。模型渠道为空，Gateway 未连接任何真实服务；不启动模型、GPU/Hive/真实执行。
- 实际新 Chromium context 打开项目并切换 AI Director，ST01/SC01 显示、原生工具发现 3 个 PASS，截图/日志在测试目录 preview.png/probe.log。17379 health PASS，17380 查询 PASS，三插件启用。Windows localhost 独立验证未完成（远程执行环境拒绝 PowerShell 命令），用户需在 Eric 浏览器实际打开确认。
- 正式三服务 PID/状态/启动时间前后一致。未正式切换、未启动旧环境、不迁移原始数据。临时实例保持启动供人工体验。停止方式 systemctl --user stop war169-human-acceptance；只针对该验收单元。用户反馈后继续 P5e/P6 之前的必要兼容整改，避免扩展 WAR-159 开发范围。
