# WAR-170 E0c-R2 / E1 实施检查点（2026-12-04）

## 状态
In Progress，限定受控实现/回归通过，非 E0 总体 PASS，非 E1 首轮人工体验验收。Eric 实际连接 kshell；主线 war-159-i4e-v1-20261204，从 9cd26216089c181af83ed980958960dd53a93700 到 220af6db3007b72a709e7ece2bba2ecc85bf91ec，提交后工作树干净。P1–P5、R1 和 E1 验收冻结原件未修改。复用现有环境，无 GPU、无 Astra、无 E2/E3。
## 实施
- DomainStore additive V12：不可变 S@1 原文及 SHA、N@版本候选和 blob；作用域、输入 SHA、角色、未批准、原文 UTF16 锚点、章节/场次/事件引用验证；从适用成功 attempt 的 receipt 持久化，历史版本可读。
- 现有 Coordinator Script Process 可不依赖 Plan，保留 scene 作用域绑定；owner 导入和启动、read 读取。native executor 冻结原文、要求 Skill 与 script_source 工具实际调用记录；原生工具提供原文及范围，未注入 P2 答案。W/D 实际跨域消费未证。
- AI Director 插件增加选中原生文本导入、显式 Process、手动状态刷新/投影、原文定位；Markdown 作品总览、章节组、场次和依据，稳定投影 ID，不覆盖移动布局。不是自动逐步推送；真实 @、章节收合和场次展开交互尚未验收。
## 证据
- packages/ai-director test：119/119 PASS，含新增 S@1 验证及受控 Coordinator S@1→N@1（无 Plan），非实际 Luna。临时测试目录，未调用 GPU。
- scripts/war170-script-projection.test.ts：1/1 PASS，以合成两章四场 fixture 验证实际 applyOps、10 节点含原文/总览/两章/四场/两组、重投影无操作、移动分组后序列化再读及 N@2 更新保留位置；非真实浏览器刷新。
- 插件 typecheck/build PASS；server tsc 仍有既有 models.ts:153 HeadersInit 错误，未修。完整 CLI build、服务/插件更新未执行。
- 证据目录 docs/planning/WAR-170/evidence/e0c-r2-e1-checkpoint-20261204/，日志 SHA 另列。
- Eric Codex Luna Medium session 01a24121-0e72-7b41-9c99-5760d293333e，176.09s、112123 tokens、exit 0，但未生成代码或检查点；之后由 ChatGPT 直接实施。该计量不是产品剧本 Agent 任务。
## 未证与继续入口
- 尚未取得既有 owner 正常产品授权的提交回执，未执行真实 Coordinator 模型链；不重试此前未获许可的特权验证脚本，不读取/输出凭据，不绕过 owner。
- 保持当前服务未变；Web 3000 HTTP 200，17380 监听。新版本尚未加载；新 E1 作品/画布绑定未完成。无真实作品 N 结果、无真实画布 URL/截图/实际模型任务 ID。
- 成功 receipt 与 N 落库目前为先后两步，崩溃窗口可能出现成功但无 N；错误 JSON/校验失败处理与恢复需补齐，再做部署和真实运行。
- 下一步在同主线收口成功回执/N 一致性、明确失效状态，按现有正常授权与绑定机制构建更新服务、注册新作品；通过正常 owner 入口导入冻结示例原文（不是 P2 答案）、提交真实 Script Process，回读真实模型/Skill/工具/attempt/版本/计量；检查两章四场80秒与原文依据、N 持久化、真实浏览器投影/收合/展开/选中/@/重开/布局/幂等。交付真实 URL、截图和用户操作说明，达到首轮体验才停靠；不进入 E2/E3。
