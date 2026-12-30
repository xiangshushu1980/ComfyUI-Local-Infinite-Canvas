# WAR-156 · G4b 隔离发布候选验收

状态：本机发布构建、实际 launcher smoke、完整回归均通过；待 G4c 多轮维护与 G4d 独立复核，不是正式安装授权。
冻结提交 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，G4a 基线 8ba3d4dd1110868e042ab5f74680ef3ff67439e0。中间提交 8bc08ad4b3510b698900045b9c5e02255aaac49f。
依据 G4a-skill-maintenance-design-20261126.md、G0d §6。

## 候选与依赖

- 发布候选：/home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/releases/bbf61a4412915a076a2cbd3d19a67d1bee72c9ef
- 实际 CLI：/home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/releases/bbf61a4412915a076a2cbd3d19a67d1bee72c9ef/bin/pdocs
- 候选 Skill：/home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/releases/bbf61a4412915a076a2cbd3d19a67d1bee72c9ef/skills/project-docs/SKILL.md（与 G4a 冻结版本 SHA 一致）
- 离线解析制品：/home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/parser-artifact
- 原 I4 固定 QMD 2.9.0 (aa247d0)、Lychee 0.24.2、rg 15.2.0、Node 24.18.0 的原发布清单核验通过并复用。未重建 QMD npm runtime，未执行 GPU、下载或安装新系统包。
- 未找到原始 wheel。使用 Eric sources 环境已有的 markdown-it-py 4.2.0、mdurl 0.1.2，核验本地 RECORD 中所有有哈希记录的字节与长度；RECORD 本身另行冻结 SHA，外部 console script 核验后不打包。保留元数据及许可证；89 文件 268434 bytes，固定 parser-lock.json 并核验制品/发布两份全部文件 SHA。不是上游 wheel 来源认证，也不声称跨 OS/架构可重建。
- 改用 5 参数离线 install-local.sh，PDOCS_RELEASE_ROOT 指定隔离根，launcher python3 -I -S -B，references/structure 从发布内 python-deps 导入，不依赖调用者 venv/site-packages/PYTHONPATH。旧源码开发环境仍可按原方式工作。安装器验证 parser 文件集合和哈希，缺失/多余/篡改时拒绝写目标。README/INSTALL 说明复用、激活与回滚边界。
- 首版构建通过但发现复制整个 dependencies 目录带入 ignored __pycache__；追加最小修正改从冻结 Git archive 取 dependencies/skills，重新构建、校验。将两次生成发布和 parser 制品移出 Canvas Lab docs，避免 1.1 GiB QMD runtime 污染业务文档范围；保留初版在 /home/sean/projects/project-docs-cli-candidates/war-156-g4b-20261126/initial-releases，明确不是验收目标。仅移动本轮生成制品，不改项目真实语料。

## 实际验收

1. stage-exit.txt 明确 STAGE_EXIT=0；隔离 PATH=/usr/bin:/bin 构建成功，版本检查和模块来源检查成功。最终 SHA256SUMS 110/110 条通过（测试前后），无候选 dependencies/skills/python-deps 的 __pycache__。Manifest SHA fb96215a7c90dec560172252fbd50f924137272d5460570f26ef0010dcb468da。
2. 实际发布 launcher 16 次命令 smoke 状态符合预期（包括无检查点、显式初始化/确认、locate/read、changes/outline、references、duplicates、structure、offline audit 0 broken；故意缺包返回 MISSING 而 locate 正常）。干扰 PYTHONPATH 中的假 parser 未加载；LAUNCHER_SMOKE_PASS。测试使用隔离 Git fixture/HOME/cache，不操作真实文档。
3. 从最终发布字节等同的 pdocs.py、python-deps、dependencies 与冻结测试源码组成隔离 regression 目录，使用系统 /usr/bin/python3 -S -B、候选固定工具路径和 CPU 模式；91/91 PASS、0 skipped、55.624s，UNITTEST_EXIT=0、DCR exit 0。新增制品完整性回归 1 项，覆盖有效复制、缺失、多余、篡改拒绝且未写目标。git diff --check 通过，工作树 clean。
4. 生产 pdocs 仍指向 I4 22e87b149e7b9035e496f66313292dd0f12c2fdf；生产 SKILL.md SHA ff919133f18c438ff259d1bfa59b57a207da3bed234f02e25308c6a4dcad8cdf 未改。候选 Skill SHA cc0210845694202d14cd66e5f8a24858fff3a8033a8f67cc07d065eeb3a2fd52。未修改生产环境、激活 symlink、Hindsight、真实 WIP 或 Ledger。Astra 0 次。

## 后续

G4c 按 G4a C0–C5 预注册真值，在 System Monitor 隔离真实语料、使用本候选 CLI 与 Skill，验证多轮、有效知识与重复、冲突、失败/局部确认、历史/WIP、实际阅读成本及同输入旧方式对照。G4d 必要独立复核后才提议安装，未经授权不切换。制品是本机固定版本复用，QMD runtime 约 1.1 GiB，不扩大为通用跨平台安装工程。

## 证据索引

- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/capture-parser.py SHA256 d9ae6ac0165a30e7f7a32e0cfea8f15c543a8bb8d41a165e4b433cf5413576e3
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/capture-parser.log SHA256 35025e78fb0bafa3c576f883b8e106ffe11b92364ae83c4d1d14becfb5b0fb8a
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/stage-initial.log SHA256 759535d76b0cb4878bec5c88d3ed2d16d8de18d81a9f5af204b487d2a83e0017
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/manifest-initial.log SHA256 75bc0bd3ea1f057fb9a12330be51ab89741faa1a86ee9adc23b636d2a61b1c38
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/candidate-root.txt SHA256 83fb949d4c7aa968daafc348d530093bc2143940b72688720210b62c9940ab2b
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/stage.log SHA256 01cf7a9ec366adf6759b7ec2abf374c0efa54d17a973fc8adc3d17780bfb82c0
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/stage-exit.txt SHA256 cb47b6b56853427dc9d8e299ff4d2ad31ae5501ec767c2ed1539877cc70c7258
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/manifest.log SHA256 6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/manifest-final.log SHA256 6b09d82d42960f6f22bacc230c3e2137cc90fe95981de60b5eb81a4df8426105
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/launcher-probe.py SHA256 17faf074d75cc002cd44433994af1d77a1466c48b3a3a76ad94f81e2d0438433
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/launcher-smoke.log SHA256 f1a44d34213e6b091f3d3ff4d3d98861a819d84685586fea4ba7781f1b99d27a
- /home/sean/projects/canvas-lab/docs/planning/WAR-156/G4b-release-evidence-p0Vwvp/regression.log SHA256 b23117fd3924080a660b721999bd29bb69f367e5fc5cc845ad8e5aad342945e3
