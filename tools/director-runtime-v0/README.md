# WAR-90 Director text pilot

Python 3 标准库 CLI，面向 WSL/Linux。语义依据为 WAR-89 B-flex §12 和只读七文件 Skill。所有运行状态均标记 `war90-pilot-only-v0`，正式 WAR-35 approval 恒为 false。

## 整场剧本到 H3 草案

从剧本起草整场镜头和 H3 正文，使用[项目 Director Skill](../../.agents/skills/canvas-video-director/SKILL.md)。已有分阶段候选需要反馈或 A/B 审阅时，使用下方运行壳。一次从文本到结果的命令及可复制样例见 [WAR-122](../../docs/validation/WAR-122/README.md)。

## 快速上手

从 `/home/sean/projects/canvas-lab` 运行。此次已创建 `pilot-D`，重复 init 会明确报错。

```bash
python3 tools/director-runtime-v0/cli.py init \
  --workspace docs/planning/WAR-90/pilot-D \
  --source docs/validation/WAR-61/evidence/raw-package/toonflow-20261107/xia-61-script-D/script-D.txt \
  --skill docs/planning/WAR-89/director-skill-v0-candidate

python3 tools/director-runtime-v0/cli.py status \
  --workspace docs/planning/WAR-90/pilot-D

python3 tools/director-runtime-v0/cli.py run-stage \
  --workspace docs/planning/WAR-90/pilot-D \
  --stage intent --mode resume --dry-run

python3 tools/director-runtime-v0/cli.py resume-pack \
  --workspace docs/planning/WAR-90/pilot-D --stage intent

PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover \
  -s tools/director-runtime-v0/tests -v
```

`--dry-run` / `resume-pack` 仅输出 prompt。需要留档时，由调用者将 stdout 重定向到白名单目录内的新文件。CLI 所有 workspace 写入限定在 `docs/planning/WAR-90/` 的子目录。初始化不覆盖既有目录，路径中的软链接被拒绝。

## 单 Agent 外部阶段入口

`prepare-stage` / `submit-stage` 供现有 Eric Canvas Codex Agent 使用：该 Agent 依据冻结的 Director Skill 与阶段输入完成导演推理，Python Runtime 只负责输入冻结、门禁、结果校验和存储，**不会创建第二个模型或调用 Codex CLI**。infinite-canvas MCP 仍由已有 Agent 按授权使用；本入口不连接或写入 Canvas，不生成媒体。外部冻结包允许同一 Agent 在专业推理外围使用 Runtime CLI 和 Canvas MCP 完成准备、提交、展示；不得调用媒体生成或伪造审批。旧 `run-stage` 的嵌套生成提示仍禁用工具。

下面的 `$WORKSPACE` 应指向调用者已授权的试验工作区；这些示例不是修改现有批准 pilot-D 的授权。

```bash
python3 tools/director-runtime-v0/cli.py prepare-stage \
  --workspace "$WORKSPACE" --stage shot --mode resume \
  --scope '只调整 Shot02，保持非目标镜头' --targets Shot02

# 同一个已有 Agent 读取返回的 input_path，以现有 JSON transport 格式
# 把完整结果写到返回的 result_path，然后使用返回的 run_id：
python3 tools/director-runtime-v0/cli.py submit-stage \
  --workspace "$WORKSPACE" --run-id "$RUN_ID"
```

首次 Intent 使用 `--stage intent` 并省略 targets；下游阶段仍须人工 A，已有 Shot 的 Blocking 回退仍须明确 targets。Continue/Refresh 显式拒绝，不会隐式启动模型。

prepare 在锁内调用复用原 `packet()` 门禁的 `external_packet()`，创建唯一 `runs/<run_id>/`，原子保存只读 `input.txt` 与 `metadata.json`，不改 `state.json`。成功 JSON 包含 `run_id`、`input_path`、`input_sha256`、`result_path`、`state_sha256`（当前 state.json 原始字节 SHA-256）及 `status: prepared`。

submit 只读取该 run 下的 `result.txt`，锁内核对 prepared 状态、冻结输入 SHA、原始 state SHA，并重新通过 `external_packet()` 检查来源/Skill 原件与副本、候选及 A 基线。结果与 legacy `run-stage` 共用 `_apply_result()`：相同的 parse、冲突、目标、局部 Shot 逐段保护、邻镜 pending 与候选写入规则。局部有效修订清除当前 B 并等待重新审阅，历史 B 候选和审阅证据不变。`handoff=false` / proposal 未变仅记录运行，不新建候选，也不清除已有 B。

成功返回 JSON，失败以 `Blocked: ...` 输出 stderr 并退出 2。有效 prepared run 的提交失败会记录 `quarantined` 和原因，保留输入、结果及已写证据，不更新批准状态；缺失 result 也会隔离。成功、无交接和隔离后的 run 都不可再次提交。修正后应重新 prepare；prepare 后任何 state 字节变化（包括另一 run 成功或人工 review）都会使旧 prepared run 失效。

元数据明确标记 `generator: external-agent`，`model` / `thread_id` 为 null，`identity_verified: false`；这是外部操作者提供结果的来源声明，不是 Eric、模型或线程的认证。输出中的批准/身份字段不授予任何权限；A/B 仍只能通过显式人工 review 记录。

输入、metadata、candidate、state 各自使用原子文件替换，state 是最终生效指针；它们不是跨文件事务。进程中断可能留下未提交的 candidate/metadata 证据，不能据此认定已交接。继续信任本机操作者，不防手工伪造 metadata/state。原 53 项单测只验证本地文件交接与回归；独立 Eric Codex + Canvas MCP 单 Agent 的无修订 `no-handoff` 联调证据见 `docs/planning/WAR-90/single-agent-live-20261115/README.md`。真人 Canvas 反馈引发的专业修订/B 重审仍未验证。

## Legacy 真实 Intent 调用与停点

ChatGPT 独立审阅代码后执行下列命令。真实模型固定 `gpt-6-astra`、Medium，最长等待 900 秒。

```bash
python3 tools/director-runtime-v0/cli.py run-stage \
  --workspace docs/planning/WAR-90/pilot-D \
  --stage intent --mode resume
```

有效结果形成探索候选并停在 `awaiting-human-A`。模型返回的批准字段不会进入有效传输对象。实际用户交来 A 意见后，操作人保存原文为工作区之外的文件，例如 `docs/planning/WAR-90/user-A.txt`，再显式运行下列命令。示例文件需由真实意见创建。

```bash
python3 tools/director-runtime-v0/cli.py record-review \
  --workspace docs/planning/WAR-90/pilot-D \
  --checkpoint A --decision accept \
  --evidence-file docs/planning/WAR-90/user-A.txt --actor human
```

`accept|reject|revise` 均记录候选 ID、内容 SHA、用户意见原文与 SHA、时间及外部路径。`actor human` 是操作人的显式声明，`identity_verified` 恒为 false。操作人负责确认意见真实来自用户，CLI 无身份鉴别能力。工作区内的模型输出不能直接用作 evidence-file。复制到外部再冒充用户的行为仍依赖操作纪律。

获得真实 A 后，可按同一命令入口执行 `--stage beat`、`--stage blocking`、`--stage shot`，每次使用 `--mode resume`。B 通过 `record-review --checkpoint B` 记录，要求当前 Shot 及 Beat/Blocking 全场交接存在。B 人工接受表示用户已审阅 pending shots 的文本问题，媒体、几何、观众未知继续保留。

## Legacy run-stage 会话模式支持

| 模式 | 当前支持 | 验证边界 |
| --- | --- | --- |
| Resume | 每次新建 ephemeral 会话；普通阶段使用完整包，局部 Blocking/Shot 使用紧凑包 | 完整包真实调用已验证；紧凑包通过冻结模型输出离线重放，尚未重新实测模型速度与质量 |
| Continue | 显式拒绝，退出码 2 | 本机 0.167.2 帮助提供 exec resume，持久会话复用尚未实施 |
| Refresh | 显式拒绝，退出码 2 | 同上，调用者可明确选择 Resume |

实际调用保存 Codex `thread.started` ID。ephemeral 会话 ID 仅用于追溯。模型可跨阶段的全文恢复依赖存储内容。CLI 不自动把 Continue/Refresh 改名为成功。

真实适配器启用 read-only sandbox、禁用 shell 工具和 web search、忽略用户配置，并将项目说明读取预算置零。它创建 workspace 内的临时 CODEX_HOME，从现有 CODEX_HOME 读取 auth.json 的临时私有副本，供现有登录认证使用。普通结束/异常会清理该目录，SIGKILL 或主机断电可能留下临时认证副本，恢复操作前应由操作人检查 `runs/*/.codex-home`。运行日志、缓存目录均指向该隔离目录。真实 CLI 已在 WAR-90 两次真实模型调用中核验；新紧凑上下文本轮仅离线重放。

## 候选、变更和局部返修

一个 `state.json` 原子替换决定当前活跃候选及 pilot A/B。写操作由 flock 串行化。初始化在同目录临时目录中完成后 rename，父目录锁阻止协作进程重复创建。源码、Skill 原始路径及八份冻结副本在调用前后和 review 前逐一验 SHA，变更会阻断旧结果交接。status 将失效候选仅列为 history_candidate。历史 run 证据保留，新输入需新建 pilot 并重新取得所需用户审阅。

每个活跃候选携带目前有效的阶段全文。Beat 重写会使下游 Blocking/Shot 失效。Shot 返回 Blocking 时保留 Shot 上下文并标记目标及直接前后邻镜待复检；直接局部修改 Shot 也会标记相同的邻镜待复检。整场知情窗口、覆盖责任随 prompt 提交复核。

已有 Shot 后，局部回退可用下列形式。真实运行要在真实 A 后，离线模拟由 unittest 完成。

```bash
python3 tools/director-runtime-v0/cli.py run-stage \
  --workspace docs/planning/WAR-90/pilot-D \
  --stage blocking --mode resume \
  --targets Shot02 --scope '调整 Shot02 的动作间隙，保持原文知情顺序'
```

目标须属于当前有序 Shot 列表。模型报告的改动标识须在允许目标内。局部 Shot 还作确定性逐段文字对比：缺失、重复、重排或非目标镜头改写，以及申报漏掉已修改镜头，均隔离原始输出，不更新候选。上游硬冲突同样隔离；全局导言、自然语言语义及 Blocking 内隐藏越界仍需审阅。

`handoff=false` 或相同阶段 proposal 完全相同会只留 run 证据，不新建 candidate.json。是否有专业实质依赖模型诚实报告和人类复核，文字变化检测无法证明专业进展。reject/revise 清除活跃候选及线程引用，恢复包保留用户原因和有效 pilot A，历史被拒方案正文不进入工作候选。用户意见自身若引用旧方案，按否决背景阅读。

## 存储与验证边界

- `source.txt` 与 `skill/` 保存原字节快照，权限 0444，state 中记录来源、SHA 和初始化时间。
- `state.json` 保存单活跃候选、pilot A/B、用户意见与未知项。A 仅授权试验下游探索。
- `runs/<id>/` 保存 input、原始 result、events、stderr、command、metadata，以及实质交接的 candidate.json。
- metadata 包含输入/输出/事件 SHA、真实 thread ID、模型、模式、时间、范围和失败原因。失败/中断保留隔离证据。崩溃后 `started` 记录表示尚未提交的尝试，可检查后显式重试，重试创建新 run。
- 模型 JSON 仅为本 CLI 的实验传输封装。四阶段成果保留专业短文，未建立正式 DirectorPlan 类型或依赖签名算法。
- knowledge-index 和相关阶段卡全文进入输入。DS/TF/VM 外部章节仅以索引引用呈现，本版不自动检索这些章节，知识缺口需要模型明确报告。
- 测试使用临时真实文件系统、假生成器和假 Codex 子进程；另用真实历史模型输出进行离线重放，fake/replay 不能冒充新模型调用。测试覆盖状态、存储、输入和范围隔离，紧凑包导演质量、真实恢复等价性及媒体仍待验证。
- 信任本机操作人。软链接与路径检查防常见误写，无法抵御恶意并发文件替换、手工篡改状态或伪造用户身份。

## WAR-35 替换策略

保留原文、Skill 快照、原始调用、意见和 SHA 为迁移证据。WAR-35 冻结并提供真实接口后，用薄适配层替换 state 存储与 pilot review gate，按正式规则重新绑定来源、版本、Review/Decision 和依赖。现有 pilot accept 只能作为人工意见证据，迁移时需正式重新审阅与绑定，不能直接升级正式批准。WAR-52 投影、Canvas、GPU、媒体流程均留待其授权任务。

## WAR-90 局部紧凑 Resume 与非目标镜头保护（试验能力）

仅当使用 `--stage blocking|shot` 并传入有效 `--targets` 时自动采用 `war90-local-compact-v1`；否则沿用原完整输入包。紧凑包保留真实原文（以 JSON `source` 一次提供）、当前 Intent/Beat/Blocking/Shot 的完整专业 `proposal`、阶段 Skill/knowledge-index/review 方法全文、已批准 A 的绑定 ID 与 SHA、所有用户审阅文字及当前阶段未解风险；只消除重复 A 候选快照、累积重复 unknown、非必要的阶段传输附注和第二份 Source。输入前后仍按源字节、Skill 与候选 SHA 检查，不升级批准状态。

局部 Shot 修订必须输出每镜恰好一次、独占行首、与原次序一致的 `Shot01｜`、`Shot02｜` 等标题。程序按段落逐字锁定**所有非目标镜头**（包括文字、空白及段末备注），并检查模型的 `changed_targets` 不得漏报实际修改的目标。缺失、重复、乱序、越界、硬冲突均隔离结果。**全局导言**没有被该非目标段落检查保护；自由文本语义、真实导演质量和 Blocking 局部的隐性越界仍需审阅，不等于 WAR-35 正式 Schema。

新运行记录附加 `context_profile`、`prompt_bytes`，局部 Shot 合法变更还会写入 `verified_changed_shots`。局部无交接 `handoff=false` 可保留 run 证据且不提交新候选；直接 Shot 局部更新会向邻接镜头传播 `pending_shots`。

冻结证据与可复现离线测试在 `docs/planning/WAR-90/compact-local-20261115/`：原真实模型两次完整包分别 119,045 与 128,933 字节，相同冻结条件构建紧凑包分别为 72,486 与 77,431 字节，减少 39.11% 与 39.94%。复用此前由 Astra 真实生成、已保存的两份**输出文本**做离线重放，两阶段均被新运行壳接收；**不是再次调用 Astra**，模型端耗时/质量收益尚未测量。

默认 `Continue` 和 `Refresh` 依旧拒绝；本增量仅实现适配现有 `Resume` 的本地重建与确定性镜头文本保护。未来对正式 WAR-35 数据模型和会话重用的设计须单独验收。

## 已批准试点 B 的只读审阅交接包（2026-11-15）

可用于未来 Canvas Agent 的**文本审阅输入视图**，不是正式 WAR-35 Schema 或生产授权：

```bash
python3 tools/director-runtime-v0/cli.py review-pack \
  --workspace docs/planning/WAR-90/pilot-D-local-repair-v2
```

输出 `war90-director-preview-only-v0` JSON：原剧本及 SHA、Skill 哈希、A/B 绑定候选与原始审阅证据 SHA、四阶段全文、四个分镜独立正文/哈希、未证风险及明确的只读权限标记。仅在 Source/Skill/候选 SHA 均有效、A/B 用户证据文件仍在且其 SHA 与审阅正文一致、当前活跃 Shot 与已经接受的 B 完全一致、邻镜待复检列表为空时才输出；否则返回退出码 2。CLI 不创建画布节点、不调用任何 Canvas Agent API，也不会帮用户确认身份或批准正式 WAR-35 方案。

验证资料：`docs/planning/WAR-90/flow-canvas-handoff-20261115/README.md`。代码与 37 项单测、真实工作区 15 项只读检查的结果可复现。当前用户批准 B 是文本审阅，不证明几何、表演、视频或观众辨认已通过。

独立 Agent 通过 prepare-stage 获取的 stage 输入只约束专业结果：可以在其外围调用 Runtime CLI 和 Canvas MCP 来操作独立测试画布；不可运行媒体、改变权威来源或自签 A/B。旧 run-stage 的独立生成提示仍显式禁用工具。
