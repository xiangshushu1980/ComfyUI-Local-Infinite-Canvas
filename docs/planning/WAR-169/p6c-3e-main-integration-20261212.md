# WAR-169 · P6c-C3e · 内存准入 main 整合验收（2026-12-12）
状态：C3e PASS。用户明确批准整合当前审核候选，且告知ComfyUI测试停止。下一C4通用模型路由；真实资源验收、外部PI迁移、生产部署尚未授权。

## Git 整合
R2a最终候选 d7213856e2c629769d042c7d01cc6cd39e2137f4 获Astra 6.3 Medium ACCEPT（0 P0/P1/P2）；527项=510通过+17原条件跳过、0失败/取消，R2原505通过逐名保留，新增5项。原验收报告和88/88证据manifest SHA与Linear相符，现场重新验证全部通过。旧main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 为候选祖先。两树clean，7个提交、24文件1197新增139删除。创建 backup/war-169-pre-c3-20261212 指向旧main，git merge --ff-only 固定候选SHA，main与保留候选分支均指向d7213856e2c629769d042c7d01cc6cd39e2137f4，tree babb2153ca3ab0a185da1bec0eb5a39626ba140d，完全一致，无额外合并提交或冲突。旧根历史脏工作区及其他worktrees不动。不push任何远端。
## 整合后验证
固定完整SHA从main重建Strata候选包，7/7 exports、5/5 hash，与R2a验收包逐文件相同，未安装。另在main独立私有HOME/TMPDIR/XDG运行hive-memory-admission、native local workflows/CPU receipt/progress/status测试，79项=62通过+17原条件skip、0失败/取消，43.17s。该62项是同SHA重复定向验证，不与510相加；510项全量证据继承R2a同一Git树，不再次运行全部测试。原3条tsc诊断、历史C2原297项日志缺口及17条件skip保持记录，独审为静态，不等于真实推理验收。
## 现场边界
本次Web/SIWC/Strata backend/Caller/ComfyUI PID、ActiveState、NRestarts前后一致，外部PI文件指纹一致；现场Caller与ComfyUI inactive，Web仍旧正式release（见production-cwd.txt）。不启动/重启服务、不真实GPU/Strata推理、不Hive写入、不安装/迁移PI、不签发activation、不部署、不清理其他工作树。保留旧main回退引用，不执行回滚。
## 后续
按p6b-4-unified-integration-plan-20261212.md进入C4：从WAR-179已确认通用路由hunks独立吸收registry/provider/candidates/SSE/failure、现行DirectorTextRuns/agent stores/UI、状态/显式release接口，默认ChatGPT、显式Strata仅现行支持交互文本角色；拒绝配置漂移/能力未知/忙资源，不fallback；不引入旧Simple、frozenStageModelBinding、TaskPack/schema/专业Skill/Coordinator，不改实际模型profile或扩能力。先核验来源和当前C3 main，再隔离候选、定向回归、Astra Medium独审；用户批准前不得再合main。C5运行路径及C6联合发布仍分阶段。
证据 evidence/p6c-3e-main-20261212-m9fZGf/SHA256SUMS。
