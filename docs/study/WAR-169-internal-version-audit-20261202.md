# WAR-169 P3 内部版本审计（2026-12-02）

结论：只读版本谱系、运行路径、工作树及差异分类完成；可进入 P4 决策设计。未做代码整合或运行验收。逐文件语义取舍及重叠补丁适配留作 P4/P5 门禁，不声称全部历史成果已合入。

## 依据与现场

Eric/kshell，仓库 /home/sean/projects/canvas-lab。复用 I4e 工作树 docs/validation/WAR-159/git-worktree-audit-20261201.md；原始审计目录 ~/.local/share/canvas-lab-validation/WAR-159/git-governance-20261201（root-before.status、worktrees-before/after、i4d-before.patch、i4d-before-files.json、commits.txt 等）。本次 GIT_OPTIONAL_LOCKS=0，只读 Git；未 fetch。三个 systemd unit active，WorkingDirectory 分别为正式根下 infinite-canvas/web、infinite-canvas/canvas-agent、comfyui-gateway；3000/17373/8190 HTTP 200。Agent ok=true、hasCanvas=false、clients=0、codexBusy=false；未验证真实画布连接，不重启或启动服务。

同一祖先链（左侧均为右侧祖先）：origin/main fe9ec31de7a22434563c549003069cd9890ba093（本地跟踪引用，未查远端新提交）→ main f8a288b7d355a54ea41c8aeb6368895ba878d128 → 正式目录 d6b6731e44b21260885160bd9e6825a7ed274143 → I3 1af62f7281e4db99d7d4e225de80d911a5289067 → P05 f6d253af58a54b00f260981c2bc9f02dc5989fbb → I4d checkpoint 67320232b26061ad99b5c950b442f6088f7764a9 → I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37。I4e 相对 origin/main/main/root/I3/P05/I4d 的独有提交分别 240/187/61/27/23/17；反方向均 0。I4e 是候选整合基线，不等于已部署。

## 工作树与分支清单

24 登记，23 实存，8 脏，15 干净，1 缺失 /tmp/war35-rc4-cleanpush-8Akk3K（未 prune）。下表为 git status -uall 文件计数及相对 I4e 左/右独有提交；M/D 包含 staged 与 unstaged；不含 ignored 文件。

| 工作树（短名） | HEAD | M/D/?? | 左/右 |
|---|---|---|---|
| canvas-lab | d6b6731 | 20/4/4534 | 0/61 |
| war-126-r2k2-isolated | c5cc09b | 0 | 26/64 |
| war-151-i1 | 3189ccb | 0 | 36/64 |
| war-157-i0 | 46d7417 | 0 | 14/61 |
| war-158-i1 | fb75d55 | 0 | 0/49 |
| war-158-i1e-review | 9687406 | 0 | 0/54 |
| war-159-i4b1b | 6732023 | 3/4/195 | 0/17 |
| war-159-i4e | 0d05520 | 1/0/7 | 0/0 |
| war-162-short-id | 1af62f7 | 24/4/29 | 0/27 |
| war-164-p05 | 1af62f7 | 44/4/158 | 0/27 |
| war-164-p05-local-short-ids | 1af62f7 | 43/0/258 | 0/27 |
| war-164-r4b-original | 1af62f7 | 58/4/373 | 0/27 |
| war-35-stage-b | d2ec002 | 0 | 3/178 |
| war-35-stage-b-rc2 | baced88 | 0 | 6/178 |
| war-35-v0-freeze-preflight | f00be85 | 0 | 8/178 |
| war-36-38-42-interface-audit | dec67f8 | 0 | 4/64 |
| war-36-d1-astra-audit | 9f30a5e | 0 | 6/64 |
| war-36-d1-offline | 7378ae0 | 0 | 5/64 |
| war-36-d1-sol-repair | 01d2fe1 | 0 | 9/64 |
| war-38-empty-frame-fix | 0c5e3d6 | 0 | 6/64 |
| war-38-h3-compiler | 7d01652 | 0 | 5/64 |
| war-42-i2 | 8df3a4f | 0 | 0/37 |
| war-44-i3 | 1af62f7 | 6/4/213 | 0/27 |

正式根 status 与昨天原始 root-before.status 的行集合差异仅新增 P1/P2 两份报告；没有删除行（不是内容哈希一致证明）。4534 untracked 多数为 docs/validation 4292、docs/planning 210；不能把它们当成源码。正式根 10 个非 dist 产品修改：markdown package/src/index/styles、public/plugins/index.json、canvas-image-toolbar-tools、canvas-node、canvas-top-bar、en-US/zh-CN、project.tsx；共 +231/-34。仅 canvas-node/project.tsx 与 root→I4e 提交路径重叠。WAR-97 分支 6 个前端源码，正式根 5 个字节相同，project.tsx 相对该分支 +61/-19，需保留正式根后续 V 键行为及原编辑器导演接线。其他 untracked 非 docs/dist 为 Qwen Prompt Enhancer 7 文件、markdown.js、WAR-37 两原型插件 JS、WAR-42 study 链接/目录；分别保留资源、重建发布产物、历史参考。dist 单独处理，不能覆盖源码；不提交原始实验媒体/缓存/数据库。

## 分支差异与处置建议（非合并授权）

- 保留 I4e 已冻结链：WAR-158/42/44、162、I4b/c/d 与 WAR-164 P05 本地短引用。昨天精确 19 文件 P05 checkpoint f6d253a；今日对 war-164-p05-local-short-ids 的非 docs/dist 脏路径 64 文件与 I4e 字节相同，唯一额外为 web/node_modules。I4d 原树无非 docs/dist 脏路径。不要重做已验收成果。
- WAR-162 旧树非 docs/dist 25 相同、9 不同；WAR-44 2 相同、2 不同（revision-store/runtime）；作为较早阶段证据，后续差异须按 I4b/d 继承验证，禁止整树覆盖。WAR-164 P05 大实验 37 相同/25 不同/133 I4e 不存在；R4b 36 相同/40 不同/64 不存在。含 integer camera/H3、backend-ledger/blob-store 等实验，不自动引入；依据用户取消替代编辑器、最终本地短引用最小范围归档参考，未证明每一实验文件无价值，未来按明确需求挑选。
- WAR-126 与 WAR-151 分支虽然存在独有提交，I4e 已包含许多同名同字节文件，其他共同改动位于 SceneMap、session、HTTP/MCP、bridge、project 等；WAR-151 45 非 docs/dist 文件含相机与 SceneMap，多数已同字节；禁止整分支回灌，P4 列关键接口契约、P5 回归检查并补真正遗漏。WAR-38 两分支后继 5 非 docs/dist 路径与 I4e 全同字节（prompt optimizer 和 H3 compiler），不需重复合并。
- WAR-157 I0、WAR-35 设计冻结、WAR-36 审阅、WAR-101 CAST、WAR-42/WAR-95 旧设计分支的相对分叉源码差异检查仅 docs/dist 或研究材料。以索引和原始资料保留，不强制将所有证据合入运行树。WAR-37 原型仅 public plugin/prototype，历史参考，不替代原编辑器。WAR-97 真实使用交互必须迁移（优先正式根最终补丁）。
- 正式目录 AGENTS/docs 导航、规则、研究及证据保护；P1/P2/P3 报告仅新增未提交文档，待 P4 确认治理路径。原目录与历史工作树不删不挪。
- canvas-lab-backup 独立旧仓库，HEAD 5d3582ee3c129fa31f39be37fca759d8ca3bc3af，codex/infinite-canvas-development，无 Git remote，结构 app/docs/experiments/services；2 已修改 AGENTS.md/docs/design/README.md、496 untracked 主要旧实验和 app/web。不是三个正式服务 WorkingDirectory，不作整合基线；保留原样、按需查早期研究，未验证所有旧实验内容。
- I4e 当前 1 staged Skill 修改及 7 untracked（resume-context、S1/S1b 设计、独立审阅、预检、原 Agent 复用 JSON/报告），全部文档/Skill，无新产品源码。最新 S1b1 Astra PASS WITH CONDITIONS：文件准备 PASS，真实模型发现/恢复未证，正常 Canvas 缺 I4e Director 能力，S1b-2 BLOCKED。保护原 workspace/认证、Story/registry、IndexedDB 正常 origin canvas.localhost；原 I4d Story 不改。不得把迁移部署与真实用户验收混为一谈。

## P4 决策入口

建议先确定整合策略：A 以 I4e 自主成果为候选，吸收正式根真实用户交互及必要 Gateway 维护边界，形成可用主版本；上游 v1 架构/3D desk 分独立兼容评估，按明确收益选择性吸收。B 以 v1 为新底座，移植 Director/Canvas Agent/旧插件和 Gateway（高风险，数据不兼容）。C 维持旧主线与第三方分支长期分离（与统一目标不符）。建议 A，不等于放弃上游。P4 需冻结路径/文件级迁移、资源租约门、验证、生产切换与回退方案；用户确认后才开始 P5。未核实远端当前 main、所有历史差异的逐行语义、实际运行进程内源码版本、浏览器连接与数据迁移、GPU 门回归；不承诺已完成整合。无代码修改、无推理/重启、无 Git 提交。
