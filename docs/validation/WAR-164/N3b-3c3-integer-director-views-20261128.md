# WAR-164 · N3b-3c3 — 整数 Director 专业视图验收与收口

2026-11-28；**scoped PASS，N3b-3 限定收口，Ready for N3c-1**。Eric / DCR kshell，由 ChatGPT 直接实施；隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计未提交补丁。原 WIP 接续报告保留历史。未提交、合并、部署，未调用真实 GPU/H3/Codex 推理。

## 1. 接续与整改

WIP 13/13 路径 hash 一致，原 patch reverse-check PASS，N3b-3c2 11/11 源文件以本阶段 before/及未修改文件重核一致。两轮失败 evidence.json SHA 与接续报告一致。Graph/IDB schema4 fresh-only，Registry5 不变。专业 VW typed target（ST/对象 kind/id/projection）无普通 N link，独立 VW 及不可变创建身份；主视图每 C/target 唯一，副本要求同目标既有主视图。Host 在 reserve、prepare、confirm 和读回检查实际 Story/Canvas/对象归属；布局 edit CAS 不改目标和创建回执。列表及版本内容读取实际整数 Runtime，复用 CanvasNode 与 DirectorBlocks，只读有界文本投影。

views-first：1 项通过后 option 等待 visible 错误，整轮失败；views-r2：6/7，拖动断言失败。views-r3-diagnostic：6/7，原坐标复现实际 hit VW1；VW1 z=50、VW2 z=10，鼠标落点重叠；VW1 (70,100) 移至 (210,150)，VW2 (105,135) 不变。CAS 正确提交实际命中对象，问题是复制后原卡仍选中。最小整改仅 UI 复制成功后从已确认 reservation.commandId 对应本 C 持久化 VW 选中新副本；不改 allocator、CAS、层级公共组件、布局偏移或创建契约。新增实际 elementFromPoint 与 z-index 断言，不放宽原坐标断言。最终 fresh views-r4：hit VW2、z=50，VW2 (105,135)→(245,185)，VW1 不变；32/32，50.588s。四轮日志、失败 profile、证据均保留。

## 2. 真实专项与回归

| 实际测试 | 结果 | 耗时 |
| --- | --- | --- |
| Director views-r4 | 32/32 | 50.588s |
| generation-regression | 47/47 | 37.539s |
| media-regression | 31/31 | 30.717s |
| page-regression | 24/24 | 24.781s |
| store-regression | 32/32 | 13.621s |
| idb-regression | 41/41 | 14.912s |
| Agent npm test | 375 pass / 2 gated skip / 0 fail | 78.784s |

六项 Chrome 使用 fresh 独立 profile、受信 host、实际 SQLite Runtime/IDB，合计207/207；浏览器禁 GPU。实际专业主视图幂等、VW2 独立身份不分配 N、拖动 resize 每次一次 CAS、隐藏恢复、同对象版本更新后两个视图读取、跨 Story/错误对象/字符串 ID/重复主视图/无主副本拒绝、双窗口同主竞争单次发布、typed SC/S 相同数字不混淆、shot keyframe 单独投影、普通 C 拒绝 Story target、实际 profile/Runtime reopen 及原创建回执检查全部通过。最终 views-r4 5 个 SQLite DB 只读 immutable integrity_check 均 ok，gpu=0/external=0。Agent build、Web typecheck、Web build 均 exit 0；Web build 写隔离输出目录，存在既有 dynamic import 警告。完整旧 Web bun test 未运行（bun 不在 PATH），Agent 两个 gated skip 未计入通过数。受控 generation fixture 非真实 provider。

## 3. N3a 创建点分类与接续范围

原随机清单 SHA ff4d5e7a9db196ae7ce01504196f965ef8522bbb53d9a14c1552822b6aa66870；105/105 每条保留 path/line/source、kind、处置、依据，原行仍在旧入口。15 整数核心等价，3 整数等价但正式 N4 transport 待接，6 N3c-1 复制/导入，64 N4 专项调用方及其他持久身份，10 非业务身份例外，6 外部/临时结果边界例外，1 通用 helper 需按消费者审计；另附 randomId/createId 间接调用者（Agent MSG/N/附件/事件、clientId、Moss layout region）。不是全产品迁移。新整数入口及现有 trusted port 尚不是正式 transport；媒体仅 PNG 实际解码验收，真实专业媒体、SEG/TAKE 实际 DOM 内容与完整专业动作、动态同步、旧 Agent/UI 专项调用方、真实外部执行未在本阶段验收。N3b-3 收口限于当前独立整数入口的核心身份与 UI/Agent 共同 action。

## 4. 冻结与保护

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3b-3c3/。
- N3b-3c3-source.patch SHA256 581c03824a48f8d79ac43a6add2b14915f686a604f3676c8133055be81487a09；13 路径 reverse-check 通过，从 before/ 在独立 scratch 实际应用 patch、13/13 hash 重建一致。
- source-manifest.json SHA256 71377907d6a4d1633c2137d84b0681f534be619d3d2b88ae57aeb293e000ef81。
- random-creation-classification.json SHA256 588176113a120b966b4ac6b286482d5e3d8700b7e51177274113edd85a21ca34。
- evidence-manifest.json 180 文件 SHA256 c9d17015346f28f0dc4c670f77b3612d91bf6b867f6227332ce60bf6504b221d；全部回读一致。覆盖关键源码、日志、失败与成功证据、主要 SQLite/IDB；不声称冻结整个浏览器 cache、临时运行文件或构建目录。
- views-r4/evidence.json SHA256 e4a3492594ff0bc06c470399db6e171fb11922a09eb46e625ecf4a73aff1c411。
- 原 I4c 源 4045/4045，稳定受保护文件 2281/2281，无新增差异；已知历史零字节 WAR-159/I4c/story/domain.sqlite-wal 缺失沿用限定，未恢复或触碰。首次检查脚本误将已记录缺失文件/符号链接判为差异且 N2c-2c2 相对根错误，原始首次结果保留，按 N0 freeze.py 语义及真实 compiler-copy 根整改复验通过。
- 原 3000/8190/17373 监听，候选 3324/17474 未监听，正式新 environment 文件0；无正式部署或外部调用。

## 5. 下一步

N3c-1：独立副本内显式复制/导入 typed remap、共享 M/F、删除/Undo、WebDAV 旧写拒绝、断线与延迟实际测量。使用 schema4/Registry5 及本报告冻结源码，不对原故事或旧证据执行迁移/写入，不回退随机 ID，不复制旧授权/执行/选择事实。仍不调用真实 GPU/H3/Codex、不部署生产。N3c-2 完整恢复停写，N3c-3 回归冻结，N4 正式接线。WAR-159 阻塞保持；WAR-164 整体 In Progress。
