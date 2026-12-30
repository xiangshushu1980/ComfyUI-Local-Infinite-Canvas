# WAR-169 · P6a · 仓库普查与成果保护（2026-12-12）
状态：P6a 本地保护检查点完成，尚未整合、迁移、清理或推送。P6b 待用户确认。
## 权威入口
- WAR-169 / WAR-187；旧项目根 `/home/sean/projects/canvas-lab`。
- WAR-187 README、M6b 部署、M6a 验收、M2a 基线、Canvas Agent remote control 为本轮依据。
- 正式版本 `0d7064ab85b449fd67469b034720afe71e950379`，发行 `~/.local/share/canvas-lab/releases/unified-0d7064a-war187`。
- 现场重新核对 1310/1310 tracked blob 内容和可执行位一致，2058/2058 发行 SHA256 manifest 校验通过。Web PID19456、SIWC PID427，NRestarts=0，health protocol12、clients1；没有重新执行功能回归、GPU 或重启。
## 普查
| 仓库 | 登记工作树 | 干净 | 有变更 | 失效登记 | Detached HEAD | tracked changes | untracked |
|---|---:|---:|---:|---:|---:|---:|---:|
| 旧 canvas-lab | 24 | 15 | 8 | 1 | 6 | 223 | 8558 |
| 新 war-169-v1-integration-20261202 | 6 | 2 | 4 | 0 | 1 | 4 | 130 |
Detached 数包含失效登记。另有21个未登记目录，含证据及隔离环境，不能按无价值目录清理。
新版六工作树：WAR-159 17871cf；WAR-172 detached 4179264；WAR-179 b8379da；WAR-187 0d7064a；WAR-169 native-generation 54585ec；WAR-169 integration 8c7e107。WAR-159 与 WAR-187 56/9 独有提交。所有存在的登记工作树 HEAD 经复核未变。
旧 origin 为用户 fork xiangshushu1980/ComfyUI-Local-Infinite-Canvas，另有 fork-source 和 infinite-canvas-upstream。新版仅 upstream basketikun/infinite-canvas，禁止误推。ls-remote 实际 main=63f6c597911a18954ea7ae26aa0b56dea27fbfce，v1.0.0 tag ref=d916904c13664d4492c85a2c28f3b4f137187d16；未 fetch、未核对具体变更收益，P6d 再核查。
## 保护检查点
`~/.local/share/canvas-lab/governance-checkpoints/war169-p6a-20261212-111642/`。
- inventory.json：两仓库 refs、登记工作树、状态及分类；protection.json：副本、SHA256、源路径、跳过原因及本地 refs 记录；research-artifacts.json：WAR-184/186 原址成果指纹；release-manifest-verify.txt：发行校验输出。
- 1402 文件副本、13594959 字节，复核无 hash 错误或源漂移。8 个本地 refs/checkpoints 保护引用；不是新开发分支。WAR-179 的 local-workflows.ts、real-local-workflows.ts、strata-lifecycle.ts、tela-lifecycle.ts、hive-memory-admission.ts 五个未提交源码均保存。
- WAR-184 文档212、原型1010、WAR-186 文档11、实验1084 项（共2317）建立原址指纹；原始素材/私人会话/运行数据/构建缓存未全量复制。其余跳过项、历史证据目录保持原状，不授权删除。历史源码、文档及插件链接目标按白名单保存；文件名及模式过滤不能替代完整凭据审核，禁止直接批量加入 Git。
- 旧仓库历史实验及未跟踪研究文件尚未逐项价值审查；无异机备份、不宣称灾备完成。正式版本由现存 commit、保护引用、发行及既有 M6b 回滚资料共同保留。所有后续删除必须验证唯一成果、引用、运行依赖及可恢复性。
## 实际运行依赖（P6c/P6e 门槛）
1. SIWC WorkingDirectory 仍为 `/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/scripts/canvas-siwc`。
2. 正式 release 的 native/launch.sh 引用 `war-169-v1-isolation-20261202/human-acceptance-20261202`，native/host.mts 引用 `war-169-v1-isolation-20261202`。必须保留，待 P6c 核实引用内容、迁移方案与运行回归；实际迁移及部署须独立授权。
3. 旧 Agent/Gateway 当前 inactive；不等于可以删除仍被原生运行时引用的代码。旧项目根仍为权威研究文档入口。
## P6b 具体计划（只读价值核查）
- B1：以 0d7064a 为准，建立 WAR-159 56 个独有提交的模块/行为差异，优先已被 cherry-pick 或等价实现覆盖的内容；不将 WAR-174 未验收实验直接纳入。
- B2：WAR-172 检查历史消息分叉、编辑、Side Talk、会话身份及缓存行为；核对 detached HEAD、命名分支与正式实现覆盖。
- B3：WAR-179 检查已提交路由、资源互斥、模型生命周期、内存压力保护与五个保护副本；与正式 Tela/本地工作流现行行为比对。区分已吸收、应吸收、研究保留、退役、待核。尤其检查生产路径与失败保护，不能因旧代码存在即认定功能未合入。
- B4：SIWC、CLI/MCP/Skill、native launcher、Gateway 原生 runtime、旧根文档依赖，形成迁移前置清单、模块级吸收顺序、测试与回滚门；对重要冲突或退役决定安排 Astra High 定向独审（如必要）。只读核查、不得修改代码/模型或服务，不执行真实 GPU。
- P6b 收口提交候选价值表和 P6c 分批整合方案，由用户确认后实施。P6d 才处理上游合并价值、私有远端、推送；P6e 才按保护门清理。
