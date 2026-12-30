# WAR-169 · C2c-R2 · 分主题独审及综合裁定（2026-12-12）
状态：TARGETED-REVISION，R2独审检查点完成，禁止合main/部署；下一R3定向修复。恢复本对话时B4已由另一对话完成，C2c-R1亦已完成；以Linear最新状态及真实Git为权威，不重复B4计数、不覆盖历史证据。
## 冻结及独立审阅
候选39308f7e1f8a23e528d12e38085be30f838562d4，main0d7064ab85b449fd67469b034720afe71e950379，双方clean，无代码更改。R1证据manifest复核44/44。Codex 0.177.1，gpt-6.3-astra Medium，三份彼此隔离的静态专项输入及第四个独立综合审阅（供原始A/B/C结论及相关代码和实际systemd观察）；每次新ephemeral会话、read-only、无工具调用、125s限时，全部exit0/turn.completed，实际34/36/35/38秒。完整input/report/events/stderr/exit及usage见证据目录。B4历史278通过17条件跳过；R1最新资源164/164，本次仅静态审阅和只读核实，未重复跑测试。A认可上一轮expiry/late renew及absent release-intent修复，无新增已证安全缺陷于该修复范围。
## 综合裁定：4 P1（去重后）、3 P2、1部署前提、1驳回P1分类
### P1 必须修复
1. Tela服务归属（B）：tela-lifecycle.ts createTelaDriver/start/render/stop，started=true在独占日志创建和systemd-run前，失败清理可能停止非本任务启动实例；现有Hive独占权不等于服务实例所有权。最小修复：每次launch绑定可观测唯一run identity及invocation；render/stop紧邻副作用重新核验；确知未dispatch不清理他人实例，丢成功ACK仅对账自身；用外部unit、启动前失败、替换实例、丢ACK四类测试。基线0d7064a已含started提前设置，属于既有缺陷但直接影响C2。
2. Strata确知未发POST（A/C同一问题）：strata-lease-protocol acquire写持久意图后，real-io acquire第二次contract.identity失败，无实际POST却保留未知记录永久阻塞双方。保留最终核验，将仅该pre-dispatch失败分类为确定未发送，锁内恢复此前handoff/清理意图。故障注入第二次核验失败、零POST、另一caller随后成功。
3. Hive明确拒绝后的占用查询失败（A）：已识别精确409 RESOURCE_BUSY，但findAcquired先运行，查询故障跳过确定拒绝分支。先处理可信非接受证据，共享上述锁内回滚路径；真实未知请求仍不得重发、自动清除或用空occupancy猜测。注入409后占用查询失败，验证恢复与后续准入，保留原丢ACK测试。
4. Comfy已持久化intent但确定未发送（B）：hive-execution-gate submit最终verify在send之前失败，却记录unknown；恢复要求不可能存在的精确历史回执，永久阻塞。明确pre-dispatch与不确定send的界限，持久化处理确定未发送attempt，进入普通受保护cleanup；保留已发送/崩溃未知回执。注入最终verify失败、零send、恢复释放与后续准入。基线0d7064a已含该路径，属于既有缺陷但直接影响C2。
### P2 可靠性与构建硬化
5. 私有原子临时文件遗留：仅离线受批准封存中识别严格匹配的私有regular临时文件并原样保留，不作为已提交证据；在线仍fail closed、真实acquire意图仍不可清除。测试中断写入、恶意文件及已提交意图。
6. Tela占用严格验证：核实map key与lease ID、resources字符串数组（含[null]/缺失/不匹配），与Comfy一致，非法时拒绝或不可用。
7. build-gate.sh 的[[ regex ]] && test受errexit例外，符号revision可绕过首检查。拆分强制校验，在创建输出前拒绝HEAD/短SHA/branch/不存在commit，接受完整审阅SHA。重建两次比较。
### 部署约束及不确定性
PI shutdown需要在service和socket仍活跃时先停止接受新任务、成功卸载自有资源并权威核实释放，再停socket/服务；修订cutover/rollback文档，测试预停释放与意外SIGTERM保守失败，不能宣称自动恢复。意外deactivating时contract拒绝导致保留记录并不等于安全自动恢复。R3明确该边界。
C的inactive PI空字段遗漏P1未证实：现场systemd255用显式-p查询inactive/not-found Tela服务，默认和--all均返回空ControlGroup/InvocationID，不能等同已加载的idle PI。接受低成本--all防御性兼容、真实形状idle→running→idle fixture测试，不将其描述为现场故障；不为测试停止生产PI。
## 下一R3
先故障复现及最小修复4 P1，随后3 P2及部署顺序/兼容测试，保持原架构，不新增Controller或改变PI按需行为。可分R3a acquisition+Comfy intent、R3b Tela ownership+occupancy、R3c offline/temp/build/迁移边界，最终重跑最新164资源套件、原104基线及相关附加回归、tsc和固定候选包；针对新delta独审后再综合裁定。真实native/PI切换、真实GPU联合测试、激活及服务重启须另行批准。无P0发现不等于已生产验收。
## 现场及证据
仅读取实际systemd/health/Hive占用；未运行真实POST、未改变资源或服务、未发激活凭证。实际运行身份见services-after/runtime-after/occupancy-after。原始审阅及综合裁定完整保存在evidence/p6c-2c-r2-20261212-HD82EQ/。
