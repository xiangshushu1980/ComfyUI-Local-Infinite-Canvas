# WAR-169 · P5e Agent R2c 临时会话授权入口（2026-12-03）

用户要求先接入体验，不额外建设持久凭据管理系统。选择 Eric WSL 已有 Linux 内核 session keyring，非持久体验：随机 256bit 密钥存在匿名 session keyring（possessor 权限），Node 标准 AES-256-GCM 加密 SDK 状态，独立 /run/user/UID 临时目录，SDK 负责登录/续期/授权验证；不使用旧 Codex token、不保存明文、不安装系统软件、不提权、不接触正式账号配置。服务结束后本次凭据不可复用，需要重新授权；长期持久化另行决定。

证据：evidence/P5e-agent-R2/login-r2c/{keyring.py,session-encryption.mjs,probe.mjs,login.mjs}，合成密文跨子进程解密、篡改拒绝 KERNEL_SESSION_ENCRYPTION_PASS。实际独立 systemd 用户服务 war169-siwc-preview，PID 24973，loopback bridge 17390、登录页 17392、官方回调 17393（仅点击登录时启动），实际 Chromium 验证 LOGIN_PAGE_READY_NO_AUTH_STARTED，未授权模型目录 HTTP 401。登录入口 http://127.0.0.1:17392/；用户手动在官方 OAuth 页 consent，成功后 SDK listModels，官方 /api/storage/scripts/state 与 /api/channels 接入仅隔离人验 17379；保留其它渠道，注入本地随机渠道口令而非 OAuth token，真实模型名由授权返回，初期关闭 autoCompact。原候选/正式三服务/人验 PID 保持不变。停止仅 systemctl --user stop war169-siwc-preview。

限制：真实 OAuth、真实模型资格、回调 Windows 转发、同步配置实际成功及模型推理待用户实际验收。浏览器本次仅打开本地登录页，尚未发起远端 OAuth 或推理；用户点登录才开始。服务运行不等于已连接，用户完成后刷新原生画布并选择订阅模型，以只读任务先验证，随后体验 @元素、Skill/MCP 缺口。若登录失败检查安全错误码，不使用付费 API 或复制旧凭据兜底。现阶段不新增多 Agent 功能。

## R2c 浏览器提交修正
用户实际点击遇到 Local login action required。Chromium 截获复现 POST Origin:null，根因页面 Referrer-Policy:no-referrer 与同源 POST 严格校验冲突。仅登录页改 same-origin，保留跨站无 referrer、Origin 严格校验、CSRF、官方授权重定向 no-referrer。浏览器截获验证 POST Origin 正确，跨源 HTTP403，缺 CSRF HTTP409。独立登录服务重启 PID25357，原人验 PID20904 不变。用户需刷新登录页再次点击。未发起真实 OAuth 或推理。
