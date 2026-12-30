# WAR-164 · N6-R1b — P2-2 真实 H3 最小产品接线

2026-11-29，Eric；ChatGPT直接实施。scoped PASS / Ready for N6-R2 定向复核。仅完成产品入口接线，未实际真实生成。P2-1 R1a 已限定通过；P2-2 此阶段实现及定向验收完成，最终关闭待独立复核。P3暂缓；WAR-159仍暂停；未切换生产。

## 实现
修改 integer-service.ts 与 integer-product.ts 两文件。按 Story 显式配置 nativeRealPins（固定整数worker、旧worker、实际Hive CLI规范路径及SHA），与原nativePins受控模式互斥，旧隔离服务拒绝real配置。默认simulation/外发禁用行为不变；真实模式使用现有realResource.verify及runIntegerNative，不注入受控transport、不自动启动外部worker。健康接口externalDispatch仅表示存在显式启用配置，不代表GPU/供应方可用。不可将既有模拟历史故事直接改成real模式；正式使用新故事/根按正确配置建立，不冒充真实历史。
新增 operator-only POST /integer/operator/native，scope={namespace,storyId,canvasId}，无需保持浏览器在线；严格numeric scope及角色认证、拒绝browser origin、workspace fence检查，request三种：
- grant_real_lease {taskId,manifestSha,leaseId}：实际任务、real manifest、H3 executor、gpu:0必须匹配；从冻结backend scope派生owner canvas-lab/<backend namespace>/ST<n>/T<n>，readHiveLease取得实际owner/resource/expiry，调用已有grantLease(real)重新验证；调用者不能伪造owner/expiry；不负责申请/释放租约。
- dispatch {taskId,manifestSha}：核对当前manifest后调用已有dispatchExternal(operator,scope,tid,native)，复用Gate、工作流、批次、真实有效租约、冻结依赖、一次发送及持久化receipt；blocked不代表提交。保留runtime调度互斥和停止时drain，不持有浏览器画布写锁直到生成结束。
- poll {attemptId}：现有pollNative，限unknown且无dispute，原dispatch证据、已有send及history回执路径，不能重新POST。无需依赖浏览器连接，避免关页面后无法恢复。Agent工具/owner专业API不暴露上述操作。Codex Compiler/普通生成真实供应方仍未接线，不扩大N6范围。

实际Hive路径 /home/sean/projects/hivemind/bin/hive-resource，读取当前occupancy schema成功；只读验证不存在租约。实际首次生成必须用户单独授权、按Hive skill准备并取得准确owner租约，保留原租约直至确认终态，未知提交不重发。现有worker负责运行期heartbeat，caller负责确认结束后release；实际服务端点、GPU及供应方完整联通待授权真实运行验证。

## 验收
实际正式CLI在新私有工作根启动默认、受控、显式real三种配置；37/37检查，2.196秒。检查实际Hive不存在租约拒绝、固定本地occupancy fixture正向verify及owner/expiry/resource拒绝（fixture仅occupancy，未启动任何worker），坏pin及混合配置拒绝，默认/受控无真实权限，real角色拒绝、foreign scope拒绝、无任务/Attempt拒绝、浏览器/Agent/旧接口不具备外发权限；无浏览器时读取真实scope，库内tasks/attempts/batches/grants/external IDs全0。未使用有效真实task+lease通过新路由发出请求，未新增正向实际provider或回执实验；此前底层Native控制回执和worker测试仍为既有证据，不把本次37项当成真实视频闭环。实际GPU/H3/Codex=0，leaseAcquire=0；仅只读Hive查询及本地fixture。tsc通过，SQLite4/4，累计4167未变、2修改前精确匹配，反向patch检查通过。4991前序冻结证据一致，历史空WAL例外不变。所有测试服务停止。未提交、未部署、未改生产。

## 冻结
证据 ~/.local/share/canvas-lab-validation/WAR-164/N6-R1b/
23文件evidence-manifest SHA256 1c5765e63fee65fcca69c42f0cc1c475956c32456e9297e79a88b9d6d06053b8
source-manifest SHA256 c8dcc07994256b34ff643437ada48c7083f30526b20ab4c1faef78b6fc3d901a
N6-R1b-source.patch SHA256 ebee0d22e9af8027c2c92625e544c9b48f16a3b1d2ae22b610cffbe55e5dcc56
native-product-live.json/log/mjs、三个配置与fixture、frozen-authority；测试根real-route-test，非生产。实际凭据未复制入冻结证据。

下一步 N6-R2：一次定向独立复核，仅复核原两P2整改及切换方案，复用既有验收，明确未证的真实provider、新用户I4d及外围功能，不扩大自动测试。累积4169清单叠加N6-R1a、N6-R1b。确认可否进入真实人工使用、P2关闭口径和仍需用户批准的切换；真实首次生成另授权。推荐当前ChatGPT直接或用户指定Sol Medium复核；未经批准不正式切换。
