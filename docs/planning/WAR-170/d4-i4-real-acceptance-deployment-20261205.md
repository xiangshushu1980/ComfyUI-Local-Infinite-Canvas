# WAR-170 · D4-I4 真实验收与正式部署
2026-12-05 Eric。D4 Q1–Q6 冻结设计不变。结论：真实核心链路及浏览器闭环通过、正式部署成功，进入用户人工体验；不提前 E2/实体/导演。
## 源码与部署
主线 war-159-i4e-v1-20261204；I1–I3 60399d4；进入时 132f423；最终 f72238f2d9e24e2611982c13971f38e02eefcc68。保留 WAR-171 132f423、5a78c9a 及之前提交。tracked clean；未修改 main 或 upstream。非强制推送个人仓库 xiangshushu1980/ComfyUI-Local-Infinite-Canvas 同名分支，ls-remote 已核对。
- a1cb02f：模型曾将多个方案合并一个 CP；明确独立可选方案须分别保存，比较可用 WK，修订 Skill 与工具描述；真实重跑通过。
- f72238f：模型曾正确识别错误但没有提交；主会话必须在发现原文可证实的错误时实际修正并报告回执，明确仅讨论除外；Side Talk 权威仍只读；真实重跑通过。
## 真实验收
使用现有 gpt-6-luna 订阅模型、原生 ToolLoop、实际 HTTP/Coordinator/SQLite、真实 Chromium。测试从正式 S@1/N@6 只读备份创建三个短期独立快照，单独工作区和端口，无生成执行器，无 GPU 推理；测试数据未导入正式作品。临时 CORS origin 映射仅用于本地测试，未修改正式策略。真实模型证据和受控测试分列。
- T1：22.031s，31,729 tokens，解释 SC3（当前 SC7）高潮，区分可见动作/未知动机，不写 N。用语“离开站台”较原文“转身离开”略具体，后续人工反馈关注，不将未明确事项当原作事实。
- T2：35.076s，38,503 tokens，自主保存 SC4 结尾分析 WK-1@1，无 N/CD 变化。
- T3：首次合并为单 CP，修复后 54.711s 三个独立 CP 和 WK-1@1 比较，未采用。真实模型给出三个开放式方向，与纸面 C 明确重逢示例不完全相同；未将这一具体改编情节的自然生成单独宣称已真实验证。
- T4：真实组合 B/C（纸面 A/B 变体）新 CP-4@1，细化 CP-4@2，原候选保留；Side Talk 读两固定版本。另用独立受控候选，在实际宿主删除来源 Side Talk 后读取两版 SHA 一致。
- T5：真实“B不错”未产生决定；明确采用 CP-4@2 后 CD-1/N@7，授权、精确版本及应用结果持久，S@1 未变；测试决定不代表用户正式创作选择。
- T6：只在验收快照通过 Coordinator 注入错误 N@7；Side Talk 真实识别但未写 N；主会话首次仅解释，修复后真实修订 N@8，退票和重逢为未明，历史 N 保留。
- T7：关闭浏览器后主与 Side Talk 真实并行完成，独立 CP/WK 持久、N 不变；同一真实运行时受控重放重复 command 和旧 N/CP 父版，幂等与拒绝通过；真实停止回执 interrupted/USER_STOPPED。
- T8：真实模型重开后呈现候选；真实采用 N/CD；独立补测浏览器通过原生节点导航，切换 CP-1@1/@2，回收已采用 CP 并恢复，原身份、决定和 S@1 保持；0 page error。脚本初次因视口裁剪/左栏关闭定位失败，修正脚本而非产品。新会话曾有一次 SKILL_NOT_LOADED 宿主拒绝，明确加载后重跑通过，属于体验关注项。删除视图并重建、旧 N/普通节点回归沿用 I3 受控证据和最终回归，不夸称已额外逐项真实模型重测。
## 回归与正式部署
最终 domain 126/126、host 9/9、Workbench 236/236；两个插件 typecheck/build、CLI build PASS（既有 chunk size 警告）。I3 HTTP/投影与宿主 12/12 等见原检查点。服务重启前确认两个故事无活动任务、Comfy 队列 0/0、Hive free。备份 SQLite/旧插件，部署两个插件与最新 CLI/源码。systemd 停止时 30s 超时强制结束旧宿主，随后新服务 active，health ok protocolVersion 12。两个数据库 quick_check ok/schema17。
部署前后正式目录完全一致：S@1 SHA 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465；N@6 SHA 620b40ea9a5ad9e89a4b3c12056a7897a7b99a266dfe84c408e0347bffef4686；保留 N@5、无 WK/CP/CD。真实正式浏览器 8 个标题、N@6、原节点内容一致、无未批准标题、剧本 Agent 聊天入口可打开、0 page errors。
## 证据及人工入口
evidence/d4-i4-real-20261205/：T1/T2/T3/T4/T5/T6/T7/T8 JSON、初次失败与整改日志、real-acceptance*.mts、progress*.json、T3/T5/T8-browser.png、T8-c-result.json、T4-delete-result.json、final-*.log/exit、deploy-before/after-catalog.json、deployed-health.json、deployed-smoke.json、deployed-d4.png、deployment-head.txt、push.log、remote-branch-after.txt。旧数据库快照仅保留 Eric 本地，不推公开 Git。
人工体验：http://canvas.localhost/canvas/war170-e1-last-letter 。按节点问答、开放候选探索、组合/细化、Side Talk、历史版本/回收、明确采用逐步体验。实际采用会产生真实创作决定；若只探索，明确不采用。停止在剧本 Agent D4 人工体验与回修，WAR-170 保持 In Progress。
