# WAR-164 · N4b2 — 实际 Agent 任务上下文精简

2026-11-28 · scoped PASS / Ready for N4c。Eric隔离树 war-164-p05-20261128，当前ChatGPT直接实施；未提交、部署、切换生产或真实模型/GPU/H3推理。

宿主通过受控Codex thread配置绑定当前真实target，正式stdio MCP bound模式的14个工具不要求模型重复传输namespace/client/connection/navigation/target，操作时复验原连接、导航及scope；独立外部MCP机器合同不变。默认会话prompt只含C/ST、epoch/revision、标题和选中数字N。旧绑定拒绝导航后读取，不自动重绑定。受控实际Chrome/JSON-RPC/stdio MCP最终29/29（16275ms），原24/24保留；实际Skill、图片、整数N创建、UI同步、拒绝权限/中断、历史恢复。相同范围普通会话prompt 383→211字节（-44.91%），工具目录25902→19893（-23.20%）。实际provider对新thread/resume MCP配置的行为待真实Codex验证，不宣称已验证真实provider。

Compiler原frozen request、hash、correlation、pins不变；context/2只精简prompt，已存在context/1按原算法重建并经原dispatch证据逐字节验证。实际历史A9 context/1及receipt复验，受控context/2 send/result回执一次，旧版误读新版拒绝；18552→16084字节（-13.30%），SHA 34→0，输入/版本及设计collections保留。真实store prelaunch fence回归通过（context/2、workerCalls=0）；首轮路径未canonical导致拒绝，规范路径复验通过。不是新真实Compiler任务生成。默认G状态省略resultSha，technical精确读回，实际媒体受控30/30，初轮缺已冻结媒体fixture，复制SHA确认后复验。N4b1五项默认投影仍按原限定；未逐项正验的其他专业查询留实际N5，不扩大实验。

正式协议78/78、Agent build、SQLite24/24；4166前序源中4156未改、10修改前版匹配、1新增，11路径独立补丁重建/反向检查。原I4c4045/4045、前序4686稳定证据匹配，历史空WAL例外不变。未实测模型token。冻结证据75文件，测试凭据清理。

证据 ~/.local/share/canvas-lab-validation/WAR-164/N4b2/
- patch 5b969239dcb3c87622823c537fbf17c6e084ea576a9c377c3700c5561236a357
- source manifest e628d52282bceac134fa417914ae158d44dd4f3aa0e2bb131fd1e6cbf3166093
- evidence manifest a219ff6cd3d0a064a457d1200aee90c5270d93525f8a5082279092cec66f4d89

下一步N4c：正式UI短ID显示、复制、技术细节收敛及原105创建点实际路径复核，按N4a限定范围登记未迁移外围，不把旧入口保留误判为新业务writer；随后N5真实新故事闭环、量化和N6独立复核/用户批准切换。
