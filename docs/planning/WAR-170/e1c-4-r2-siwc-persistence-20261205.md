# WAR-170 E1c-4-R2 · 订阅登录会话持久化
2026-12-05。人工验收发现重启后 MODEL_HTTP_401。用户要求持久化、中文提示及登录入口，并授权方案选择；12:19 已在原登录服务完成登录。

根因：旧 SIWC preview 用 /run/user 临时目录、每进程 Linux session keyring 及随机桥接密钥，退出删除会话。Linux Secret Service 未运行，systemd host credential 对用户服务权限不足，Eric WSL2 的 DPAPI CurrentUser 在用户服务实测可用。采用 Linux 持久目录 + Windows DPAPI 包裹 AES-256-GCM 随机密钥，桥接密钥由该稳定密钥派生，保留 SDK 原有刷新/锁/原子写入，不读取或修改 Codex 登录。DPAPI 不可用时保留文件、失败关闭；不以明文或随机新密钥降级。程序迁入开发主线 scripts/canvas-siwc/，现有 DevKit（0a36fefeb913055c8c7a1a29b63d82b96b2e841a + 已有 raw Responses adapter）复制至 ~/.local/share/canvas-lab/siwc/devkit，登录目录 ~/.local/state/canvas-lab/siwc（0700），密钥文件 0600。复用 17390/17392/17393，不增加服务。

代码 57880c89a149179482c68a271f23e8fb43859dd8，工作树干净。专业文本 HTTP 401 归为 CHATGPT_SUBSCRIPTION_RELOGIN_REQUIRED；专业聊天历史和当前状态兼容旧错误，剧本 Process 中提供明确中文提示及 http://127.0.0.1:17392/ 登录入口。登录页可主动重授权，恢复时只在有保存的会话时请求模型目录并同步渠道，不发起真实生成。

验收：systemd 临时用户服务中的跨进程加密/解密、桥接密钥一致、密钥缺失时保留密文 fixture 1/1 PASS；Director 专项及 E1c 测试 7/7 PASS（模拟 400/401）；插件 typecheck/build、CLI build PASS（原有 chunk size warning）。两画布无活跃任务后仅重启 Web；两画布、Agent/run、任务及目标知识目录前后相同。Web 3000 健康、订阅登录页 HTTP 200；原 SIWC PID 423 保持不变，回读 phase=ready，8 个模型。

服务 drop-in ~/.config/systemd/user/canvas-lab-siwc.service.d/persistent-session.conf 已安装并 daemon-reload，下一次 SIWC 启动才使用新版。为保留用户刚登录的旧临时会话，本轮不重启 SIWC，不尝试访问进程内凭据或导出旧密钥。旧服务没有受支持的迁移接口；新版首次启动后仍须正常登录一次，此后复用持久会话。尚未验证真实 OAuth 登录后重启恢复、DPAPI 整机重启或真实模型调用；不宣称全量验收。无 GPU，不进入 E2，继续 E1c-4 人工验收。

证据：evidence/e1c-4-r2-siwc-persistence-20261205/，含测试、构建、部署前后读回及 SIWC unit staging、旧登录保留证明。无凭据内容。
