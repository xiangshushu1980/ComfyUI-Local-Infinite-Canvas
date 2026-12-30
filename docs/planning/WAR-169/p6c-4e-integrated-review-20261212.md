# WAR-169 · P6c-C4e · 联合回归及独立审核（2026-12-12）
状态：联合回归 PASS；Astra Medium 独审 TARGETED REVISION，C4不可合main。下一 C4e-R1 定向整改（会话身份与存储提交边界）。未经修订、重新回归、独审ACCEPT和用户批准不得合入。

## 1 固定候选及正常验收
候选727b0a2c31f06108bc066165bbbe5602d400670b / tree89f4b6a6635b555d5f86ad89a7ea79da2726d266；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。累计32文件1562新增85删除。重新复核R2a、C3e及C4a/b/c1/c2/d1/d2原manifest。原C3完整回归以固定脚本/隔离gateway依赖副本与私有HOME/TMP/XDG重跑，510 pass/17 skip逐名全部保留，新增27（C4c1 3、C4c2 20、C4d1 4）；554=537 pass+17历史条件skip，0fail/cancel。附加新模块29、正式宿主4、Workbench261、Director插件12均通过（Workbench/plugin逐名与C4d2一致）。合计860=843 pass+17 skip；16项原组件浏览器重新通过（mock API，非完整生产画布），无pageerror/外部origin。Server原3、Workbench原22条类型诊断逐字节不变，插件tsc0。固定SHA gate双构建一致7 exports/5 hashes；Web build13.79s（chunk warning），插件build及哈希核对通过，未部署。正常回归未覆盖下述新反例；绝不将反例通过计入正常pass。

## 2 独立审阅原始证据与分类校正
用户明确批准Astra Medium独审。实际codex-cli 0.177.1，gpt-6.3-astra / medium，read-only、ephemeral，完整C4差异含测试+必要候选调用链580404 bytes；固定SHA无工具/命令/修改事件，160秒，exit0、turn.completed，input161021（cached9472）、output5732（reasoning36）；有一条CLI experimental feature警告，非模型执行失败。原始报告astra-review.md不修改。结论TARGETED REVISION，架构方向合理，无需重写。原报告末尾误数5 P1/4 P2，正文标题实际6 P1/4 P2，0 P0；按逐项复核记10项。另将原“未证”中的矛盾terminal升级为P1-4的实际子反例，不单独重复计数。其余未证事项不算已确认缺陷。
 
| ID | 级别 | 确认结果及最小整改 |
|---|---|---|
| P1-1 | P1 | 普通chat不带expectedRunId。实际旧Luna页面式请求在替换Terra后向Terra模拟端点发送1次；带旧CAS则0次拒绝。发送动作捕获当前可见runId、flush前固定，普通与编辑共用CAS。核查普通/Node两入口、legacy API兼容。 |
| P1-2 | P1 | 主CAS失败时旧主仍在，但历史副本与Side已归档；主CAS成功、新Run save失败时新归档配旧model/runId，两个故障都实证。优先复用现FsStorage事务/批写能力，确保会话/归档绑定原子或可恢复，扩展C4新增Node范围；不搭通用事务平台。需故障注入各写点与重启恢复。 |
| P1-3 | P1 | 实际gate+real-io模拟健康报告最新loaded=false仍send；冷load前最新loaded=true仍POST /load。仅模拟报告矛盾，不宣称真实GPU事故。按操作阶段明确expected loaded，冷load未送达与未知归属分开，禁止误卸载/释放。 |
| P1-4 | P1 | 成功HTTP wrong/absent MIME绕过适配器，真实SDK局部流finish=interrupted（此子例未错误归档）。更严重：completed内部status:failed或error，SDK finish=stop无error；完整Host+真实gate模拟两例均错误保存assistant并completed。正常SSE冲突尾帧正确拒绝。要求合法成功SSE MIME/body及一致终态语义，保留非2xx 401分类，禁止错误成功归档。 |
| P1-5 | P1 | formal selector同group/model不同executionIdentity实际选择了漂移候选；主槽后续拒绝可能在业务副作用后，task session路径源码确认没有该主身份检查；尚未注入完整Process/D7副作用复现。正式入口在导入/目录/提交前校验候选身份，必要服务端保证，不恢复旧stage绑定架构。 |
| P1-6 | P1 | 用户选择的目标identity未传，实际保存渠道漂移后仍创建新主并绑定不同identity。显式replace携目标expectedExecutionIdentity，在写历史前重新解析拒绝漂移；结合P1-2。 |
| P2-1 | P2 | 已知SIWC /private被registry接受，健康返回configuration-error。空query/hash和尾斜杠规范化差异静态确认。共享一套规范化规则，保留合法兼容loopback；不改真实配置。 |
| P2-2 | P2 | 实际E1c完整模拟：无主的独立Luna Node，后建Terra主，reset报FORK_CONFIG_MISMATCH。旧归档保持旧身份，新Node继承现有效主；无主保留独立绑定。 |
| P2-3 | P2 | 实际隔离浏览器首次503及idle→503均隐藏，不能辨别正常空闲和未知。只在确认idle/disabled隐藏，未知轻量提示、不释放。 |
| P2-4 | P2 | 实际pending本地回调阻塞整个候选列表直至手动解除；客户端signal覆盖而非合并timeout源码确认。只读候选探测独立有界预算，远程候选仍可返回；不要将timeout race用于拥有资源的控制操作。 |

反例日志：repro/repro.log 9/9；repro/repro-second.log 6/6（3重复）；repro/host-terminal.log 2/2；repro/browser-unknown.log 2个观察。所有scratch删除，固定候选未修改。反例成功是证明问题存在，不是修复验收。未证项：实际SDK本地超时/abort错误映射、Script交互写工具和Coordinator schema、release/Host close交错；后续针对性核查，不能先宣称缺陷或保证通过。

## 3 修订顺序（本次只审不改）
- C4e-R1：P1-1/2/6 与P2-2。先确认FsStorage原生事务/批写能否覆盖多collection，与现有managed chat CAS、重启一致性合并设计；针对普通send旧会话、目标identity、归档/Run故障、独立Node reset完成最小修正及测试。不扩大生产业务。
- C4e-R2：P1-3/4、P2-4。最终expected loaded和明确未送达/未知custody、协议成功体及终态、候选独立预算；复用已有执行门，覆盖冷load/多步/错误流/timeout，必要时核对close/释放交错。无真GPU/外部PI修改。
- C4e-R3：P1-5、P2-1/3。正式Process/D7身份及副作用顺序，统一地址、错误状态展示，验证现行任务/旧记录/浏览器；不引入旧专业绑定。
- C4e-R4：新固定候选完整843 pass+17 skip逐名保留及新增修复测试，浏览器、构建、Astra Medium定向复审；修订期间保留原证据，最终ACCEPT后停用户合并批准。若复杂存储方案涉及新持久化机制或重大取舍先停靠讨论。C5运行路径/C6生产联合发布另阶段。真实推理/生产activation/PI迁移/真实GPU仍未证。

## 4 现场与证据
无生产模型执行、GPU/Hive写入、服务启停、PI迁移、部署、push、合main。独立审阅用获准Astra Medium远程文本调用。服务及PI前后指纹见services-delta、pi-before/after。保存固定补丁、独立原报告、审阅metadata、原始回归和反例、构建manifest与浏览器证据。证据 evidence/p6c-4e-20261212-kxfjP5/SHA256SUMS。

现场差异：22:06:31→22:15:38（北京时间），ComfyUI仍active但MainPID 252231→275880，NRestarts仍0；其他四服务及PI指纹一致。未执行服务启停命令，变化触发者未核实，不介入。
