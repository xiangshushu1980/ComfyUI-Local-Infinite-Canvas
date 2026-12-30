# WAR-169 · C2c-R3b · Tela 实例归属及占用验证（2026-12-12）
状态：R3b 限定 PASS；C2c 仍 TARGETED-REVISION，禁止合 main/部署。下一 R3c。
## 冻结及复现
输入 370f2b1615bb134bf7d5f86db4a2073adac4756d；main 0d7064ab85b449fd67469b034720afe71e950379。依据 R2 B/S 原始报告与 R3a 交接。只添加局部可注入 IO 测试缝及测试后在旧实现复现 4 项失败：日志独占创建失败误调用 stop；同名外部实例被停止；替换 InvocationID 后仍可走渲染；非法 occupancy 被视为空闲。lost successful launch ACK 原清理场景作为正向回归。reproduction-v2.log 9 pass/4 fail，exit 1；首次日志保留但其 Comfy fixture 尚未独立，v2 更正。
## 最小修复
- Driver 仅在进入 systemd-run 派发边界时设置 started；日志、前置 lease、停止态核验失败不调用 Tela stop；已派发的未知 ACK 必须归属对账。
- 固定 canvas-lab-tela.service / 18765，systemd-run Description 携带每 run 随机 UUID；成功启动立即绑定实际非零 InvocationID；失去成功 ACK 仅匹配 run marker 时认领当次 InvocationID；名称或 GPU lease 不是服务实例所有权。未见匹配实例的未知启动保留租约/未决 marker，不重发、不停止外部；已绑定终态且无监听才允许后续 GPU idle/lease 验证释放。
- ready、render 与 stop 核验 marker/InvocationID；最终 lease callback 后再次核验，render 检查监听归属及稳定身份；协议在实际 POST/GET/content/DELETE 请求前（读取 API key 后）执行可选 guard，取消清理仍可执行且仅限自有实例。原端口、认证、payload、progress、窗口判断、取消、清理协议和 timeout 不改。
- occupancy 共用严格校验：map key 与记录 id 相同、resources 必须为 string[]；非法返回 unavailable/拒绝准入，release 确认同样不能把缺失或非法 map 当成功。独占 lease 仍检查 owner/expiry/sole gpu。
- 注入 command/state/socket/listener/log/protocol 仅为局部模拟测试，不引入 Controller。
## 验收及边界
候选 7adab9eccd0488283538a513a08bb5be8e67a0ea，4 文件；main 不变、两树 clean。定向 21/21；完整受控资源 Server 101/101 + Gateway 75/75 + PI 3/3 = 179/179，0 fail/skip/cancel；原 169 个测试名称全部保留，10 新增。tsc exit2，和 R3a/main 原诊断逐字节一致。独立 HOME/TMPDIR，mock IO/fetch/loopback、CPU media fixture；无真实 GPU 测试、真实 Hive 写入、生产停止/重启/部署。Web/SIWC/Strata/PI PID 与 NRestarts 及原 PI/Hook 文件 SHA 与 R3a 一致；Tela inactive。只读 occupancy 见证据。
限制：固定 unit/HTTP 端口的最终检查与 systemctl/HTTP 发出之间不是原子 compare-and-stop/dispatch；此轮验证可观测替换及紧邻副作用核验，不宣称可防外部绕过 Hive 在最后微小竞态窗口强制替换。未知启动无匹配实例时保守停靠，未新增持久化或自动清理机制。实际 systemd launch/真实模型仍待另行授权，R4 须对 delta 独立审核，尤其审查该并发边界、未知启动恢复与协议守卫开销。
## 后续
R3c 离线临时文件、固定 SHA 构建、PI 停机迁移顺序及兼容性；R4 原104基线、资源全量及附加回归、固定 SHA 候选包和 Astra 6.3 Medium 增量独审；审核通过才讨论 main 整合。证据 evidence/p6c-2c-r3b-20261212-sPqDjg/SHA256SUMS。
