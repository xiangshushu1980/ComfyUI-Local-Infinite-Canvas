# WAR-164 · N3c-2b1 — 恢复准入、历史回执与分配器保护

## 结论

Scoped PASS；N3c-2b 尚未收口，未解除任何维护围栏。Eric 隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，N3c-2a 冻结源码5/5及初始reverse-check通过。未合并、部署、修改生产或旧冻结实验。未调用真实GPU/H3/Codex推理。Graph/IDB4、Registry5不变。

## 实施边界

- Graph历史回执按原始intent epoch重构验证；原namespace/revision/receipt/registry publication SHA保持不变。新写入仍须当前epoch、CAS与现行预约。旧epoch编辑/准备发布拒绝，未来epoch回执拒绝，未赋予旧回执重新发布权限。
- allocator新增恢复独占lease下只读准入核查：marker存在、完整独立floor、实际SQLite quick_check、实际序列不低于floor；核查不清除marker。旧finishRecovery在带摘要的browser checkpoint marker上明确拒绝。
- WorkspaceAuthority新增browser-recovery-checkpoint/1与browser-recovery-admission/1。受信operator先在独占workspace lease下采集exact browser fenced inventory、独立高水位、registry/story/backend摘要与claims，再写入持久marker，调用独立保存回调，最后将canonical checkpoint SHA写入marker并fsync。保存失败/中断仍保留围栏。准入要求独立保存可信SHA、匹配marker、原origin/profile scope、完整floor、实际allocator、exact browser inventory与registry/story/backend摘要，且无claimed generation。仅返回准入核查结果，不解封。
- Scope与浏览器读取由受信本机操作方提供；不是公网API，也不是任意客户端自报scope的安全证明。当前限首次维护epoch的既有inspection，不开放多轮维护或跨设备恢复。独立保存回调的实际耐久性/物理独立性由操作者保证，fixture使用workspace与profile之外的检查点文件，未证明磁盘级独立或掉电恢复。
- 已分配但未发布reserved/prepared IDs均计入高水位并保留，不回收、不自动重发。后续必须证明所有旧writer停写/隔离、新epoch实际合法使用与双层解封顺序。未完成多轮epoch、未确认外部claim、实际恢复中断重试等完整验收。

## 实验

新建真实Chromium、SQLite、IndexedDB fixture。普通画布、媒体与最后一次普通编辑，2个已分配未发布预约。真实checkpoint独立写入fixture根目录（不在workspace/profile内），摘要与持久marker一致。浏览器关闭重开后exact checkpoint仍可准入，Runtime启动仍拒绝；历史receipt原样保留。

首轮24/24；最终27/27（12.116s）。实际allocator读取拒绝高于现存计数器的完整floor、缺少完整floor，低层旧解封拒绝带摘要marker。错误origin/profile、独立摘要缺失或篡改、旧writer lease、缺最后一次编辑候选、缺receipt、媒体SHA不匹配均拒绝。候选旧graph/缺回执/错媒体使用从实际inventory克隆的反例，不是本轮实际物理IDB覆盖。远程工具两次拦截含物理数据库替换的测试命令，未执行；本轮未完成新browser checkpoint路径物理SQLite旧备份替换。原allocator/N2回归已有实际回滚反例，最终定向回归复验，但不替代新路径端到端备份恢复验收。未执行实际解封。

| 验收 | 结果 |
| --- | --- |
| 恢复准入最终专项 | 27/27 |
| 恢复检查回归 | 38/38 |
| IDB回归 | 41/41 |
| 合计（最终专项+浏览器回归） | 106/106 |
| Agent全套（最终低层marker防护补丁之前启动） | 375 PASS / 2 SKIP / 0 FAIL |
| 最终allocator/authority定向回归 | 36/36 |
| Agent build、Web typecheck、隔离Web build | PASS |
| 最终SQLite integrity_check | 3/3 |

## 冻结

证据根 ~/.local/share/canvas-lab-validation/WAR-164/N3c-2b1/。
- patch SHA256 7235785cc758e778bdeefd9755d3fa3b5e8af2fcd2d790e058ea8a3790db1e80，4路径reverse-check及重建4/4。
- source-manifest.json SHA256 97b03164af405c175618c95ae91ecd6005e0c626dc8b2bfcd164e8072491eed3。
- evidence-manifest.json 84文件，SHA256 85de3d96ddb14009f3a373300bd2f383ba47b2891159ae307737639ff90536f4，冻结回读一致。
- live-final/evidence.json SHA256 facba3ce416728f7e7e59dd326086ee87260cc9c06224d72476997284e57ac27。
- live-final/operator-checkpoint.json SHA256 569aa3b15344f552eb5133a23e54a84369599ea10c66399ab0579a3c96b7cda7；canonical内容摘要409296060cf353965d996b7e30250f46ec65bbbe3bfac14a93deff69816542e7；独立摘要文件亦冻结。
- 原I4c源码4045/4045、前序稳定证据3281/3281，无新增差异，既有零字节WAL缺失口径保持。生产监听3000/8190/17373，隔离候选3324/17474未监听。

## 下一步

N3c-2b2：限定新隔离fixture，可信owner/operator绑定实际origin/profile；实现实际解封协议、双层marker/fence安全顺序，验证旧epoch writer与旧预约不可重放、新epoch实际写入、旧receipt原样核验、新ID超过所有历史分配高水位、未完成发布与外部claim阻断、恢复中断保守停写。新browser checkpoint路径实际旧SQLite/IDB备份恢复及拒绝测试如远程工具允许则补齐，否则保持明确未证边界，不绕过工具限制。不得用当前admission返回值直接清旧marker，不修改此冻结fixture。N3c-2b2验收后才判断N3c-2收口；随后N3c-3完整回归冻结。WAR-164 In Progress，WAR-159阻塞不变。
