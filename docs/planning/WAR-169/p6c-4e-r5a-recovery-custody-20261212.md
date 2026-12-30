# WAR-169 · P6c-C4e-R5a · 恢复记录完整性与加载归属
2026-12-12 CST. 定向验收 PASS；F1/F2 已实施并通过限定反例回归，最终独审待 R6。F3–F8 未实施，不可合并。

## 基线与边界
输入 R4 fce0e36b2ff8463a31c8cac5d6ce1d84280c3a26，R4证据121/121校验。候选 e018f719a0d51d59459d39aff8e1bd52c26b53f9 / tree 9983ce1dbd5f11f6be4cbbf05b6771e265c93301，6文件189新增22删除。main d721385不变；候选clean。无正式服务/真实数据/模型/GPU/外部PI变更。

## F1
保留FsStorage专用redo、原队列、锁、CAS/读屏障及fsync。候选专用journal升级v2，原文件名仍保留，避免未封签旧记录被忽略；v1此前未部署，若发现则保留并拒绝开库，不猜测迁移。普通旧会话无journal不需要迁移；历史Run允许旧绑定/generation缺省，新active必须完整模型、角色、skillSha、fingerprint、合法provider/profile/identity、sessionGeneration。明确main/node、sourceRunId、historyId；完整变更集及before摘要、after内容由SHA256封签；检查完整唯一历史pair、相关Run范围、Node类型；提交前与恢复未应用记录核对真实前像、历史原对话、原RunId和允许的归档/父指向变化，禁止历史被无故省略。完整合法记录仍幂等roll-forward；已应用行由封签与after digest覆盖。摘要是偶然损坏检测，不是对可重算摘要的恶意本地写入者的认证；未证明物理掉电/人为恶意改写场景。
## F2
真实adapter明确/load ACK成功但随后合法health loaded=false时抛StrataLoadedStateChanged；gate撤销loadAttempted并quarantine，finally不自动清理。已有租约在初始/租约后观察到未加载即撤销旧loadAttempted；加载重新出现但无新的加载证据时quarantine，预检失败不继承旧证明，cleanup观察到未知已加载也quarantine。空闲poll观察到未加载撤销旧证据。保留真实ACK丢失后的原FIFO清理路径与有效新冷加载。显式release仍必须验证自有租约、当前未加载/可确认的归属及原FIFO终态；有未知已加载状态拒绝。未宣称能观察所有异步物理变化、真实GPU已测试或替代现有共享协议。
## 验收
首轮相关123/123；新增16/16：F1五种损坏（缺历史pair、缺关联Run、缺新绑定、错历史RunId、错父指向）在真实fixture SIGKILL写入点0/4分别拒绝开库、原记录逐字节保持，再还原原journal成功恢复；额外封签匹配但语义错误和未封签v1拒绝。F2 load ACK矛盾、resident memory/GPU预检拒绝后重新出现、初始resident缺失又出现四例零卸载/DELETE保留租约、明确释放已加载拒绝，确认未加载后显式恢复；正常冷reload一次原租约两次load通过。旧lost load ACK FIFO测试保留。最终按R4逐名比较相关6组352/352=原336+新增16，0失败/skip/cancel；server-base55、resource224、replacement31、routing35、stage4、PI3。Server tsc原3诊断逐字节同；固定SHA gate双构建一致7/7 exports及5/5校验。未重复全量904、浏览器/Web构建及独审，R6进行。五服务指纹及外部PI文件前后一致。证据 evidence/p6c-4e-r5a-20261212-Zjjpls/SHA256SUMS SHA d86333cb6a110dde43351d132fa9a46969863325c8f33bc29e7c5fafe3d2554e (53/53)。
## 下一检查点
R5b F3/F4/F6：首次D7自动主会话初始化保持已冻结身份，前置明确未发送错误按确定失败处理不锁死Coordinator，预检纯读取；需真实fixture交错/零错误写入、零模型提交及后续任务可继续验证。R5c F5/F7/F8；R6补SDK tool失败终态/deadline风险及全量逐名/构建/浏览器/聚焦Astra Medium独审。ACCEPT并用户批准前不得合main/部署。
