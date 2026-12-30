# WAR-169 · C2c-R4 · 完整回归及增量独审（2026-12-12）
状态：TARGETED-REVISION；R4 检查点完成，禁止合 main 或部署；下一 R4a 定向修复与复审。
## 冻结及回归
候选 edb62a109b1d6c3f14302e2eeeebd85ef72d4380，main 0d7064ab85b449fd67469b034720afe71e950379；两树 clean。R3c 证据 43/43 复核。R2 到 R4 增量 13 文件 481 新增 68 删除，main 到候选 28 文件 3226 新增 64 删除。本轮未改源码、未提交或合并。
原 B4 命令在隔离 HOME/TMPDIR/XDG、env -i、NODE_ENV=test 下复跑。Server 基线52、Director 基线52、Server 资源107、Gateway 资源75、PI 3，全通过，核心289/289。附加35项18通过17原条件跳过（浏览器/媒体），总324项307通过17跳过0失败/取消，全部7套命令 exit0；通过名称与 B4 原基线/附加及 R3c 资源套件逐项多重集合一致。tsc exit2，与 R3c/main 原三诊断逐字节一致。固定完整 SHA 重建候选包与 R3c 逐文件一致，7/7 导出、5/5 hash；未安装。
## Astra 6.3 Medium 增量独审
Codex 0.177.1，gpt-6.3-astra Medium，A/B/C 三独立新会话及 S 综合审阅均只读、ephemeral、无工具调用、真实 exit0 与 turn.completed（33/34/30/29s）。原始输入、报告、events、stderr、usage 全保存。
- A TARGETED-REVISION：原 P1 两项及 P2 中断 journal 修复认可；新增 P2 确定拒绝回滚顺序在恢复旧 proof 失败/中断时可遗留无法对账的 committed acquire intent。
- B TARGETED-REVISION：Tela 归属及 occupancy 修复认可；原 Comfy final verify 修复认可但发现同类相邻 P1 初始 intent persist 在 settlement try 外；另 P2 Tela authenticated health 在读 key 后未最后验证 invocation。
- C UNKNOWN：固定 SHA、PI 字段及迁移顺序认可；自身材料未含 acquire 实现，要求补证；另 PI shutdown fixture 的 optional chaining 断言可能在记录缺失时误过。
- S TARGETED-REVISION：已给出缺失的确切 acquire/recovery 实现，补齐 C 证据缺口；确认去重 1 P1、2 P2、1 覆盖增强，未发现 P0。静态审核不等同生产验收。
## 综合裁定和下一 R4a
1. P1 Comfy submit：初始 attempts.push 后 persist 在 pre-dispatch try 外；写入失败后内存 attempt 留 intent，finish 可在存储恢复后持久化不可能有回执的 unknown，长期续租阻断。将初次 persist 纳入已有确定未发送 handler，只移除当前 attempt 并持久化、保留前序 terminal receipt；settlement 失败仍保守 custody；send 始终在另一 try，绝不清已调用 send 的不确定回执。测试 rename 前/后故障、零 send、前序 receipt 保留、释放/后续准入。
2. P2 Strata definitive rollback：当前先恢复旧 proof 后 clearIntent；恢复写失败或中断时真实确定拒绝也会遗留不可归档的已提交意图。保持共同锁与 durable blocked handoff，可信 definitive nonacceptance 后先 clearIntent+目录 fsync，成功才再核锁恢复旧 proof。clear 失败不恢复；清后中断保持 blocked，可经授权离线封存。清前中断仍保守，绝不把空 occupancy、超时、失 ACK、异常响应当确定拒绝。两个 definitive 分支均测试恢复失败/清后中断、在线拒绝、授权离线恢复；原 unknown 不重发不封存继续保留。
3. P2 Tela ready：health 的 API key 异步读取后未守卫，替换 listener 可收到认证请求。health 可选 beforeRequest 透传 json，ready 供 assertListener，保留 post-response 核验；替换注入验证零 HTTP。
4. 覆盖增强：PI 意外 deactivation 断言必须存在持久记录、明确 unresolved phase；可重新打开 resources 验证，不以不存在 !== released 当作成功。
先故障复现后最小修复；不新增 Controller，不扩大架构范围。随后完整回归、固定 SHA 包与独立增量复审。R3b 固定 unit/HTTP 检查与实际操作非原子边界、未知 launch 保守停靠，仍作为生产部署限制，而非已解决自动恢复。
## 现场及权限边界
Web19456/SIWC427/Strata33427/PI33466 PID/NRestarts 及原 PI/Hook 指纹与 R3c 一致，GPU 仍 strata-caller。没有真实 Hive 写入、GPU 测试、服务停止/重启、激活、部署或修改外部 PI。协调 quiescence、可信激活凭证、初始 handoff、实际 listener/GPU/receipt 验证是部署前提，须独立批准。禁止合 main，直到 R4a 修复和复审完成。
证据 evidence/p6c-2c-r4-20261212-X1CKLG/SHA256SUMS。
