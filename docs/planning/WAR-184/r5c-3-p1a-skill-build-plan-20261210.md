# WAR-184 · R5c-3 P1a-2/3/4 Skill组织与P1b建设任务
2026-12-10。依据[覆盖索引](r5c-3-p1a-method-coverage-20261210.md)、原型先行修订及E8。Chat静态准备完成候选，非Skill建设完成、非冻结。

## 内容组织（工作命名，可随写作合并）
四职责入口：narrative、art-entity、directing、creative-synthesis。共享 professional-foundation 持有F/I/D/E、来源/未知、事实与人物/观众认知边界、时间/空间/身份连续的共同语言、作品目标、授权及实际证据边界。不要将所有深层方法放进共享提示。专业正文由一处维护，其他职责明确读取/应用，非复制四套。职责提示词仅规定目标、优先序、职责边界、成果价值、判断权限，不硬编码作品/模型参数/流程。
- Narrative：事实因果与叙事功能(G1)，人物心理/关系/状态(G2)，主题/聚焦/主观(G3)。三内容块不等于三个Skill或步骤。
- Art & Entity：G7原创艺术方向、实体与参考、声音身份；复用共同状态/知情及空间知识。模型提出实际视觉候选；专业Agent定目的、控制区、评选、修订。
- Directing：G3表达应用、G4表演/调度/声音、G5摄影/观看任务、G6镜组/剪辑/声画/生成桥接。光色专业原则单一来源，美术决定世界外观、导演决定镜头实现。
- Creative Synthesis：独立主张、主动跨专业创意组合、全局取舍和反馈；必要时读取前三职能专业正文。不是Coordinator或管理审批。
- 工具手册单独按真实版本核验 H3/Tela/ComfyUI、声音/简单编辑；具体参数、输入模式、失败、授权及资源互斥。P1b仅文本任务不调用生成；P2前补核后端与工具。作品原文/采用/未决/专业成果/真实媒体与通用Skill分离。

## 最小运行环境（只读CLI核查）
Eric systemd WorkingDirectory 实查 unified-90ae2b8-war174-i7r1；标准 pi 1.8.0 (/home/sean/.pi/agent/bin/pi)，codex-cli 0.175.0。pi --help 实际有 --skill path（可重复）、--append-system-prompt text/file、--session-id/--session/--session-dir/--no-session、--no-context-files/--no-mcp/--no-extensions；--no-skills会禁用技能，不能未经验证与--skill同时使用。Codex exec --help 实际有 -C、-s、--skip-git-repo-check、--ignore-user-config、--ephemeral；exec resume 支持 UUID/名称。实查全局 ~/.agents/skills、~/.codex/skills、~/.pi/agent/skills 存在，项目 .agents/skills 存在。CLI help确认入口能力，不证明真实Skill注入或隔离，也未调用模型。标准 PI/Codex 均候选，不加宿主、worker桥接或封装。
建议独立目录 /home/sean/projects/war184-prototype/（尚未创建）：
  skills/<skill-name>/SKILL.md（可含 references/）
  roles/<role>.md
  manuals/（执行需要才读）
  works/<work-id>/source.md、current.md、专业原稿与修订MD、media/（按作品实际增长）
  sessions/（PI可按职能指定，Codex记录thread ID即可）
  .agents/skills/（只有Codex原生发现需要时才在独立根目录配置或链接本地Skill；不得改全局/生产）
目录是建议，不要求固定文档模板或所有文件立即存在。作品current.md仅当前采用/约束/来源版本/未决及导航，不悄悄成为B式共享理解层。A+和B使用同原文/方法/职责，B额外独立维护理解文本（剧情主责候选），同条件验证，不改专业分析深度。各专业明确维护责任，原稿、候选、采用区分；文件冲突人工核对与普通版本文件即可，不实现锁/Schema/API。保持同目录各角色不同会话ID，首次独立起稿不注入未采用他人方案；必要事实可共享。恢复测试用新会话仅凭作品文件。
PI候选直接调用：cd 原型根；pi --skill 共享入口 --skill 本职能入口 --append-system-prompt roles/相应角色.md --session-dir sessions/相应角色 --session-id 独立UUID -p '读取指定作品与专业正文，完成指定任务'。先核当前模型，禁止为本轮启动Strata/GPU。检查是否自动加载无关全局/项目Skill；无新工程，必要时用标准隔离配置参数或改用Codex。
Codex候选直接调用：codex exec -C 原型根 --skip-git-repo-check -s read-only --json '读取明确路径下共享与职责SKILL.md及必要正文，再完成文本试题'；写作经任务授权可用 workspace-write。原生发现优先试原型局部 .agents/skills；若标准发现/触发不稳定，明确读文件作为普通上下文使用，并诚实标注不是原生Skill发现。首次创建正常持久会话，记录thread_id；续接 codex exec resume ID '任务'，不得用--last混职能。--ephemeral仅一次性测试，不能作为持续会话。以上均为待实测命令形态，不保证当前模型可用性或全局技能隔离。
P1b加载验证须实测：唯一原型Skill名称、真实路径与版本/hash；使用陌生小型题且只有对应正文包含特定判断原则，记录模型请求、会话ID、可见读取工具轨迹或可核实注入证据、输出；不以模型自称读过为证据。抽查各内聚模块实际正文读取、不同会话隔离/续接和空会话恢复，缺项局部修正。若只有显式文件读取证据，标记该模式；不宣称原生发现通过。不要求所有方法/角色同轮执行。

## P1b 实际编写计划（按批组织，不是创作流水线）
P1b-1 共同基础 + 剧情理解：复用S六篇及W有用原则，剥离N/W/D、T0–T4、覆盖字段、写入审批及引用键；整合M1a/b的5W1H问证、NKW聚合/阅读提醒、心理四维、Narra/STAGE/承诺检查、场功能；保留案例反例，实际加载测试及陌生剧情题。交付可用入口、职责提示、必要详细正文，不仅提纲。
P1b-2 美术与实体：复用W身份/状态及X光色、连续性、视觉基准；结合2a/E7c-1a四项轻量美术和声音身份，示范两种艺术方向、可拍需求、约束/放权、指定参考未知与候选评价；去模板和模型无证保证。文本试题不生成。工具手册只列待核现有来源。
P1b-3 导演视听：从D embedded四stage实际专业正文迁移，按M2/M3 sources.tsv回查WAR-89 DS/TF/VM指定段，整合PROSE P01–04/06–08、FilmAgent/CineCrew、ShotBench术语、ViMax、邻镜+全局及Murch、2b/c真实素材/音频/剪辑选择。保留反例和条件，明确电影镜头/生成/剪辑边界。陌生题检查观看任务、替代拍法、邻镜及全片、声音与实际待证。无需启动媒体。
P1b-4 综合创作：新写独立作品主张、跨职能新组合、冲突/取舍及反馈的专业方法、职责提示；用同作品多专业冲突候选测试主动创意、边界和全片体验，不替代专业初稿或强制统一风格。
P1b-5 Chat汇总核查：对照G1–G7及E8，核方法正文可操作、案例/反例/适用边界、共同知识重复及所有缺项；实际加载、独立会话、局部修订及恢复记录。Astra High在四职能正文及样本齐备后一次集中独立审核，给实际文本/覆盖索引/失败例，不再审架构、不每批调用。修复真实缺陷后才进入P2，质量尚需真实短片。
每批用陌生非钥匙示例的小文本任务，区分已应用、有理由不适用、待媒体、遗漏；不要求固定表/报告配额。Chat审核事实/专业理由/反例/下游可用，后续P2真实生成、A+/B同条件、Art-0/1必要局部对照、人工视听与局部修订；不强制Original。先建设再观察工程缺口。

## 本轮退出状态
P1a四项已形成可执行建设准备（静态Conditional Pass）；P1b尚未编写或实际加载。选择独立目录/工作名/顺序为Chat建议非冻结；无业务代码、生产Skill、部署、GPU、媒体、模型调用或新宿主改动。未完整复查WAR-89全部正文和上游许可细节，P1b-3按定位补读；不把静态覆盖当质量通过。下一步P1b-1。
