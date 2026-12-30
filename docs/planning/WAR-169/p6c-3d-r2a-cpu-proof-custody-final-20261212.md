# WAR-169 · P6c-C3d-R2a · CPU proof custody整改及最终独审（2026-12-12）
状态：累计回归 PASS，Astra 独立静态增量复审 ACCEPT（0 P0/P1/P2）。停靠 C3e 用户合并审批；不部署、未批准真实GPU/外部PI迁移。

## 实施
输入 f368caf2161299daee6a15d65f3f889d87fab55e；候选 d7213856e2c629769d042c7d01cc6cd39e2137f4，tree babb2153ca3ab0a185da1bec0eb5a39626ba140d；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 不变，两树clean。6文件217新增48删除。
- 先提取原CPU proof路径为同一生产/fixture函数 runCpuReceiptProof，初次负例注入过早（保留原始失败日志），修正心跳时序后准确复现未确认custody却返回204。晚取消反例也复现cancelled而非paused。修后两项均通过。
- Proof helper验证本地run、owner、base、instance、预算、禁止free、空attempt及唯一未结journal；仅同一个空proof通过原gate recoverInFlight转接已有租约对账，原closed gate停止心跳后由恢复机制接手，独立于用户取消的5s recovery signal（非独立IO硬墙钟上限）。确证released空记录或无journal才可传播原始取消；未确认custody返回pause/waiting-only并保留阻塞，不能重新获取或重放。已提交proof保留独立transport，原成功receipt/hash/output/lease absence验证不变。未创建task row且journal未结/无法读取时重复cancel保守返回waiting-only。
- 业务错误记录一次 originating admissionCause，统一普通和恢复后空journal的优先级；内存拒绝后晚到取消不能覆盖原因，真正原始取消仍保留。跨重启原因语义不变。无新控制器、资源阈值、租约协议、持久schema或GPU所有权改动。
- 新增5项：原两组合反例；CPU proof正常取消；短暂心跳异常后成功恢复/续租/释放；真实共享proof helper在模拟HTTP/provider内成功执行并迟到取消、原receipt验证通过。使用mock及隔离host，无真实Comfy或GPU请求。原始取消及内存拒绝lost ACK回归保留。

## 累计验收
定向6/6通过，最后原生组49项=32pass+17原skip（含progress）。固定SHA累计实际141.35s；R2证据78/78复核。逐组多重集合比较：R2原500匹配组pass加5 preview全部保留，新增R2a5/5；匹配组522项=505pass+17skip，加preview5/5，共527项=510pass+17skip、0fail/cancel。所有条件skip逐名一致；原C3d471通过链保留；历史C2原297项日志缺口未消除。tsc exit2原3诊断逐字节相同；两独立固定SHA包一致、7/7 exports、5/5 hash，未安装。
Astra 6.3 Medium（codex-cli 0.177.1，read-only ephemeral、空目录、95.01s、exit0、turn.completed、无工具/命令/文件改动事件），input69288/cache9472/output3176/reasoning60。原P1 proof未确认资源取消和P2晚取消原因覆盖均RESOLVED，最终 ACCEPT，0 P0/P1/P2，无进一步定向整改。独审仅静态，测试为实现者执行；真实GPU、PI迁移、部署、C4路由未证。保存全部输入/原文/事件/测试日志/比较/双包。注意保守no-row guard可能因其他未结记录返回waiting-only；未知custody可阻塞新计算；5s预算不保证所有IO墙钟；跨重启原因未扩展。

## 现场及下一步
用户正做ComfyUI测试，明确本轮不使用Strata/GPU。Web、SIWC、Strata backend、Strata Caller PID/NRestarts及外部PI文件哈希不变。ComfyUI在本轮区间PID0→218734→0→228123，NRestarts=0；未判明触发者，不归因、不介入。未执行真实推理、生产服务启停、显式Hive资源写入、外部PI安装/迁移、部署、push或合main。候选提交已固定。
C3e仅在用户批准后将上述候选整合到P6-main隔离工作树并验证，不直接发布。C4/C5/C6后续各按任务边界推进。证据 evidence/p6c-3d-r2a-20261212-18RreQ/SHA256SUMS。
