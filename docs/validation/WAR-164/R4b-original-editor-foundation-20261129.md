# WAR-164 · R4b 原编辑器整数身份接入（实施中）
2026-11-29。限定停点：原产品实施副本和底层模块复用、构建及最小运行检查已通过；原服务及原store业务接线尚未完成，不是R4b整体PASS。R4取消替代编辑器决策仍有效。

## 实际实施
唯一产品基线为原I4c树 /home/sean/projects/canvas-lab-worktrees/war-159-i4b1b-20261127。实施副本 /home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129，detached HEAD 1af62f7。复制完整累计工作树（含独立依赖），4280个Git路径逐项SHA/权限/缺失状态一致。结束原树4280路径不变。P05来源树只读。
按模块复用41个新路径，全部与P05逐字节一致（含identity、allocator、workspace-lock、canvas reservation契约、integer domain/runtime、creative projection、三个专业Python worker、Web identity re-export）。保留原服务/编辑器/Agent/DirectorLayer，不引入integer-product或替代页面。导入时首轮闭包筛选遇到creative projection白名单缺口；改为先计划后复制、明确允许projection。首次runtime build TS2554（compileProfessional原6-7参数与整数9参数差异），保留日志。仅修改一个原有源码 professional-compiler.ts：整数调用支持显式orderedShotIds及offline Python audit wrapper，原默认S01/S02与原runner -B调用保持，未整体覆盖原文件。其余原有路径保持一致。
## 证据与限制
- Agent build（基础、runtime最终）PASS；Web typecheck PASS。
- 原professional-compiler.test.ts 1/1 PASS，实际离线编译/原HTTP/Gate/重开，拒绝无租约派发，实际GPU尝试0。
- 新导入的已编译runtime在临时独立workspace/backend中实际初始化、创建ST1/C1/E1、关闭重开，PASS；未运行专业worker、未调用真实GPU/H3/Codex推理。
- 现有原业务仍采用原字符串ID，旧写入口尚未退役；本轮仅底层加载及兼容回归，不声称整数已接入普通Canvas/Director正式路由或新IDB，不声称真实浏览器交互不退化。
- 原canvas-lab.target active、替代候选inactive/disabled；未部署、未启动3318、未清理Chrome或已有实验数据。原product UI未改。
证据根：~/.local/share/canvas-lab-validation/WAR-164/R4b/；original-source-manifest.json、original-tracked.patch、runtime-selected-module-closure.json、agent-build-runtime.log（首次失败）、agent-build-runtime-r2.log、web-typecheck.log、original-compiler-regression.log、runtime-load-smoke.log、final-source-verification.json、compiler-interface.patch。

## 下一步（仍属R4b）
直接在实施副本的原HTTP/MCP/session与原store上接线，不启动独立产品服务。复用同一个IntegerDirectorRuntime的reserveCanvas/reserveCanvasObjects、prepareCanvasPublication、acknowledgeCanvasPublication及short refs，严禁裸分配端点/第二权威。原IDB V2保留CAS行为，补齐整数数据schema与可信持久提交回读；原全类型、开放插件和metadata必须完整承载，不能以五类节点P05 Graph替代完整产品schema。创建入口按实际需求批量预约并异步发布，移动/resize/选择无需分配继续即时；原Agent /api/tools /canvas/state /canvas/result及原Director HTTP/MCP逐项适配相同语义，保留原semantic/dependency/io三类关系。随后针对创建、复制、连接、插件、媒体、真实Agent、拖动刷新重开做实际原编辑器验收；不重复N1-N6全矩阵。通过后才关闭WAR-164并恢复WAR-159 I4d；当前仍In Progress。
