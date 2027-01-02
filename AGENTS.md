> **已归档（2026-12-31）**：本仓库已整体退役存档。当前主力仓库为 `~/projects/canvas-lab-web`（infinite-canvas 上游 fork + 重写 gateway）。归档说明见 `~/projects/archive/README-canvas-lab-main-repo-20261231.md`。以下内容均为历史快照，不代表当前状态。

# Canvas Lab rebuild worktree

- This project starts from the `ComfyUI-Local-Infinite-Canvas` reference repository, not from the upstream-derived `/home/sean/projects/canvas-lab-backup` implementation.
- The current goal is to test the reference project and selectively strip/adapt it. Keep conclusions tied to the checkout and commit being examined.
- Use the local CodeGraph index (`.codegraph/`) before searching or reading code when it covers the question. Refresh it after source changes when needed.
- Read `docs/restart-baseline.md` for the starting commit, carried-over changes, and the relationship to the updated Canvas Lab documents.
- Do not treat old Canvas Lab stage plans or the current upstream-derived worktree as implementation truth for this project.
- Consult `docs/feature-audit.md`, `docs/validation-matrix.md`, and `docs/rebuild-plan.md` for current review decisions, verification status, and sequencing. These documents are planning evidence, not proof of runtime success.
- This project deploys entirely in WSL. The reference Windows launcher is not the deployment entrypoint. Before deleting or replacing a module, inspect CodeGraph impact/callers and confirm in source; record tests and rollback. Do not modify application code, dependencies, services, GPU workflows, or the existing ComfyUI environment without explicit authorization.

## Personal-use development priorities (2026-11-24)

- Canvas Lab is a personal, trusted local AI creation tool, not a commercial multi-tenant service. Prioritize core creative capabilities and real results; then functional correctness and stability; then convenience and interaction.
- Keep safeguards against data loss, wrong-project operations, stale results, credential disclosure, and runaway resource use. Do not impose commercial security hardening, multi-tenant authorization, or elaborate infrastructure as default prerequisites. Record deferred risks explicitly; reassess if exposure or trust assumptions change.
- Use Astra High for complex core algorithms, architecture and consequential review. Prefer direct ChatGPT implementation and focused regression for routine work. Preserve existing GPU lease, production-change and experiment authorization boundaries.

- Work toward real AI-assisted creative projects as soon as the core workflow is usable; iterate from actual use. Do not add backup/restore, import, multi-device synchronization or other speculative edge-case features or acceptance gates unless the user explicitly requests them. Preserve existing useful behavior without expanding its scope; keep essential correctness and data protection.

## Development agent workflow

- **Modern Web Guidance（前端编码前必用）**：新增或修改 HTML/CSS/DOM/浏览器 API、React/TypeScript 客户端交互与 UI 行为前，先检索并读取相关指南；Codex 使用已安装插件，ChatGPT→DCR 使用同一 CLI。遵循 [Modern Web Guidance 使用约定](docs/agent/modern-web-guidance.md)。只约束当前任务涉及的代码，不默认扫描或现代化无关旧代码。
- **Canvas Lab 服务启动（ChatGPT/DCR 与 Eric Codex）**：操作或打开画布前按 [Canvas Agent 远程操作与服务启动约定](docs/agent/canvas-agent-remote-control.md) 检查 Eric 上的 Web、Canvas Agent、Gateway。日常默认复用 `canvas-lab.target` 并仅补启动缺失服务，逐项验证 HTTP 健康；明确隔离测试时遵守测试约束，不擅自启动其它服务。不要因前端 HMR/单项修复重启整组服务；不要自行 `enable` 自启动。ChatGPT 直连 Canvas Agent HTTP API 不要求另外启动 Codex App Server/MCP；启动 Gateway 不代表可以启动 ComfyUI 或提交 GPU 任务。

- **独立审阅协作**：遇到方案、代码或导演产物审阅，按 `docs/agent/review-agent-collaboration.md` 发起一个主审阅 Agent 和 1–3 个隔离 Reviewer；普通审阅优先轻量模型，复杂架构才升级。审阅 Agent 不得代替用户 A/B 批准。

- **项目文档**：任务接续及知识维护按用户级 `project-docs`（Read / Maintain / Audit）与 `linear-task-collab` 协作；ChatGPT 经 DCR 按条件显式读取 Skill。正常利用宿主 Hindsight 记忆及综合观点，按插件规则运行；不可用时降级。
- **Linear**: Use the available user-level Linear integration for this Rebuild project's tasks, progress and acceptance; the `linear-local-agent-pilot` skill is for bounded local-agent pilots, not general project management. Do not reuse the old Infinite Canvas project's completion status.

## GPU/ComfyUI resource contract (all agents, including ChatGPT via DCR)

- **Before any ComfyUI GPU submission**, follow `docs/agent/hive-comfyui-dcr.md` and the existing user-level `comfyui` Skill. Use `hive-resource inspect --for comfyui --json` first: Hive already knows ComfyUI's service/queue/lease policy. Do not create another GPU resource manager or apply an arbitrary global 15 GiB free-VRAM gate to ComfyUI cached models.
- **Actual GPU execution must hold a verified Hive `gpu:0` lease**, with heartbeat, one-shot submission intent, prompt/history/output SHA evidence and terminal release. Agent-originated direct ComfyUI HTTP calls are not exempt from Hive. Do not start a second ComfyUI instance or interfere with unrelated leases/jobs.
- **Identity is real, never synthesized.** Codex/Pi with a real host session may use Hive `prepare --for comfyui` and the shared workflow runner. ChatGPT→DCR without a Codex/Pi host session uses Hive's existing `inspect` + direct `lease acquire` and the native ComfyUI API; `docs/agent/scripts/hive_comfyui_dcr.py` only wraps check/acquire/heartbeat/release and does not submit jobs. Never fake `CODEX_THREAD_ID`/`PI_SESSION_ID`/`HIVE_CONVERSATION_ID` to pass runner checks.
- **Canvas experiment display/IDs**: consult `docs/agent/canvas-experiment-presentation.md` and read `docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json` before addressing or creating experiment groups. Use one stable, monotonically increasing number per experiment (not per image). For NEW experiments, put number, title and body together in the main Markdown node; do NOT add a separate ID/title TXT node. Current Agent plugin-node creation is not yet verified: keep that as an explicit integration limitation, do not silently alter production schemas or block unrelated experiments. Existing experiment evidence nodes are preserved; the 001–006 index uses a single current TXT heading per group (historic number cards archived in `canvas-index/reflow-v2`). Browser Markdown/SVG/HTML plugin presence does not imply the current Canvas Agent schema can create those plugin node types; do not claim that API capability until verified.

## Task-based documentation routing

- Documentation entry: `docs/README.md`; select one task-specific category rather than loading all documents.
- Canvas/Agent: `docs/agent/README.md`; workflows/H3: `docs/architecture/README.md` and the Gateway prompt skill; tests/WSL: `docs/validation/README.md`; design choices: `docs/planning/README.md`; archived context: `docs/history/README.md`.
- Documents with dated HEAD or test evidence are snapshots. Verify current `git status`, source and runtime before claiming implementation or completion.
- Preserve root-level `docs/*.md` references while there are uncommitted changes and historical links; the category folders are lightweight navigation, not duplicated sources of truth.
