# WAR-170 · D4 基础配置版本与共享缓存（2026-12-06）

状态：实施、限定真实模型验证及正式宿主部署完成；保留剧本 Agent 人工体验检查点，不关闭 WAR-170。
依据：d4-session-affinity-validation-20261206.md、d4-session-affinity-recovery-deployment-20261206.md；用户本轮授权。开发树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204，实际基线 282fa76（继承 4b58f2c），实施 f3ea890779f66c5a9fb9fc23d3413e6b19b9fb82，tracked clean，本地提交，未推送。保留 WAR-171 并行成果。

## 1. 实施决定
- 三层：基础配置（实际 model-facing 指令、角色 AGENTS.md、Skill、工具定义）；作品初始化及知识上下文；独立主会话/Side Talk 的完整历史。现有作品种子与原生归档不重构。
- professionalBaseConfigHash = SHA256(JSON.stringify(["professional-base-v1", role, instructions, orderedToolManifest]))。工具清单含名称、type、description、AI SDK asSchema 转换的实际 JSON Schema、providerOptions；不含项目 ID、线程 ID、用户对话、执行闭包、凭据。工具顺序参与版本。正式执行与交互模式若有效指令/工具不同则是不同版本；非模型可见代码实现修改不一定改变版本。
- SIWC v2 affinity = deterministic UUID derived from SHA256(JSON.stringify(["siwc-affinity-v2", groupId, role, model, baseConfigHash]))。独立于 project/thread；本地连接 key 仍含 project/thread/group/model/role，严格历史匹配及 affinity 变化重连由现有桥负责。session-id 只是服务端缓存亲和提示，不是可寻址缓存对象；保留 HTTP fallback 及全量恢复，未改传输代码。legacy helper 无 hash 时保留 v1。
- 角色文件加载从启动时一次性读取改为新会话/每轮读取所选角色实际文件。剧本、实体读取 skills/{role}-skill/{AGENTS,SKILL}.md；导演 Skill 现有打包源 src/skills.json 中 SKILL.md.markdown，AGENTS.md 仍为角色文件。系统代码/工具定义修改需要加载新宿主代码；不会对运行中的进程热替换 JS。实际指令及工具由同一 agentDefinition 生成，在发请求前复核 hash，避免 identity 与 payload 分歧。
- 新建、replace 及 Side Talk 记录 baseConfigHash；旧交互会话在下一轮迁移最新有效配置并保留历史，已有不同 hash 时记录 previousBaseConfigHash 和提示；无 hash 的旧会话首次补记。新 Side Talk 继承父完整归档；父版本不同则使用新版本并提示。未建冻结旧配置的版本仓库；正式任务原角色/执行绑定等校验保留。未来 MCP 函数工具若进入同一 ToolSet 清单自然参与 hash，尚无 MCP 运行时接入。
- 无缓存服务、缓存数据库、主动预热、额外模型调用机制；不改 WAR-172 Edit Message，未来其历史分叉可沿用独立 thread/完整历史及同配置 affinity。

## 2. 验证
定向回归 13/13 PASS，覆盖角色差异、同/跨作品、版本变更、tool schema/description/order/namespace/add-remove、文件加载、旧历史迁移及 Side Talk。Server 全量 66 项：47 PASS、19 SKIP、0 FAIL。tsc 仍报告未修改文件 professional-usage.ts:10 的 cached_tokens 类型和 server/models.ts:153 的 HeadersInit 类型问题；本次未扩大修复。未改 UI/未重新构建 UI。
临时验证宿主从实际主线启动，真实 SIWC 正式桥 + Luna；复制 S@1/N@6 权威库用于原作品上下文，另建不同初始化的无绑定测试作品；修改仅临时角色文件 AGENTS.md（注释），不动正式 Skill 或生产作品。8/8 真实响应及隔离断言通过，无 GPU。日志含 7 full / 1 delta WS 完成，均为有 affinity 的现有通道；无 fallback。以下 cached/input 均为模型实际使用量，elapsed 为宿主调用毫秒：

| 场景 | cached/input tokens | elapsed ms |
| --- | ---: | ---: |
| main-init | 6656/6772 | 4575 |
| side-inherit | 6656/6870 | 5054 |
| side-set | 6784/6934 | 2031 |
| main-recall | 0/6828 | 1026 |
| main-new | 6144/6781 | 2036 |
| other-work | 6144/6413 | 2536 |
| version-new | 3968/6797 | 2033 |
| version-other-work | 6144/6429 | 6561 |

v1 hash 280c1605dba64c0faf2a4ed2c95b185e7cf41e5997a87356a34c89e0e35644e3；v2 hash b6a655471191a1ece5d998519c789393e4a9e52f451b0c5fb73c913a2c35cf91。相同版本的实际 developer 首项相同，工具 SHA 一致，跨作品 seed 不同；改版 developer 项及 affinity 变化，工具 SHA 未变。Side Talk 正确继承 BLUE-13 后独立设 RED-29；主对话仍 BLUE-13；新会话及跨作品返回 NONE。businessUnchanged=true。DCR 外层退出码 1，脚本已输出 DONE，结果、断言及正式桥 8 次完成日志齐全；外层原因未定位，临时 17587/17588 无监听，故不为重复统计重跑模型。只证明本次观察的命中与隔离，不证明 session-id 的因果独占性、缓存存活时长、每次续聊或跨作品必命中。其他角色/工具定义变更经自动测试，未各自再做真实模型请求。

## 3. 正式部署
2026-12-06 Eric 现场：实际 DCR kshell 连接、Eric 在线；Web 3000、SIWC active，Gateway inactive。部署前专业 run 均为终态或 tombstone，媒体任务两项 completed，Coordinator tasks/attempts 均终态；SQLite quick_check OK。
原 host.mts 在启动时一次性读取各角色 Skill 和 AGENTS.md；改为引入 professionalSkillFiles(skillRoot) 并传入 directorTextSkillLoader。第一轮文本修改断言因遗漏原 AGENTS 加载行中止，未写正式文件；核对后完成替换。原宿主备份 ~/.config/canvas-lab/native/host.mts.pre-base-config-20261206（权限 0600）。只 restart canvas-lab-web.service（含 Director 子进程），SIWC PID 64103 保持；Web PID 64090→69041。Web /health OK，浏览器已自动重连 clients=1/hasCanvas=true，作品 URL HTTP 200；Director 内部 /health 无认证返回 403（不可作为独立授权健康通过），SIWC /health 无认证 401；此前真实桥成功并保持进程。生产 professional 记录文件哈希逐一相同；SQLite 各表计数相同且 quick_check OK。未写入正式聊天/业务，不重启 SIWC/Tela/ComfyUI/Gateway，不新增模型调用。部署后实际新会话留待人工日常使用，不声称正式作品已发新模型轮。

## 4. 证据及后续
evidence/d4-base-config-20261206/：commit.txt、diff-stat.txt、host-version.log、server-regression.log、tsc-initial.log、smoke.mts、smoke.log、results.json、wire.json、progress.json、production-bridge-transport.log、deployment-preflight.json、deployment-postflight.json、deployment-health*.json、deployment-services.txt、SHA256SUMS。证据保留，不包含认证凭据。
下一步：在当前主线继续剧本 Agent 日常体验；WAR-172 可利用同配置分叉亲和机制，但 Edit Message 尚未实施。旧版冻结仓库不阻塞当前实现；后续若确需按历史版本重现再讨论。
