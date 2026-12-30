# WAR-164 · N2c-3a — Director Runtime 联合证据、审片与单镜修订

2026-11-28；联合创作链限定验收（分段证据通过，整段脚本一次 clean PASS 尚未完成）；N2c-3 不收口。Eric / DCR kshell，隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067，累计未提交。d4 4/4 source SHA/bytes 及 reverse-check PASS。

## 实施
- 在 RegisteredDirectorSession / IntegerDirectorRuntime 增加 typed Take view、技术评价、独立 reviewer 导演评价、媒体读取、选择 reserve/commit/history、artifact observation、revision/choice/state。复用既有 IntegerEvidenceStore / IntegerRevisionStore 授权与 CAS，不暴露裸 receipt、resource、store，不更改 schema 或正式 HTTP/MCP 路由。
- 生产 Runtime 保持模拟 Take 不可正式 selected；拒选仍可记录与重放。此前专用 fixture 正向 choice CAS 回归保留，不添加正常 Runtime 模拟选用开关。
- 发现实际 external conflict 回执曾被 facade 返回 completed + receipt=conflict，收窄为显式 status=conflict；tickLocal 遇非 blocked 立即返回，不吞争议。原冲突反例及后续正常路径已实测；新 conflict 返回值本身的独立定向复测留 N2c-3b。
- 两个 Python 测试后端增加可选 prompt_id 参数，旧默认保持 controlled-prompt；不改生产 worker 及 pins。

## 联合证据与迭代
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-3a/。四个副本 joint-copy、joint-copy-r2/r3/r4 各核对 d2 99 冻结文件，复制后仅重绑 registry/allocator/story/backend 根（2 stories），复用同 namespace、独立 backend；历史 Codex cwd pin 保留且 callback 硬拒绝。非正式迁移，保留源 Native sidecar 原始绝对路径。不触碰生产数据。独立 HOME/XDG/TMP；CUDA_VISIBLE_DEVICES 为空、PYTHONDONTWRITEBYTECODE=1。
- joint-first.log（13.721s）：复制的 A8 native terminal 输出绝对路径不匹配，Take applicable/available=false，证明不能仅移动目录就信任真实外部证据。未改写任何原始回执。
- joint-r2.log（40.977s）：为副本新 T13/A12 执行受控 lost-ACK HTTP loopback，一次 POST、3 uploads、1 heartbeat、复用历史 MP4；测试桩固定 controlled-prompt 与原 A8 冲突，真实 Backend 双向标记 external dispute，A12 无产物/intent、A8 历史保持。该反例保留，不消除资源占用。
- joint-r3.log（74.054s）：唯一测试 prompt ID，T13/A12 terminal success，技术/导演 fixture 双评价、拒选 CAS、S9 修订及 Runtime 重开断言通过；最后直接调用 ledger.externalConflict 因未取得正式协调锁而拒绝，属测试探针错误。
- joint-r4.log（68.191s）：独立副本重做受控链，所有此前审片、CAS、修订、重启断言通过；采用 ledger.locked 正式 API 成功写入 A12 外部矛盾，随后断言数值 backendDisputed=1 与 boolean true 严格比较失败（非业务失败）。
- joint-final-readback.log：纠正探针读取布尔表达式，仅以 WAR164_JOINT_FINAL_READBACK=1 重新打开 r4，1/1 PASS，9.076s。验证 V15、S5/V2、S9/V16、A1 retained、A3/A7/A12 invalidated、双评价及拒选历史 CMD35、Backend dispute 真、媒体完整 SHA、ST2 A11 97帧，externalCalls=0。未再次生成、修改、重评或清理争议。不把 r4 脚本的退出1报为整段 clean PASS；分段证据及最终只读验收支持限定结论。
- r4 冻结 Plan SC1/V4、S5/A1 与 S9/A3（44mm local lens）、SEG1/V7（sha 4e6f59725bf905ae7f2bdcbb4ee639427e7192aafa1d240bda1e59b571e7749a）、Codex A9 text probe、A10 real offline compiler、ST2 A11 CPU PAN 来源复核。新 T13/A12 单受控 POST 复用 MP4 SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb。ffprobe/ffmpeg 实际 technical PASS，director PASS 是明确标记的受控评价 fixture，不是用户审片或新质量结论。选择 selected 拒绝、rejected exact replay 及 stale CAS 拒绝；CMD37 revision Scene V15 / S9 V16、S5 V2 不变；A1 保持 applicable，A3/A7/A12 失效，依赖未知任务不自动重算，历史媒体保留。ST2 状态/bytes 不变。r4 A12 terminal success + backend dispute external（非干净 checkpoint），r2 A12 intent+dispute（保留故障证据）。
- npm test 372 tests / 370 pass / 2 gated skip / 0 fail，69.390s；d3 两 gated 专项已另行运行，本轮未重复。TypeScript、build PASS；最终新增测试文件 strict TS PASS。生产源码改动后全量已跑；后续仅纠正测试断言/加入只读复核分支。所有四副本 SQLite quick_check 和 foreign_key_check PASS。
- 原 I4c 源码4045/4045；前阶段稳定保护1123/1123（含 d4 成功及失败证据），原 I4c 零字节 WAL 既有 absent；生产 3000/17373/8190 仍监听，隔离 3324/17474 无监听。真实 GPU/H3/Codex 推理均0，未部署、提交、合并。受控 loopback 实际执行3轮，各1 POST；不重复真正昂贵生成。

复现：新 clone 从 d2 99 文件基线，按 clone-r4.py 重绑新独立根，WAR164_JOINT_COPY=<新副本> WAR164_COMPILER_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1 WAR164_BLOCKING_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story WAR164_MEDIA_FIXTURE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4 npm run test:integer-runtime-joint；只读终态复核可针对 r4 加 WAR164_JOINT_FINAL_READBACK=1，不重跑变更。原失败日志保留。

## 冻结
- N2c-3a-final-source.patch SHA256 69a88ae1badd251de021c2badbc60190c727340009c89e2049211c495280331e，reverse-check PASS。
- source-manifest-final.json（6 文件）SHA256 b75c2e5cebd701e9802c023e5b8c6522df5c7f36c5fd7317f1566a7fda7a29eb。
- joint-evidence-manifest.json（424 文件、1155733263 bytes）SHA256 4e74465eb248a06ebae5283c7c89168e1e158fac5fd54f9356df1cba04801f4f。
- final-attempt-states.json SHA256 8468ad512732d694b34306e83f1b0b63f5afd749ae2f0a9235c1d3c19a7eeac2。
- protection-recheck.json SHA256 421b97e3c9804940a1214e32f3f3e770db16764668a34e6f63385eecd95a156c。
保留首次冻结源码和后续 final patch，final 为接续基线。

## 下一步
N2c-3b：集中 actual SIGKILL artifact/BL/version/choice COMMIT 前后与 Runtime 重开、共享 Backend unknown/动态争议门禁及显式 conflict status 定向回归；不重跑已完成创作链的昂贵步骤，需干净专项基线时使用新副本。N2c-3c：最终结构/协议/权限审计、联合回归和冻结（明确本轮未单次 clean PASS 的范围、真实外部能力未证）。N2c 通过才进入 N3。WAR-159 仍阻塞，正式切换 N6。保持模拟 Take 不可正式选择；正向正式选用待真正授权真实 Take，专用 fixture CAS 已有回归。
