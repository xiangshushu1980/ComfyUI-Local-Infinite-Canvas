# WAR-169 · P6c-C4d-1 · 通用候选与资源管理API（2026-12-12）
状态：C4d-1 PASS。C4d拆分服务端API及Workbench/插件UI两个小检查点；下一C4d-2界面接线及隔离浏览器验收。C4d整体未完成。

## 固定输入与实现
输入137ed79bc67c47cd565a8addb05d0941d853baf7，候选fc01376354a716b7f40917fe3e7958e3c33935dd，tree99117118014dae115f79838a181ab8ba8e6277d4；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。5文件150新增4删除，C4c2证据48/48复核。未改变资源控制器、生产activation、PI、模型参数、专业业务及UI。
- 共享ProfessionalModelCandidate、ProfessionalModelPurpose、ProviderHealth、ProfessionalStrataStatus DTO。GET /api/models/professional-candidates?role=script|entity|director&purpose=interactive|coordinator（严格schema），基于现私有channels唯一registry+可信注入原gate状态/profile attestation；默认ChatGPT、正式coordinator仅远程，交互本地未激活仍可显示但admitted=false且不访问实际本地服务。返回公开模型身份/hash/能力/标签/健康，不含key/baseURL；健康只作建议，不是租约或执行权限。健康/attest失败不隐去远程候选；没有自动fallback。
- GET /api/models/strata/status：仅当前Canvas自有gate；disabled/idle/busy/resident/faulted；canRelease仅非closing且resident/faulted具有当前leaseId。idle不是全局GPU空闲证明，不显示外部PI租约；未知无leaseId禁止UI释放。无自动回收或独立生命周期控制器。
- POST /api/models/strata/release：严格expectedLeaseId UUID，无force/额外字段；未激活/外部caller/closing/busy/stale id拒绝；复用原gate精确身份及FIFO barrier/release确认，终态idle且无租约才返回成功。失败仅受控错误码，不泄漏provider body，不自动重放，原故障记录/租约保留。全部继承现有/api/models同源保护、no-store。
- 后续UI需使用本API，不再以全局textModel静默指定Side/Node；主会话显式切换归档保留，子会话只读继承，正式Process仅远程候选。本阶段尚未实现这些前端调整，不能宣称已修复界面。
## 验收
首轮扩展原C4c2实际HTTP Host用例1/1（候选默认/交互/正式、no-key、空release/stale id、resident状态），新增4/4（disabled/外部PI/自有release/丢失卸载ACK），逐项断言无激活无探针、同源拒绝、严格参数、busy/stale/重复释放不触发卸载、成功释放一次、cleanup失败保留租约且无DELETE、Host不操作外部gate；模拟实际C2/C3 gate+HTTP adapter，无实际GPU/Hive请求。最终18文件226/226（16.77s），逐名C4c2 221全部保留，新增4+原同源保护1，0fail/skip/cancel。tsc exit2原3诊断逐字节同。C4c2正式专项4/4及固定SHA双构建继承历史证据，未在本阶段重跑；联合全量/Workbench/插件/独审仍C4e。
## 现场与下一步
用户告知360图生成完毕，本轮不需要资源，未发出GPU/Strata推理、Hive写入、服务启停/迁移/部署/push/合main。现场五服务前后差异见services-delta，PI文件指纹一致。下一C4d-2实现主会话选择、Side/Node继承、正式插件远程候选、顶部紧凑自有状态及显式release、失败/资源未确认提示，使用隔离浏览器/单元验证，不接真实画布或推理。C4e联合累计回归+独审+用户审批。证据 evidence/p6c-4d1-20261212-am2yoW/SHA256SUMS。
