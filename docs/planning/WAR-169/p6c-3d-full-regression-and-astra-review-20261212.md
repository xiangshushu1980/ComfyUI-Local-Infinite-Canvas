# WAR-169 · P6c-C3d · 完整重建回归与 Astra 增量独审（2026-12-12）
状态：TARGETED-REVISION；本检查点完成，禁止合 main/部署。下一 C3d-R1 定向整改、回归及复审。

## 固定版本与构建
输入 C3c a410720c4cc7062f7f8cf0b8dbbf02049bedf230；候选 b387148472e0c2106696bb0ee0a1317367596c97；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5。两树 clean。首次固定SHA构建实际失败 esbuild Could not resolve ./hive-memory-admission.js。原因 build-gate.sh git archive 白名单遗漏新依赖，单行修复提交 b387148（未改变准入/配置）。从完整新SHA双构建、逐文件diff一致、7/7 exports、5/5 package hash、source manifest含新模块；未安装。原失败输出保留。

## 新鲜对照回归
C2 R4a/C2 main 历史原始证据目录在原根、各worktree、治理/发行目录等未找到，不声称与不可用历史测试名称逐项相同。根据已存报告、源码与package标准测试重建同一批受影响测试族，并扩大Director标准套件（142 vs历史52）及Server资源套件（115 vs历史111）。使用固定C2 main与固定C3 candidate，相同测试命令、私有HOME/TMPDIR/XDG、env -i、NODE_ENV=test，concurrency2；没有生产工作区/密钥、真实Hive/GPU。初轮Gateway双方均因缺独立express依赖失败；从既有C2 Gateway node_modules复制到两个独立git archive fixture，核实express/multer解析在各自目录内，不安装、不改变main依赖。双方重跑通过79/79及88/88。Server基线额外补单项H3 CPU contract，两边通过，原失败与补测均保存。
- Server baseline（51+H3 1）：C2 52/52、C3 52/52。
- Director standard：142/142、142/142。
- Server resource：115/115、166/166；Gateway resource：79/79、88/88；PI adapter：3/3、3/3。
- Native extra：16/33、18/35（各17原条件skip）；progress/status：2/2、2/2。
- 总C2 426项=409通过+17跳过；C3 488项=471通过+17跳过；最终0 fail/cancel，名称多重集合逐组对照409/409保留、新增62（C3b27+C3c35），无遗漏于新鲜对照。不能将新鲜对照冒充历史命令或历史297项精确逐名核验。tsc两方exit2，原3诊断逐字节一致。测试未覆盖原条件浏览器/实际Krea/H3媒体夹具。
- 原C2历史证据定位仍未解决；本轮新证据可作为下一次固定SHA回归基线。

## Astra 6.3 Medium 独立审核
Codex 0.177.1、gpt-6.3-astra、medium、ephemeral、read-only、独立新会话；输入冻结C3全diff及关键源，约227324字节。实际exit0、turn.completed，61.45s，79772 input、9472 cached input、1886 output；事件无命令、MCP、文件修改或web search。原文 astra-review.md，输入及events/stderr保存。TARGETED-REVISION：0 P0、2 P1、1 P2。接受基础状态判定、deadline、C2 post-wait检查/settlement、释放恢复独立、双后端冷/热接线及构建修复。审核未独立跑测试，不代表生产验收。

## C3d-R1 定向整改范围
1. P1 内存许可有效期：10s freshness当前仅检查返回时；随后queue、receipt、GPU、lease、实例等异步检查可能消耗全部有效期。返回带有限剩余freshness的授权，在各新dispatch/推理之前同步检查是否仍有效；过期应明确暂停（优先简单 fail-closed，不新增自动循环或Controller），保留既有20s预算与Hive阈值。Comfy若已持久化intent但未dispatch，走原proven-unsent settlement，不能删除未知ACK/前序receipt。检查真实HTTP/系统调用前置异步操作；冷Comfy/Tela、render、Strata cold load与resident run均补测，非原子OS窗口仍明确。
2. P1 原生Comfy用户取消：当前仅shutdown准备signal，cancel先等待opening且local waiting-only，critical等待结束可能在用户取消后继续提交。给task scoped preparation/未提交阶段取消信号，明确未发送→可能已发送边界；未发送取消要阻止启动/新prompt，仍按既有所有权清理，已发送/未知回执仍保持C2 waiting-only，不做强制remote interruption/无条件release。使用真实native取消API对准备和submit两路径故障注入，恢复压力后也不能发送。是否改变已派发任务取消不在范围。
3. P2 原生内存pause原因：内存拒绝+release ACK丢失，finish覆盖原错，成功reconcile后空attempt会退化MODEL_TASK_INTERRUPTED。分离保存原准入原因和cleanup错误，只有确认零提交及释放后恢复暂停信息，未解决custody优先。新增组合测试。
4. 覆盖增强：第二次Tela render和resident Strata等待中实例/租约/GPU变化、许可过期与各关键边界，保留原C2负例。完成前先复现审阅缺陷，再定向修复、固定SHA回归及Astra Medium复审。无新P0/P1/P2后进入C3e用户批准；不自动合main。

## 边界与证据
四正式服务PID/NRestarts、PI server/bundle SHA前后一致。未GPU、真实Hive写入、服务重启、安装/部署、PI迁移、合main或推送。main/候选clean。所有C3新鲜证据在 evidence/p6c-3d-20261212-tHJvnA/SHA256SUMS，包含审阅、输入、构建、回归、命令/原始失败、名称对照和前后现场指纹。历史缺口与17项跳过留明示。C4/C5/C6不提前。
