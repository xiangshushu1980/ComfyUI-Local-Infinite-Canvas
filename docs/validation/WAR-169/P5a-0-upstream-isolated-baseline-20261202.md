# WAR-169 P5a-0 · 官方 v1.0 隔离基线前置验收（2026-12-02）

结论：PASS（仅源码、目录、工具链前置和正式环境保护）；用户本轮明确批准 P4b/B 与 P5a-0，不授权 P5a-1 安装或 P5a-2 启动。WAR-159 及旧树保留。P4b 冻结原文不改；SHA 3277d969ab1a81531619c7193a87888f9ae125723d4109ba5dce004512dd7c44。P1–P4a 相关结论和既有 SHA 已回读核对；WAR-169 无评论。Eric 实际 DCR kshell 在线（原 Hotmail 连接无设备）。

## 1. 独立源码

- 工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202，独立 Git 仓库而非旧仓库 linked worktree。
- 分支 war-169-v1-integration-20261202；HEAD 与 refs/remotes/upstream/main 同为 a848b4694c81409992bff6950a188a8c97ec6e1b；tree 166f72bcde5dc378177098d20a3a8840a9b0a890。CLI package version 1.0.0，固定的是 P4b main 提交，不宣称 tag 本身或远程今日最新。
- upstream raw URL https://github.com/basketikun/infinite-canvas.git；首次从 /tmp/war169-source-compare/compare.git 本地 fetch 失败（partial clone 缺失 b8ce1c1b235de9855f87d029e21e1c64dcb38784，exit 128）。全局 Git URL rewrite 将 HTTPS 转 SSH；随后仅对本次 fetch 设 GIT_CONFIG_GLOBAL=/dev/null、GIT_TERMINAL_PROMPT=0，从官方 HTTPS fetch 固定 SHA 至 upstream/main 成功。未改全局配置、未改比较仓库、未拉浮动 latest、未推送。
- git status -sb clean；git fsck --connectivity-only --no-reflogs 无错误；8925 packed objects，1 pack，无 alternates，无 node_modules。尚未引入 Gateway/Agent/Director，不把上游与旧 fork 假合并。
- SHA256: pnpm-lock.yaml d5bbc2d7ff2ae47461c7e95f36cc9fc2e5d7bd5b27c9cc68f0042e976f0a3692；package.json 3f2fb72973a15d176d659496a4da154ddcbc1904f5b22809aeeda13f41ba4050；pnpm-workspace.yaml 0e45f8eb1e8aac053529a6b7050350837c8081dc743db2ca762016728bf0c72b。

## 2. 隔离环境冻结（目录已建立，配置尚未启动）

- 根 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202，权限 0700；独立 home、workspace、xdg-config、xdg-data、xdg-cache、xdg-state、toolchain、pnpm-store、npm-cache、browser-profile、tmp、evidence；未复制正式数据、凭据或浏览器 profile。
- 参数清单 isolation.json 保存在隔离根；P5a-1/2 用干净 allowlist 环境，显式 HOME、XDG_*、TMPDIR、独立包管理缓存和 store，工具路径用现场绝对路径，不继承模型密钥或正式配置。HOME 内的 .infinite-canvas/canvas-mcp.json、logs 是源码确认的写入位置；CLI 写 workspace/.canvas.url，需使用独立 data-dir。
- P5a-2 候选仅 loopback 127.0.0.1:17379（前后 ss 检查空闲，非永久保留）；CLI 源码支持 serve --data-dir --port --skip-plugins，服务显式监听 127.0.0.1；首次使用 --skip-plugins，不自动 open，不访问 canvas.localhost，不接生产 Gateway 或 ComfyUI。独立浏览器 profile/origin 待 P5a-2 实测；此处不创建进程。CLI 默认 17371 与 ~/.infinite-canvas/workspace 禁用。
- Gateway/Agent 后续保持独立模块/相对路径依赖，具体目录布局留各批次冻结，不在 P5a-0 迁移源码。

## 3. 工具链与下一门

Node v24.18.0（满足 CLI engines >=22），npm 11.16.0，pnpm 11.22.0，corepack 可执行文件存在；均在 /home/sean/.local/share/fnm/node-versions/v24.18.0/installation/bin/；Git 2.43.0，make/gcc/g++/python3 存在。磁盘前置 144G available。上游根及 CLI packageManager pnpm@12.6.0，lockfileVersion 9.0，workspace allowBuilds pnpm:false、esbuild:true、sharp:true。pnpm 12.6.0 是否可获得及执行、锁兼容、native 构建、测试尚未证明。P5a-1 先核查指定版本来源与可获得性，再只在隔离 toolchain/cache/store 安装，使用 frozen lockfile，不升级全局 pnpm、不修改锁；记录实际命令、日志、耗时、exit 和失败门。P5a-1 不启动服务、不推理。若版本不可获得或锁不兼容，停下报告，不自动改版本或锁。

## 4. 正式环境对照及证据

原始 before/after 证据位于隔离根 evidence/：root/i4e HEAD、porcelain status（含 untracked 路径）、tracked diff HEAD SHA256 与 staged diff SHA256 均 cmp 一致（写本报告前）；root status 4561 行、I4e 8 行。此比较不代表逐一计算所有 untracked 文件内容 SHA；本次操作仅触及新目录及本报告/导航。正式根 d6b6731e44b21260885160bd9e6825a7ed274143，I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37。未提交 Skill/证据保留。三服务 before/after unit ActiveState、WorkingDirectory、MainPID、ActiveEnterTimestampMonotonic 与 HTTP 状态 cmp 一致：

| 服务 | PID | 端口 | 状态 |
|---|---:|---:|---|
| Web | 432 | 3000 | active / HTTP 200 |
| Canvas Agent | 430 | 17373 | active / HTTP 200 |
| Gateway | 431 | 8190 | active / HTTP 200 |

WorkingDirectory 均在正式根原目录；Agent health hasCanvas=false, clients=0，本轮没有画布操作。没有安装、构建、启动/重启服务、提交产品代码、真实模型/GPU、数据迁移或切换。未证明 v1 runtime 或 Gateway/Agent/Director 兼容。原环境回退无需执行，因为未改变运行入口；独立树保留。下一停靠点 P5a-1，按用户逐步授权执行。
