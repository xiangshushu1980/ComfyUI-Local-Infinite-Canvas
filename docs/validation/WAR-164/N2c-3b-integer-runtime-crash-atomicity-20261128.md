# WAR-164 · N2c-3b — Runtime 专业事务 SIGKILL、共享资源和冲突专项

2026-11-28；限定 PASS（实际专项单次 clean 1/1），N2c-3 尚未收口。Eric / DCR kshell，隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交补丁。3a final source 6/6 SHA/bytes、patch reverse-check PASS。仅新增测试文件 integer-runtime-crash.test.ts 与 package.json 专项入口，未改生产实现、schema、HTTP/MCP 或服务配置。

## 实验与切点
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-3b/。clone.py 从 N2c-2c2/compiler-copy 66 文件逐一验证后复制独立 crash-copy，重绑 fixture 根、保留 namespace 与独立 backend，增加 runtime.lock。新 ST2，非连续 shot 身份，真实 BLOCKING_REVIEW CPU。冻结原资产与 SEG1/V7，复用原 MP4。隔离 HOME/XDG/TMP、CUDA_VISIBLE_DEVICES 为空、PYTHONDONTWRITEBYTECODE=1。测试在真实子进程内仅拦截目标 Story SQLite exec(COMMIT)，以本次 task_artifacts / blocking_bundles / take_choices 行为条件，写入 fsync 标记后实际 SIGKILL；post cut 先执行真正 COMMIT，再 SIGKILL，before/after 均由 parent 校验 signal=SIGKILL。未在生产源码引入故障开关。重开 Runtime，先验回滚后无半发布，再本地 reconciliation 从原 sidecar 恢复，post cut 后重开核对一次发布、Backend terminal、重复 reconcile 空结果、原 Attempt 唯一。

- ST2 T9/A8 Camera/BL：camera-pre/post 两切点；第一次 CPU worker 完成但提交前被杀，artifact/BL 均0；恢复同 A8，提交后被杀，最终 artifact 1、BL4 1，Backend terminal success；不重新启动 worker。
- ST1 T10/A9 实际 offline compiler：offline-pre V11 事务回滚，无 artifact/current；post 由 sidecar 恢复 V12，仅1 artifact/Attempt，Backend terminal success。V11 不重用。
- ST1 T11/A10 受控 Native lost-ACK：native-pre V13 回滚，未发布 Take；一次 HTTP POST、历史 MP4、受控外部 prompt controlled-crash-shared-prompt；native-post V14 成功，恢复子进程 POST=0，原 A10 唯一，读回媒体 SHA=36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb。技术评审实际 PASS，导演评价明确为受控 fixture（非用户新审片）。
- CMD30 拒选：choice-pre 无 choice row/pointer；choice-post 原 CMD30 成功写入，重开精确重放历史仍1条；未让模拟 Take 正式 selected。
- ST1 T12/A11：第二次受控 Native loopback 故意返回同外部 prompt identity，实际 facade status=conflict/receipt=conflict；原 A10 terminal success 但 backend/local dispute，当前 applicability false；A11 unknown + intent/external dispute，无新 Take/version；T13 后续 GPU 模拟派发被阻止，parent POST 仅1。A10 的旧媒体可读，历史未被覆写。两次 loopback 合计2 POST，均无真实生成。
- ST1 T14/A12 受控 Codex callback 在已发送 turn identity 后抛出，不调用真实模型；关闭重开后 unknown、Backend intent 持续；ST2 T15 同 codex-slot dispatch blocked、零 Attempt，parent callback 仅1次。保留未知/争议以证明门禁，不清理资源或伪造终态。
- 首轮 strict TS 检出测试 ObjectRef 泛型过宽，修正后 strict TS PASS（typecheck-r2.log）；随后唯一正式执行 crash-first.log 1/1 PASS，136789.240366ms（测试136259.799148ms），8个真实 SIGKILL marker。原日志与全部证据留存。无生产源码变更，未重复上一阶段全量370 pass/2 gated skip/0 fail，N2c-3c集中跑最终回归和build。3a 联合脚本仍仅分段通过，3b 单次 clean PASS 不替代3a全链单次 clean验证。
- 所有副本 SQLite quick_check / foreign_key_check PASS；原 I4c 源码4045/4045，前序稳定保护1547/1547（含3a 424）。唯一既有差异 I4c零字节 WAL absent，主库不变。3000/17373/8190监听，3324/17474未监听，未启动/重启生产。真实 GPU/H3/Codex推理=0；未提交/合并/部署。

复现：新独立 c2 clone（不能直接重跑已故意留 unknown/dispute 的 crash-copy），WAR164_CRASH_COPY=<new-copy> WAR164_COMPILER_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1 WAR164_BLOCKING_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story WAR164_MEDIA_FIXTURE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4 npm run test:integer-runtime-crash。

## 冻结
- N2c-3b-source.patch SHA256 87c36824b121b9c42635adb595025ae389555f3745056b4c4021d5cc7499e1dd；reverse-check PASS。
- source-manifest.json（2文件）SHA256 8d99b4763fd3d03bb24e11394e18c1703dc9be2343747f168f1ff0e08af202bc。
- crash-evidence-manifest.json（120文件、290841588 bytes）SHA256 40f4f64702f43f050ad0927ebae0538b1895fd131ca88aacfa2b025603cf3045。
- final-attempt-states.json SHA256 a0a877ad5ad5e61f2ad0204cf520d0c9523cdbdbccc6cdd06d0966c4bbbc63dc。
- protection-recheck.json SHA256 0607cce160010e4e81cae00e9f5c5a05b5c8cc82a66bbe21a9d5904ccdbdba10。

## 下一步
N2c-3c：最终结构/协议/权限审计、完整联合 clean 回归（3a 修正脚本使用新 fixture；已冻结昂贵 CPU/编译证据可复用）、关键负例与全量整数回归、build、累计源码与证据冻结。明确历史 asset key 固定 S01 等例外，检查生产 import graph/legacy fallback/ordinal ID/内部 requestId；核实隔离服务协议/鉴权与旧路径拒绝。真实 Hive 查询、实际 app-server、真实 H3/模型推理、正式选择真实 Take 未验；不越权执行。N2c 通过才进 N3，WAR-159 阻塞保持至 N6 用户确认。
