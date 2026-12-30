# WAR-187 · M2a 正式发布基线冻结（2026-12-12）

## 结论与范围
用户确认 Q1 完整 M2、Q2 审阅快照优先、Q3 固定真实发布基线并保留实验分支。M2a 源码基线与实际发布身份冻结通过；这是维护开发准入，不是重建发布或功能验收通过。M2b 在独立维护树执行，M2c 后续；正式部署另行批准。

## 1. 精确还原
正式目录 ~/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1。
对原基线 90ae2b8fad36e7e7937e957c0cf2e340c85b31d4 的完整 Git tree（1304 blob）比对，1299 一致、5 不同、0 缺失。差异全部为已上线 Tela：
- packages/server/src/models/tela-lifecycle.ts
- packages/server/src/models/tela-protocol.ts
- packages/server/src/models/tela-protocol.test.ts
- packages/server/src/models/tela-tasks.ts
- packages/server/src/models/tela-tasks.test.ts

实际开发树 war-159-i4e-v1-20261204 HEAD 17871cf5b6fe30509eafb42277cef044d53970fe 不变，tracked clean；未合并 WAR-174 未发布实现。新独立工作树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212，分支 war-187-maintenance-20261212，基于 90ae2b8 顺序 cherry-pick -x a625718、5ae3565、17871cf，无冲突，产生 70ee56f、b836a4f、2286707。HEAD 22867070bb1977a294d153186615048474f77e39，tree 152600b517cc49bf78c44ee18b3f2543e8b67250，工作树 clean。仅五文件相对原基线发生差异。隔离 cherry-pick 使用 core.hooksPath=/dev/null，避免未知宿主 hook 副作用，未更改持久 Git 配置。独立候选已提交到本地 Git，未 push；旧文档仓库既有改动未提交。

候选与正式目录的全部 1304 个 tracked 文件 SHA256 和可执行权限一致；再次 sha256sum -c 两端全部通过。相较 M1 选定范围，这是完整 tracked 源码树验证。版本 VERSION 仍 v1.0.0，旧 release 目录名不作为唯一真实版本标识。

## 2. 运行产物及依赖
证据目录 evidence/m2a-20261212/：
- tracked-source.sha256：1304 文件；
- release-extra.sha256：759 个额外文件（CLI 745，multi-format-renderer 5，workbench 4，director plugin 2，native launcher 3），排除 node_modules/.git/.cache；额外文件无 symlink；正式两清单合计 2063 文件二次校验通过；
- baseline.json：版本、路径、服务、配置 SHA、依赖元数据；
- source-delta.txt、pnpm-entries.txt、workspace-dependency-links.json、release-extra-symlinks.json；SHA256SUMS 7/7 校验。清单 SHA256 a2f6dbdd99647eaeec4cfd94a636bd59ecbcab1ac7aca0721b4546df0a793db7，baseline.json SHA256 df86cb025ad2e957a35b63a185553ae12919122c09b3b645e9a1f6f66b75f49e。
- Node v24.18.0，pnpm 11.22.0；正式 .pnpm 1112 entries，检查 224 个 workspace 顶层/作用域依赖链接，0 broken、0 outside release。不是依赖全文件内容审计。仓库 pnpm-lock.yaml SHA ada33cdc09060dfdbaac6f3d6bf6a9f44e1b83a57c3cf5abb5c5ec561d7098f4；安装 lock SHA b93f361f281833b773d3281ad99a637bd738c4ea73478fa47cff6c93431164dc；首次用单文档解析器失败（仓库锁为两个 YAML 文档），safe_load_all 后第二文档与安装 lock 完全相等，21 importers/1149 packages/1236 snapshots 共同项差异0。第一文档为额外锁部分，不因此认定安装漂移。
- native/launch.sh、host.mts、director.mts 为发布生成的额外入口；实际 launch 启动 TSX 源码的 Web/Director，CLI dist/ui 供前端，独立 SIWC 使用开发树 scripts/canvas-siwc。native 入口包含绝对路径及对已有配置/研究工作区的引用，不可直接复制启动隔离测试。配置只记路径与 SHA，不复制凭据、用户数据库或原始日志。旧运行产物保留不覆盖；回滚入口为当前正式 release 及 canvas-lab-web.service.d/90-d5-release.conf，指纹见 baseline.json。真实回滚未执行。
- 既有正式发布证据：开发树 docs/planning/WAR-174/i7e-r1-checkpoint-20261207.md（原 git archive + CLI/plugin 构建 + 原依赖，既有验收）；本轮仅还原现有发布，不重新判定全部旧测试通过。

## 3. 后续开发和部署门
M2b 从 2286707 干净维护树开始，不修改或复用指向正式源码的 node_modules 链接；准备独立依赖/临时数据目录，必要时只读使用包缓存，测试前核实真实 module resolution，禁止对正式工作区/服务发写入请求。前端编码遵循 Modern Web Guidance，按当前候选核对 CodeGraph 可用性；保留 M2b 预检、专业管理保护、逐项回执、CAS 和删除错误分类。M2c 保证审阅快照，最小原生归档 CLI，不建设完整专业续创副本。尚未安装候选依赖、重建产物、执行测试或启动候选；这些属 M2b/c 与 M6 的验收门，不能把源码一致性当成可部署证明。完整主分支治理归 WAR-169。部署前重新核对运行产物、依赖/配置、回滚方式及其他任务，明确排除 WAR-174 实验代码。

## 4. 现场收口
正式 Web PID73366、SIWC PID418 保持 active/NRestarts0；canvas.localhost/health HTTP200 protocol12 clients2 hasCanvas=true。无正式源码、服务、用户画布或 GPU 变更，不触碰 WAR-184/WAR-186。M2a 限定 PASS；下一检查点 M2b 删除正确性，已在 M1 用户确认范围内。
