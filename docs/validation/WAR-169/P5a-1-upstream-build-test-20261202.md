# WAR-169 P5a-1 · 上游原生依赖、CLI 构建与测试（2026-12-02）

结论：安装 PASS、构建 PASS、全量测试门 BLOCKED。用户批准进入 P5a-1，未授权 P5a-2 服务启动。基线仍为 a848b4694c81409992bff6950a188a8c97ec6e1b。P5a-0 报告及 isolation.json SHA 与冻结记录一致。独立源码 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202；隔离环境 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202；本次原始日志 evidence/P5a-1/。

## 1. 工具与安装

使用 env -i 白名单，HOME/XDG/TMPDIR、npm cache/userconfig、pnpm store 均隔离，未继承模型凭据。官方 npm registry npm view pnpm@12.6.0 确认可获得，engines node >=18.*，dist.integrity sha512-PvaPlRyxEawgS0paFvCy3fDaVqluBBPoHYVdnwtV75JnFHCQKOHNAMQFwsX7e56OxNxGd3yAXQNzwvL/AP0g7A==。Node 24.18.0、npm 11.16.0；npm install --prefix <iso>/toolchain --ignore-scripts --no-audit --no-fund --save-exact pnpm@12.6.0 成功（3s，2 packages），隔离可执行文件实际返回 12.6.0。
- pnpm install --frozen-lockfile --store-dir <iso>/pnpm-store --reporter=append-only：shell 记录 exit=0、12s，18 workspace、1149 lock entries 策略校验通过，1110 packages 安装成功；esbuild/sharp 构建脚本、apps/docs postinstall 完成。未修改 lock SHA d5bbc2d7ff2ae47461c7e95f36cc9fc2e5d7bd5b27c9cc68f0042e976f0a3692。
- pnpm run build:cli：shell 记录 exit=0、14s，Vite 转换 5850 modules，Vite 12.29s，CLI dist 18M；index.js 452K，SHA256 4ce1d78dcb857bfedc0ed92e4d3ca924128f4ee8a6b0285c757a5626157dd123。存在 >500kB chunk 警告，不是构建失败。DCR 两次 read_process_output wrapper 均显示 exit 1，与独立 shell result 文件 exit 0 和成功日志、实际产物矛盾；采用现场持久化 shell exit 及产物复核，不隐去该差异。
- 依赖与 store 仅在隔离路径，store 938M，根 node_modules 45M（不含所有 workspace 路径）。git status clean，未提交或修改源码/锁文件。

## 2. 官方测试及重核

根 pnpm test（pnpm -r --if-present test）exit=1、2s。server 插件软件源安装测试在 manager.test.ts:77 的第一轮 install 失败，fetchPluginTarball shared/src/plugins.ts:247 SHA512 检查 PLUGIN_INVALID。递归 fail-fast 导致其他运行中的包提前退出，不能视为其真实失败数。测试 fixture 每个 registry 请求重新生成 gzip tar；首次校验失败而单包重跑通过，暂标偶发/待证，未证明时间戳是根因。

分别执行 pnpm --dir <package> test，在相同隔离环境逐包运行全部六个测试脚本（无模型凭据；测试内 loopback mock HTTP，不启动独立应用服务）。

| 包 | pass/total | exit |
|---|---:|---:|
| packages/plugin-sdk | 13/13 | 0 |
| packages/server | 3/3 | 0 |
| packages/workbench | 216/220 | 1 |
| plugins/api-stats | 9/9 | 0 |
| plugins/director-desk | 8/8 | 0 |
| plugins/webdav-sync | 3/3 | 0 |
| 合计 | 252/256 | 4 failed |

Workbench 四个失败：
1. 构建后的插件共享宿主 React、Hooks 和标准 JSX 运行时：tests/plugins.test.ts:65 旧夹具只写 package.json(infiniteCanvas.client) 和 entry.tsx；plugin-sdk/build.mjs:17 新契约读取 plugin.json，ENOENT。夹具也缺 package name 且旧输出路径 client.js 与新 dist/client.js 约定不同。需按现行官方契约修正夹具，不能以绕过 buildPlugin 或修改宿主功能换取 PASS。
2. 上传插件包按清单识别同 ID 替换：tests/plugins.test.ts:569 动态 import manager，src/constant/env.ts:1 __APP_VERSION__ 未定义（Vite define 位于 packages/workbench/vite.ts:80），直接 Node/tsx 测试缺对应构建环境；第二行 import.meta.env 也需核实测试环境支持，不预设修一处即可。
3. 启动卡住时可保存停用意愿和管理其他插件，迟到 setup 清理后才能重启：同 env.ts ReferenceError。
4. 下载不阻塞配置和停用，提交保留最新意愿，卸载取消迟到安装：同 env.ts ReferenceError。
以上为实际失败位置和静态推断，业务逻辑是否另有失败须修正测试前置后重跑。不要把测试失配直接当作生产缺陷，也不要把 build PASS 当作插件行为 PASS。原日志 test.log、各包日志、per-package-results.txt 均保留。

## 3. 正式保护与下一门

root/I4e HEAD、完整 porcelain status 和 tracked diff SHA 前后 cmp 一致（保存本报告前）；三正式 service MainPID/WorkingDirectory/ActiveEnterTimestampMonotonic/ActiveState 前后相同；3000/17373/8190 HTTP 200；17379 仍无监听。未启动独立 CLI、未改正式服务或产品代码、未调用真实模型或 GPU。未验收浏览器交互。Global pnpm 未执行升级；隔离安装路径明确，实际版本为 12.6.0。

建议停在 P5a-1R：在独立源码分支仅修复官方测试前置（现行插件 fixture、Node test 环境 define、查证 server tar fixture 偶发 hash），保存原始失败，逐项复核并重跑官方测试；不修改 lock，不为测试放松产品完整性校验，不跳过失败测试。若发现必须改宿主业务逻辑，则另行判断最小 patch。P5a-1R 需要用户确认后执行；全量门通过再进 P5a-2，不在此阶段启动应用。
