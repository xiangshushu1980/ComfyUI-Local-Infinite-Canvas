# WAR-164 · N0 基线冻结与隔离准备
日期：2026-11-28（Eric 本地）。结论：N0 PASS（准备态，不是服务运行验收）。D2 契约见 [正式设计](../../planning/WAR-164/D2-integer-identity-contract-and-plan-20261128.md)。本轮用户授权仅基线冻结、独立工作树、新数据环境建立，不修改业务代码。

## 输入及复现
Eric DCR kshell；主仓库 /home/sean/projects/canvas-lab。原树 /home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067。I4b2c cumulative SHA256 6edbd630b5dbd07eb419786108b94f1b2cb629b0743403e3f1abfc7f5912ff31，I4c/P02 SHA256 e9d6632d9ec209a4582d8104ef52ae54b49f1b90feedce62390d4c542de94089；均重新核验。
新树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，detached HEAD 同上，未提交。实际操作 git worktree add --detach；依序 git apply --check、git apply 两份原冻结补丁；原有 EOF whitespace warnings 保留，不作无关整改。Web dist 按原树 tracked/untracked 文件及删除项精确复制，不重建旧产物。原树 4020 tracked（含4个已删除旧 dist 项）、25 个必要 untracked（20 业务源码、4 Web dist、1 agent 指南）；235 未跟踪历史研究/证据文档留原树，清单保存，不复制其独有历史。
完整差异：git diff --binary HEAD 加每个必要 untracked 的 git diff --no-index --binary /dev/null path，形成包含 dist 的单一可重放补丁。git apply --reverse --check 成功。新树 32 tracked changes（含删除）+25 untracked。未修改业务逻辑。
## 证据与结果
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N0/（0600 证据文件，未复制凭据）。
| 文件 | SHA256 / 用途 |
|---|---|
| full-baseline.patch | 8b94d9b749290a7778ccada969600663209c12044c275241d5199a4559c9e1a4；完整累计基线 |
| source-before.json | 92e80c701ee2eb3b6555cca835cee8cc0832eb6b29e2092ca388190068731581；4045 路径含缺失标志、字节、SHA、执行位或 symlink |
| worktree-baseline.json | 同 source-before；逐项 4045/4045 |
| source-after.json | 同 source-before；原源码不变 |
| protected-before.json | c8afdff6310066fc2f00a9d6eff777c00e18b13dbf29dd256231c24650fdebe7；保护清单 |
| protected-after.json | 与 before 内容相同 |
| environment.json | 8ded6099fa99e8459360762134ee0bf6236431d02ca2741f36d8c2117d097d40 |
| freeze.py / untracked-inventory.json / verification.json | 复核脚本、选择范围及结果 |
实际 freeze/replay shell 运行 30.70s，exit 0。新树与原树 4045/4045 一致，原树前后 4045/4045 一致。保护清单 275 个文件/链接（排除运行时 .lock 和 SQLite -shm，不排除 DB/WAL）；R2 handoff story 50、R3 gate story 70、I4b1-baseline 50、I4c/story 50、I4c/media 5、WAR-44/I3cb-wait/story 50，前后完全一致。未触碰 I4c 用户 browser profile；本轮未对活跃浏览器 profile 全量哈希、未证明其静态不变。
## 依赖与环境
原 canvas-agent/web node_modules 约 504/798 MiB，cp -a --reflink=auto 复制至各自新目录（不链接原树）；目录 inode 不同，symlink 10/45 均不越出各自依赖目录。Node v24.18.0、npm 11.16.0；Agent 0.6.0、Web 0.1.0。package-lock SHA Agent 887efc30a7aac3f0ec4b2eff28d642336605f8539f509387a6939d564740ab23，Web e167ca5c132c4255e6b7bb2c74b39763d95835fe34180a06c5a05d7dcf419e72。未联网安装，不将依赖复制视作 clean install 验收；Agent dist 未复制，后续新树独立 build。Web dist 仅基线历史构建，后续重建。
新环境根 /home/sean/.local/share/canvas-lab-validation/WAR-164/environment/，home、workspace、story、browser-profile、xdg-config、xdg-data、xdg-cache、tmp 均实际创建且为空；无旧 DB、无新 DB schema、无凭据、无浏览器数据导入。environment.json 为准备态清单，不是可直接运行的生产配置。选择 Web 3324、Agent 17474，loopback bind 探针成功且复查未监听；不是永久端口预留，启动时再查。现有生产 3000/17373/8190、I4c 3317/17467 仍监听，不重启或访问变更。后续启动必须显式 HOME/XDG/TMP、独立 profile/origin、独立 workspace/story，H3 disabled、无 Codex 配置，禁止使用生产 Gateway/旧 scope；按 N1+ 实际 schema 初始化，不启动旧 V11 DB 来冒充新体系。N0 不启服务，尚未做真实浏览器连接或新存储读写验证。
## 回归入口与下一步
Agent npm run build、npm test、npm run test:director-camera、npm run test:director-http、npm run test:native-h3（仅离线 Python contract fixture；执行前确认无实际提交），Web npm run typecheck/build 及 tests/director-activity.test.mjs 和现有测试。先审查 fixture/外部资源边界，不自动启动 Codex/H3/租约。实际运行在后续阶段记录命令、输入、耗时、结果；N0 没有执行测试或新编译。N1a 先从真实代码清点对象类型、作用域、前缀和生成/消费点，包括 Workspace registry 与普通/Director projection 的身份边界，再实现 N1b，禁止重复映射。
回滚：原 I4c 工作树、原数据根、现存入口及冻结证据不动；新树与新数据根独立。需要复现用 HEAD+full-baseline.patch，在另一空隔离树 apply --check 后 apply；不得作用于原树/生产。需要清理或正式切换另行授权；没有 Git commit/merge/deploy 或异机备份。本轮 D0 原始响应未新采集（可用 D0 审计记录，N5 同等场景再测）。无 GPU/H3/Codex 调用。N0 环境准备完成，N1a 可进入。
