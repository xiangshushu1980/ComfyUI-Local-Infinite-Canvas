# WAR-164 · N1b 公共身份模块与 Workspace 分配器验收
日期：2026-11-28；Eric；N1b 基础功能 PASS，未接线业务 schema，下一步 N1c 并发/恢复验证。依据 [N1a 契约](../../planning/WAR-164/N1a-identity-type-contract-20261128.md) 与 [N0 基线](N0-baseline-and-isolation-20261128.md)。

## 实际实现范围
工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；叠加 N0 full-baseline.patch SHA256 8b94d9b749290a7778ccada969600663209c12044c275241d5199a4559c9e1a4。新增 5 文件，修改 3 个构建/测试配置；未修改 Director schema/store、Web 业务操作、生产服务或原故事。无 Git commit/merge/deploy。
- infinite-canvas/canvas-agent/src/identity/identity.ts：唯一纯 TS registry（29 kind/prefix），Id<K> brand、IdentityRef 判别联合、严格 idOf/refOf/parseRef/parseId/formatRef、ID_MAX=2147483647。NoInfer 避免 formatRef 跨类型推断扩大；运行时仅整数和类型化引用，格式化无 DB 查找。合法短引用不补零，严格拒绝非规范语法、未知 kind、非法数值；形状校验不证明归属/存在/权限。
- src/identity/allocator.ts：server-only node:sqlite DatabaseSync；可信绝对 canonical Workspace root 下 .identity/sequences.sqlite。显式 initializeNewAllocator 仅面向确认全新的空 workspace（目录独占 mkdir、文件 wx、0600）；普通 constructor 必须有既存 authority，不隐式 init。application_id=0x434c4944、user_version=1、root binding、STRICT id_sequences(kind,last_id) 及防回退/删除 trigger，29 行初始0。检查 root、file/dir symlink、hardlink、inode replacement、版本/清单及高水位；回滚/损坏不得自动重建。
- allocateOne/allocate/allocateBatch：类型独立，正整数从1起；每次实际申请、总上限1024、混合 kind、同批重复 kind 拒绝；BEGIN IMMEDIATE，读/校验/条件更新/COMMIT 后返回；失败全回滚；busy_timeout 5000ms，synchronous FULL，DELETE journal；业务写失败已分配编号留空不回收。无号段预留，无 UUID 映射，无新服务。
- highWater / assertHighWaterAtLeast：完整29类独立可信 floor 验证，缺项/非法/低于 floor 拒绝；不修复、不从业务最大 ID 推算。重要限制：已关闭时被原路径整份旧 DB 替换、或整个 workspace 丢失，单凭当前 DB 不能推断已丢失高水位；目前调用者必须在恢复路径明确验证可信 floor，本模块没有自动识别所有恢复情形或统一禁止后续调用的恢复锁。N1c 必须实际重放同路径旧备份与缺失 authority，明确恢复入口 fail-closed 门，未证之前不得接线业务恢复。初始化仅用于确认全新根，不能作为遗失 authority 的恢复动作。
- Web src/lib/identity.ts 仅 re-export 同一份纯 TS 源；Vite server.fs.allow 加 workspace root 与 identity 源目录；根 Dockerfile 仅 COPY identity.ts 到对应路径，不包含 allocator。未接业务消费；真实 Web tsconfig/typecheck 和 Vite library bundle 探针已验证同源；未实际构建 Docker 镜像或启动 dev server。修改 Agent package.json test 脚本追加两组 identity 单测；不改 lockfile/依赖。
- 分配器仅供可信服务端调用，不是 HTTP/MCP API，不是浏览器创建授权。高水位不能证明历史空号从未被客户端使用；业务落库前须验证创建归属/一次性使用/幂等，N2/N3 设计实际边界（内部可信分配与业务事务分离会留空号；浏览器不能提交任意旧 ID）。无需当前建立永久逐 ID 映射/账本。

## 验证记录
Node v24.18.0、SQLite 3.53.1、npm 11.16.0、TS 5.9.3、Vite 8.3.5。使用新隔离工作树已有依赖，测试使用 N1b/test-home、test-tmp；非实际 environment，fixture 清理。第一轮 17/17，正式重复 17/17（runtime 424.216ms，shell 0.650s）。5 身份测试：29 种 round-trip 边界、同值不同类型、非法 numeric/kind、非法字符串、registry/ref freeze。12 allocator 测试：显式初始化/29行、缺失 authority 不创建、非空根拒绝、独立 kind+workspace/混合批次、重启/空号、非法批次、溢出及跨 kind 原子回滚、SQL 防减/删/超界、旧 schema/缺失行/trigger、跨根复制、活跃文件替换/symlink、完整 floor 检查。
| 检查 | 命令/方法 | 结果 |
|---|---|---|
| 单测 | canvas-agent/node_modules/.bin/tsx --test src/identity/identity.test.ts src/identity/allocator.test.ts | 17/17 PASS |
| 静态 brand 检查 | tsc --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck src/identity/identity.test.ts src/identity/allocator.test.ts | PASS，@ts-expect-error 跨类型/裸数/formatRef 三项；0.968s |
| Agent build | npm run build | PASS，4.323s |
| Web typecheck | node_modules/.bin/tsc --noEmit --incremental false | PASS，14.005s |
| Browser bundle | Vite build({configFile:false,build:{lib:{entry:src/lib/identity.ts,formats:['es'],fileName:'identity'},outDir:N1b/web-bundle,emptyOutDir:false,minify:false}})，动态 import 产物检查 registry29、S3、T12 | PASS，199ms，2.36kB / gzip 1.05kB；无 node:sqlite/node:fs/allocator 字面 |
全部命令组合 shell 20.44s exit 0。未执行完整旧业务回归、真实多进程并发/锁超时/crash-recovery 或浏览器创建链，N1c/N2/N3/N5 后续测试。未启动任何服务，无 GPU/H3/Codex。

## 冻结与保护
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N1b/：
- N1b-source.patch（相对 N0 累计实际基线而非 HEAD）SHA256 0a2345caee15b2c685310c3986e09bcd37a50ed302126f16c17834a1efb34ded；git apply --reverse --check PASS。
- source-manifest.json SHA256 feae08babd5a66126bf5afac42cfb82ab7f884741bc61c9b77095da9cdce60de；8 文件 SHA/bytes。原 N0 4045 路径中新树仅 Dockerfile、Agent package.json、Web vite.config.ts 变更；新增 5 文件恰为上述 TS 模块及测试；其余 4042 项一致。原 I4c 工作树 4045/4045 一致。真实新 environment 子目录仍为空；生产与旧 I4c 服务端口仍监听，新3324/17474 未启动。未写旧实验数据/凭据；本轮未重新哈希全部275受保护媒体文件。
- unit-tests.log SHA a622935d0d4c5caecdaa3a7ac879d670101b2ad3f092da21ae6b47200f4e8571；brand-typecheck.log 78c660be87964d73e6464043b88ebe5159f2c9bb289ad496e2f26aefeeac1d3e；agent-build.log d64e53bb391db3f60c62ec9ad338f3687f5b57b96b0d9ec235f8d92d08550d52；web-typecheck.log b0b36570d41cc213339febe3dc5b1d517e8fb49fe7faf14249c8b3a76e7ff9d8；web-bundle.log 6db0b7c43f448ab505ac3cab44cb49f79d7e6828972e40d476a851f337d0b3a6。
复现：新隔离树 HEAD → N0/full-baseline.patch → N1b/N1b-source.patch，依序 apply --check/apply；不改原工作树。当前无异机备份。

## 下一步 N1c
在独立 fixture 实测多进程同步并发、同 kind 唯一/混合批次、不同 kind 同号、数据库锁/超时、进程退出、跨进程重启、故意回放同根旧 DB、缺失/替换 authority、故事备份恢复不回退 allocator；补齐显式恢复门与后续操作受阻验证。必须区分正常重启与 operator-confirmed recovery；完整 workspace 丢失且无可信 floor 不准恢复旧身份空间。任何同路径静默回滚无法自动检测的限制明确记入产品操作约束。完成 N1c 后才进入 N2 业务 schema；本阶段的前缀29类、1024 batch、5000ms busy、canonical root/新空根及纯模块放 Agent 的位置均为本轮最小工程细化，可根据实际验证调整。