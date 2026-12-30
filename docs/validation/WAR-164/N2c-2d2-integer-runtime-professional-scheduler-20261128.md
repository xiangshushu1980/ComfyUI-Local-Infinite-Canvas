# WAR-164 · N2c-2d2 — Integer Runtime 专业调度接线验收

日期：2026-11-28。结论：scoped PASS；不代表生产启动或真实外部执行验收。

## 实施范围
在隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128（HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交变更）继承 d1 IntegerDirectorRuntime。经注册 Workspace / Story 绑定专业配置和既有专业 store；单执行占用，tickLocal 仅选择 ready/waiting Camera 与 offline Compiler，每轮最多一次完成；Native/Codex 仅通过显式 operator dispatch，沿用授权、Gate、lease、permit、冻结输入与 sidecar。owner 审批、operator 发放执行权限、独立 reviewer；不向外暴露底层 store/claim/receipt。Codex 注入 slot 并 finally 释放。执行期间拒绝重复 tick、dispatch、close/closeStory；已有专业历史但未配置专业能力时拒绝降级。启用既有 PAN worker。

## 证据与结果
- 独立 runtime fixture 复用 c2 冻结 66 文件，源哈希逐项核对。仅副本重绑本地 root、保持 namespace、独立 backend 并建立 runtime.lock，非生产迁移。官方新 environment 仍为 0 文件。
- ST1 T9/A8 Native：受控 HTTP loopback 丢 ACK 后恢复，POST=1、upload=3、heartbeat=1，复用历史 MP4，SHA256 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb；未调用真实 H3。
- ST1 T10/A9 Codex：受控 turn=1，文本探针，executionEnabled=false、非专业结果；未启动真实 app-server 或模型推理。验证 slot 拒绝与释放。
- ST1 T11/A10 offline Compiler：实际 CPU 离线编译，消费 S5/S9 A1/A3、SC1/V4、冻结 A7/SEG1/V7（SHA256 4e6f59725bf905ae7f2bdcbb4ee639427e7192aafa1d240bda1e59b571e7749a），既有双 Gate 及 44mm local lens 来源证据。
- ST2 T12/A11 Camera：真实 Blender CPU PAN，S14，97 帧，rendered=false；验证第二 Story。
- 无审批、无 permit、错误 owner lease、local 调度外部、重复派发、占用中再次 tick/dispatch/close、缺失专业配置均受控拒绝。
- npm run test:integer-runtime-professional：1/1，97.543s（runner 98.069s）；使用 WAR164_RUNTIME_COPY、WAR164_BLOCKING_SOURCE、WAR164_COMPILER_SOURCE、WAR164_MEDIA_FIXTURE，具体副本路径及日志见证据目录。Node v24.18.0。
- 首轮全量 366/368：两项历史测试仍要求 approveBatch 方法不存在；改为断言缺少专业配置时拒绝，保留不暴露 claim/receipt 等断言。初次 TS 测试错误亦已纠正，原日志保留。最终定向 17/17（4.38s），npm test 368/368（68.193s），build exit 0；定向+全量+build shell 77.54s。专业专项完成后仅改两份历史测试，无业务代码变化。
- 原树源码 4045/4045 不变；稳定保护文件 511/511 不变，另外原 I4c 空 WAL（基线 0 bytes）仍缺失，主库不变，非本次数据修改。未提交、合并、部署、启动/重启生产服务；未调用真实 GPU/H3/Codex，未申请真实 Hive lease。

## 冻结
证据根：/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2d2/
- N2c-2d2-final-source.patch SHA256 1d2f88b69c033c0678829039981590c8f9212ce06ae1461dec9e3828f0465b0e；reverse-check PASS。
- source-manifest-final.json（7 文件）SHA256 dc42e13d4951dce83f13ab2fe8c02e93f18d706fb5881d99aab4d85fd09741f2。
- runtime-evidence-manifest.json SHA256 8e0d48f25045541eb794ce98250a82ae755c4772baa4934a6ed52d6351e06ae4。
- protection-recheck.json SHA256 d78167400fce8744b39402fd8fda697177005ec5f3379dc15b6aaade0702084b。
保留初版 patch、原失败日志、最终回归日志及副本；以上 final 为接续基线。

## 下一步
N2c-2d3：启动 reconciliation、持久 attempt/sidecar 恢复、未知外部执行禁止重发、异常关闭及 worker 生命周期、活动 legacy import graph 退役。此阶段尚未验证上述完整启动恢复及正式运行入口；d4 再做隔离最小启动，N2c-3 联合故障回归与冻结。生产切换仍留 N6。
