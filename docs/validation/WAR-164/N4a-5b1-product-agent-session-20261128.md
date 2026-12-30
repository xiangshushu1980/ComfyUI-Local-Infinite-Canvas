# WAR-164 · N4a-5b1 — 正式整数 Agent 会话与 UI 接线

2026-11-28 · scoped PASS / Ready for N4a-5b2；N4a-5/N4a整体尚未收口。Eric DCR kshell、隔离工作树 war-164-p05-20261128、当前ChatGPT直接实施。无真实Codex/H3/GPU推理，不提交、不部署、不修改生产。

## 实现及分包
原 LocalAgentPanel 直接依赖旧业务 writer、store 和 site tools，不直接移入 integer 入口。复用已有 CodexAppClient JSON-RPC、CodexEventHistory、threadMessages、MessageMetadataStore、SkillStore、AgentChatMessage 等。正式 integer product mode 新增显式 agentEnabled（默认false），独立 agent-workspace/codex-home，lazy app-server 启动；prepareIntegerThread 指定正式 integer mcp 命令、禁用已知其他MCP配置、read-only sandbox、独立技能目录及历史；不调用旧threadSettings/旧MCP入口。隔离线程索引只保存 provider correlation ID 和权威 numeric C/ST 归属，业务数据仍由原Runtime/IDB管理。浏览器 agent_session 路径显式 C/ST/connection/navigation target，真实 confirmed storage 读取上下文和选中N，线程历史限定原scope；turn-request correlation marker 拒绝相同请求再次提交。图片实际字节以受控本地文件传入原Codex协议，结束后清理输入；既有元数据存储保留附件预览和Skill。浏览器 SSE 传递 turn started、delta、工具事件、权限拒绝、结束；结束后的历史读回完成才显示就绪。实际用户消息卡片复用，拆出懒加载 legacy preview adapter，整数页面不初始化旧Agent store/凭据，不使用旧文件revealing API。SkillStore create/get/update 与 provider skills/list 已接线；选择Skill使用实际 selector。显式中断与拒绝权限请求；本阶段不授权shell/file/network或session级批准。

## 实验
- r1 12/12已执行检查，Antd中文按钮自动化定位超时，未发送turn；r2 23/23、15520ms，完整受控会话。r3 切断旧消息组件静态store依赖后14/14已执行检查，发现turn完成与自动history读回间就绪竞态，修复UI状态，不重写执行链。最终r4真实Chrome/HTTP/JSON-RPC/stdio MCP 24/24、15059ms，三次受控turn（实际模型0），一次真实整数MCP创建N2，真实IDB Rev2→3、选中N1整数引用、图片实际输入SHA匹配、Skill选择及版本更新/stale拒绝、原生历史+补充元数据预览、权限拒绝及中断、跨Story拒绝、重启恢复graph和历史。旧writer route与旧IDB不存在，真实浏览器未加载旧store/site-tools/ops/local-agent-panel模块，无page error。受控 peer 是测试独立JSON-RPC子进程，启动参数中实际调用正式integer mcp；测试服务使用显式注入peer的同一serveIntegerProduct，而非宣称真实Codex启动或模型推理已验收。
- 正式CLI（agent默认关闭）协议78/78，CodexClient/History/Metadata/SkillStore回归92/92，Agent build/Web typecheck/build PASS（保留既有构建chunk警告）。四隔离副本SQLite20/20 integrity/FK。4156前序累计路径中4149未改一致、7修改前版SHA一致、5新增，12路径补丁重建/反向检查通过；原I4c4045/4045、前序稳定证据4495/4495，历史空WAL缺失单列，无新增差异；测试凭据清理。
- 限定：没有实际启动真实Codex app-server/登录、模型选择/effort、真实推理或真实外部生成；正式CLI的agentEnabled=true启动器、用户独立认证/配置准备尚未真实验收。当前UI支持正常new/list/history/turn/skill选择/图片附件、单选节点引用/中断/拒绝授权；Skill编辑仅API、无管理UI/删除/AI草稿、无真实审批授权路径；旧工具语义覆盖、普通Agent高层导航/selection、媒体读取与生成提交仍需按N4a-0最小核查。会话进行中跨导航重绑定/长时间断线/大附件/全部多窗口行为未专项验收；不宣称商业级隔离。短引用与默认上下文字段留N4b/c。仅实际受控正常路径PASS，不用模拟回复冒充模型结果。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-5b1/
- N4a-5b1-source.patch SHA256 a2f48261022d508dd3cde86f5d13df29772cc9b82ba38f958b20e09030498d9c
- source-manifest.json SHA256 d7bf6bf76037f13088e0192f4e77174a41e85474c18b8f0212797224bd8014f9
- evidence-manifest.json 101文件 SHA256 573b43eec18b8ea93bf1d9457246c258355f745bfd281820eba8e2e505392a34
- live-r4/evidence.json、editor.png、codex-home/peer-history.json、agent-workspace/历史及元数据、protocol-final.json、agent-regression.log、sqlite-check.json、protection-recheck.json；保留前序失败记录。

## 接续
N4a-5b2：最小正式启动器/Agent配置与旧工具语义核查收口，优先保留现有正常创作功能与整数身份；明确模型/effort、技能管理、附件/高层导航、用户审批与剩余工具入口的归属，确有实际阻塞才最小修改。不重复已验收会话、Director、媒体或底层实验，不扩大恢复或商业级安全整改；真实Codex推理与正式生产切换仍不授权。之后收口N4a-5/N4a，进入N4b/c短ID和上下文精简，再N5/N6。WAR-164 In Progress、WAR-159暂停。
