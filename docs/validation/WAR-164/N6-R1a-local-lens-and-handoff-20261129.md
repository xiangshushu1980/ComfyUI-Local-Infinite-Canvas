# WAR-164 · N6-R1a — P2-1 最小修订与新版材料准备

2026-11-29，Eric；ChatGPT直接实施，用户同意N6-R1最小整改，不增加完整编辑器或回归矩阵。N6-R1a scoped PASS / Ready for R1b；P2-1最小操作路径已接通，待集中定向独立复核及真实用户I4d验收；P2-2真实H3外发仍未整改。

## 实现
- 复用现有Scene Plan正式reserve/revise、CAS、Shot投影及失效机制。整数专业卡片根据权威当前Plan返回的lensEdit元数据展示第二镜头原始48mm的焦距编辑控件，限定40–54mm整数、非48mm；先显示影响，用户明确提交。浏览器专用enrollment+origin+当前确认scope，服务端同时核对Plan与Shot版本、精确两镜slot2和现有pinned Blocking基线；无owner token暴露，不开放任意专业操作。不改S1、对白、时长、共享动作或其他Plan字段，不自动准备任务、审批或外发。当前仅针对已有《等一下》首次slot2 local-lens合同；不宣称通用、多轮镜头编辑器。
- 新operator-only POST /integer/operator/stage-lens-handoff，接收明确target/sceneId/baseVersionId/planVersionId/baseHandoffSha/lensMM；核对当前Plan、原Blocking基线及实际本故事handoffRoot。stageLocalLensHandoff复用既有verifyProfessionalHandoff验证基准资料，严格验证完整新Plan只改版本标识及slot2焦距。复制材料至新内容寻址目录，精确改写Plan字节与Shot2英文焦距，原故事脚本、三参考图不变；新SHA可重复读回，原目录保留，错焦距拒绝。Agent/DCR操作者用角色HTTP准备，未在浏览器暴露该operator操作。后续I4d基线CPU、S1复用/S2真实新CPU证据、任务准备与新版Gate仍按已有专业路径实际操作，不自动调度；未再次运行CPU或Compiler。
- 修改7源码文件，未改外部执行器，未动生产、未提交或合并。

## 实际验收
新隔离故事，实际正式CLI/Chrome/stdio MCP、角色HTTP；首轮测试空SEG null断言错误（尚未操作），第二轮shot预览截断导致按钮未显示，改为权威Plan元数据后第三轮实际Chrome S2由48改44mm，SC1 V4→V7、S1 V5不变、S2 V6→V8；第三轮已成功提交，后续测试脚本并行请求撞上现有串行activeWrite，保留失败证据、不重复提交；重启同一R3 workspace顺序读回并真实调用operator stage，15/15 PASS，6.482s。新Plan SHA ff4dedba59b7a4838550c4d89f2ad5cda827e5e648f59007e53aafd2e74d2548，新handoff SHA 34056433e9f40a646fdd70db1a5dc6b5a1facbe06560016df3cceb32c0779255；原handoff f17322c3d06da14fe9fa04d1f52661d6759ea1cd195d32e29b5e89104c47e5b4保留。验证完整Plan精确差异、重启版号、Gate未批准、零任务/Attempt、stale拒绝、operator角色、handoff重放、源文件精确、错误焦距拒绝、实际浏览器显示、无pageerror；GPU/H3/Codex=0。Agent tsc、Web build通过，保留首次Buffer类型编译错误及修正日志。实际CPU复用与编译需在新I4d故事中执行，不能以本次无任务试验冒充。所有测试变更非用户正式创作审批。SQLite4/4、累计4162未变及7修改前精确匹配、反向patch检查通过；前序4938/4938，历史空WAL例外不变。

## 冻结与接续
证据 ~/.local/share/canvas-lab-validation/WAR-164/N6-R1a/：
- 53文件evidence-manifest SHA256 9ce08b548472aafc2465efd667711c829bcec800456459ad24c82de64f3e8424
- source-manifest SHA256 944b2e9b5d27535c7de454ecdf16a71e51ca9e4d052f04f6fbf6791e89121c79
- N6-R1a-source.patch SHA256 f7dffd73b200716ec8e6068ba8050737c0e336f0a844d2eea091472315e71479
- readback-stage.json/log、revision-restart.png、frozen-authority、lens-live各轮失败/成功实际日志。R3测试工作根 lens-test-r3，配置product-r1a.json，正式Web构建web-build-r3；不是生产数据。服务已停止。
下一步N6-R1b：仅复用integer runtime real native pins/Hive lease verifier及已有dispatchExternal/pollNative，接通operator正式入口；默认模拟/禁外发保留，Agent/browser不得外发、真实执行需另授权。定向验证配置、角色、租约拒绝与受控transport接口，不实际占GPU或发H3。随后集中定向复核、用户确认最小切换；P3暂缓，WAR-159仍暂停。
