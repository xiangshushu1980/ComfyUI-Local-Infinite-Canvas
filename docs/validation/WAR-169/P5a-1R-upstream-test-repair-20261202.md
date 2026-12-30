# WAR-169 P5a-1R · 上游测试最小整改与回归（2026-12-02）

结论：PASS。P5a-1 测试门解除，P5a-2 独立运行验收待用户授权。P5a-1 原报告 SHA256 65fb17b7b2d601e5bd6b588285fc184363374d0cd477ccd1d7def0e0759a1132 及失败日志不覆盖。官方底座 a848b4694c81409992bff6950a188a8c97ec6e1b；独立分支 war-169-v1-integration-20261202，测试专用子提交 2ab48fd42e0c758e049c001af1fbec7a7cdcee65（父提交与 upstream/main 均为上述官方 SHA）。独立源码和隔离环境沿用 P5a-0，证据位于 isolation/evidence/P5a-1R（实际绝对路径见 P5a-0）。

## 1. 根因与修正

- B1：旧 Workbench React fixture 只含 package.json 中旧 infiniteCanvas.client，SDK 新契约从 plugin.json 读元数据、以包名生成 ID、输出 dist/client.js。修正 fixture 名称、版本、plugin.json、读取实际 dist/client.js；原 buildPlugin、React/Hooks/JSX 断言不变。
- B2：三项 Workbench 管理测试动态 import manager 时实际加载 env.ts；Vite 定义 __APP_VERSION__，直接 Node/tsx 不提供该定义或 import.meta.env。仅在 tests/plugins.test.ts 内注册精确 URL 的 Node registerHooks load hook，读取真实 env.ts 源码，将版本替换为与 Vite 相同的仓库 VERSION、import.meta.env 替换为空测试环境；测试结束注销。未 mock 插件管理业务逻辑，不变更产品 env.ts 或构建配置。验证环境 Node 24.18.0；未验证早期 Node 22 小版本的 registerHooks 可用性（本地工具固定 Node 24）。
- B3：Server fixture 对 index 和 tar 请求分别生成 tar，modern-tar 0.8.6 默认 mtime 为 Date.now() 秒级值。实际跨秒 probe：未固定 mtime 两包 SHA512 不同，固定 new Date(0) 两包 SHA512 相同。此证实该 fixture 的非确定性机制，原首轮错误与其一致；未捕获原失败的两份 tar 字节，不能逐字节追溯当时回执。仅在测试 archiveOf 的 header 固定 mtime；不放松产品 SHA512 检查。原 Workbench 错误完整性拒绝测试继续执行。

## 2. 整改与回归

只修改 packages/server/src/plugins/manager.test.ts、packages/workbench/tests/plugins.test.ts（21 insertions、3 deletions），git diff --check PASS；无生产源码、锁文件、依赖版本、全局工具链变化。独立 Git 提交已冻结，不推送。test-only.patch SHA256 586e898a533045f85ce46a2d97128f03bac4c9d6e0d472236f7556b623894afa；tar-mtime-probe.txt SHA256 fad44fa0a2c5c8cb2b594218259d8a5f4e2f00b0e3beff2c186481f2dfbe8033。

同 P5a-1 env -i 隔离环境、pnpm 12.6.0。先 pnpm --dir packages/workbench test：220/220、exit 0；再连续三轮根 pnpm test：每轮 256/256，exit 0，分别 1s/2s/2s（shell 秒级计时），无 fail/cancelled/skipped。各轮六包均为 SDK 13、Server 3、Workbench 220、API Stats 9、Director Desk 8、WebDAV Sync 3。总执行 768 个测试结果，非 768 个不同用例。full-test-results.txt SHA256 e9283944f72150c623a27469231a816608a4a7d9224c6553330580c5484a9a91。保留每轮完整日志及首次 Workbench 验证日志。预期异常用例日志及 Node 测试缺浏览器持久存储的警告不等于测试失败，尚不证明真实浏览器行为。

pnpm run build:cli 重建 exit 0、13s；CLI index.js SHA256 4ce1d78dcb857bfedc0ed92e4d3ca924128f4ee8a6b0285c757a5626157dd123 与 P5a-1 一致；pnpm-lock.yaml SHA256 d5bbc2d7ff2ae47461c7e95f36cc9fc2e5d7bd5b27c9cc68f0042e976f0a3692 未变。独立分支 clean、ahead upstream/main 1。尚未对整套构建产物做逐文件 SHA 比较，不将入口 SHA 等同全产物可复现。

## 3. 正式保护和 P5a-2 门

正式根/I4e 的 HEAD、完整 porcelain status、tracked diff SHA 前后 cmp 相同（保存本报告和导航之前），三正式服务 MainPID、WorkingDirectory、ActiveEnterTimestampMonotonic、ActiveState 前后相同，HTTP 3000/17373/8190 全 200；17379 未监听，全局 pnpm 仍 11.22.0。未启动独立应用、未改正式配置/源码、未迁移数据、未调用模型/GPU；测试内临时 loopback HTTP fixture 已随测试终止。P5a-2 使用已构建 CLI、独立 HOME/XDG/data-dir/profile，先核查端口，首次 --skip-plugins，不使用生产 origin、凭据或 Gateway，按 P4b 进行真实浏览器节点/拖动/连接/刷新重开与官方插件验收。仅在用户授权后启动独立服务；现阶段无额外阻塞，尚不能签运行或整合通过。
