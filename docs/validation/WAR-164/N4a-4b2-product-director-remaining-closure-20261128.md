# WAR-164 · N4a-4b2 — 专业正式接口剩余限定验收与 N4a-4 收口

2026-11-28 · scoped PASS / Ready for N4a-5。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接实施。未提交、合并、部署、修改生产或重新调用真实 GPU/H3/Codex。N4a-4 按个人本地工具正常路径限定收口，MCP 注册、正式 Agent/应用启动器和上下文精简仍归后续。

## 实验与实际结果
- 复用 N2c-2c2 冻结 compiler-copy，66份源文件逐项验真；复制后只重绑测试副本 root 元数据。首轮历史 Registry v2 被正式服务正确拒绝；r2/r3 仅在新副本中用 N4a-4b1 已冻结真实 Registry v5 schema 重建注册结构，保留原 namespace、ST/C/CMD，canvas graph 为空，保留 v2 原件，不是生产迁移，不修改原领域证据或绕过校验。
- 正式 Chrome 连接、Story C1/ST1 初始化，正式 HTTP 读取 SC1/V4、S5/V2、S9/V5、SEG1/V7、CameraPair A1/A3（44mm）；原始 V1 Blocking 正向通过，改变镜头的 V4 拒绝借用旧几何；A7 compiler SHA 精确匹配。一次实际新 offline compiler 正向执行完成，保持 offlineOnly/executionEnabled=false；Native prepare、workflow/batch、模拟 lease 及命令重放成功，owner不能授予资源，正式外发入口拒绝。没有重复 CPU PAN、Gate 或 SceneMap。
- 同一 r3 独立副本停止正式服务后，用已验收 Runtime 受控 localhost loopback 复用历史视频（SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb），仅一次 POST、3 upload、1 heartbeat、actualGPU=0，形成真实受控 A9；无真实外部生成、无伪造 DB 记录、未改写旧 sidecar 路径。重启正式服务读取同一 A9。技术审片 ffprobe/ffmpeg PASS，正式二进制媒体逐字节 SHA 匹配，错误 SHA 拒绝；reviewer CMD26 审片/replay，owner CMD27 拒绝选择/replay 及历史读回，模拟 Take 不允许选为正式创作结果。审片仅隔离测试，不代表用户正式创作评价。
- 实际 SC1/V4→V10，S5/V2 保留、S9/V5→V11；无待决冲突，修订 CMD28 choice=auto，额外 Hold CMD29 被正确拒绝。已完成 A9 历史 Take 失去适用性但仍可读取同一视频、两审片和唯一 rejected 选择。未制造人工活跃冲突，仅保留原 N2b 的真实 pending/hold/queue/cancel 底层证据；此轮没有正向正式 HTTP 活跃冲突决策，也未进行真实可选择 Take 的正向选择。
- 分段证据：r1 测试脚本语法错误修正后服务启动拒绝（Registry v2）；r2 已通过7项后因 V4 不匹配 Blocking 停止；r3 20/21，二进制 helper 错把 Buffer 当 JSON value，A9 已持久化；同一 A9 续验12/12已执行检查通过，但错误预期 Hold 导致后续中止；最终同一副本13/13 readback PASS（7332ms）。各轮证据有重叠，不能累加宣称完整一次全绿。没有重新编译或重新 loopback。最终脚本修正正常 auto 分支并通过 node --check，未再从头重跑。无 pending marker/page error，三副本 SQLite 12/12 integrity/FK。正式协议78/78及Agent build复用N4a-4b1证据，本轮产品源码零改动，仅新增1测试；4153前序路径全部匹配，增量可重建、反向检查通过。原I4c4045/4045，稳定前序证据4398/4398；已知历史空WAL缺失仍单列，无新增差异。测试凭据已清理。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-4b2/
- N4a-4b2-source.patch SHA256 c9237fab7f3c9b694751d934c788e52a7b170ed78f2b502ea8837285102deff0
- source-manifest.json SHA256 827ff6182b9914e237e5b64ed74c9fbb5c7c146252205f1854899f404bf06a8d
- evidence-manifest.json 51文件 SHA256 1043c7e671ac50effeb214e64050778ce1cc25fc1db19f35bdfd01640986bdcd
- live-r3/evidence.json、resume-A9-evidence.json、final-A9-evidence.json、controlled-loopback.json、实际 A9 sidecar/media、最终 DB，前序失败记录和 fixture registry 重建脚本。

## 接续
N4a-4a/b1/b2 正常路径限定收口。下一步 N4a-5：正式 Agent 集成与 MCP tool registry/统一 HTTP transport、受控会话及技能/附件事件、旧 writer 隔离与启动接线；不重复 N4a-4 已验能力，真实模型调用仍不授权。优先短 ID 与上下文精简，随后 N4b/c、N5/N6；WAR-164 In Progress，WAR-159 暂停。
