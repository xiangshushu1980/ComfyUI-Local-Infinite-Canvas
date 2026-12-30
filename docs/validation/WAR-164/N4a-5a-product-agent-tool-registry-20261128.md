# WAR-164 · N4a-5a — 正式 Agent 工具 registry 与画布联动

2026-11-28 · scoped PASS / Ready for N4a-5b。Eric DCR kshell、隔离工作树 war-164-p05-20261128、ChatGPT直接实施。N4a-5整体尚未收口，不提交、不合并、不部署、不改生产，不调用真实GPU/H3/Codex。

## 实现
按 N4a-0 将 Agent 接线拆为工具/transport 与会话UI两个部分。integer-agent-tools.ts 单一14工具 registry（原8个+canvas_read_objects、canvas_create_objects、canvas_edit_objects、canvas_generation_status、director_objects、director_professional），正式 HTTP /api/tools 和实际 stdio MCP 共用严格schema；继续走唯一Runtime/CanvasPublicationHost/IDB，批内引用是按kind的零基草稿索引，业务ID仍是权威整数。新媒体字节仍由浏览器本地上传；Agent可引用已有媒体，不允许直接创建F而缺文件。graph edit允许正常node relations，创建受控G计划、查询状态不自动执行。专业 HTTP 与 MCP 共用 scopedDirector/directorObject，不新建权威。专业工具 schema 显式排除 reviewer/operator、外发、资源、审批、Take选择和二进制媒体；审批/选择继续通过现有角色分离HTTP路径，Agent不擅自代用户决策；Plan用reserve_edit/revise，非entity通用commit禁止。专业修订choice目前沿用原契约，N4a-5b需进一步确认用户确认通道（不是自动外发）。新业务工具尚未覆盖高层导航/选择、上传附件、Agent generation dispatch或完整旧工具语义，后续按N4a-0逐项核对；不以14数量替代完整功能。
外部HTTP/MCP graph写成功并完成独立readback后发送graph_changed事件，浏览器核对当前路由代次，store空闲时重新从可信Port读回，非第二writer。只对外部工具写主动通知，当前阶段未专项覆盖所有多窗口并发及UI侧修改广播。正式旧writer routes/tool不注册，旧独立CLI保持供生产未切换；完整旧writer依赖闭包、启动器和会话UI仍待N4a-5b。

## 实验
- 首轮实际MCP+Chrome 28/28，13045ms；最终29/29，11960ms：真实空workspace Story C1/ST1、MCP 14工具且schema不包含审批/资源操作、批量N1/N2/L1、UI自动刷新、编辑、stale/字符串ID拒绝、E1创建/版本提交/专业修订、HTTP/MCP领域handler一致、VW1实际Web投影、G1计划未领取、禁止无文件F、旧导航目标失效、重新导航和重启读回完全一致，无pending marker/page error。真实stdio MCP通过HTTP，未启动Codex。
- 既有正式协议回归78/78（更新目录断言8→14），Director真实Chrome回归27/27，17265ms；Agent build、Web typecheck/build PASS，已有legacy构建chunk/dynamic import警告保留；三个新副本SQLite15/15完整性/FK。未重复N4a-4b专业底层实验或全量旧浏览器/Agent回归。
- 4154前序累计路径中4149未修改一致、5改动路径原SHA一致、2新增；7路径补丁独立重建/反向检查PASS；原I4c4045/4045、前序稳定证据4449/4449，已知历史空WAL缺失单列，零新差异。无GPU/H3/Codex/真实外部推理，测试凭据清理。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-5a/
- N4a-5a-source.patch SHA256 ed88055bf3aee5b40ca5fa57f889190163ea10201dcf0800f5f0ec40b2145569
- source-manifest.json SHA256 0c68fe87a465866f06519dc05c300625065a85223978a06b10e3780badaaf6ef
- evidence-manifest.json 46文件 SHA256 8b437f0b32d7a9d7186e96a43af0d5e6280484ad767d3d6e742ba8ae6bdecaf0
- live-r1/evidence.json、live-r2/evidence.json、director-regression/evidence.json、protocol-final.json、sqlite-check.json、protection-recheck.json。

## 下一步
N4a-5b：复用既有Agent会话、消息、技能、附件事件及UI组件，避免引入旧业务writer；正式integer mode受控事件/会话验收（无模型推理），核对剩余普通工具语义、高层导航/selection/attachment、用户确认与启动接线，只补正常路径实际缺口；之后收口N4a-5/N4a，进入N4b/c短ID与上下文精简。WAR-164 In Progress，WAR-159暂停。
