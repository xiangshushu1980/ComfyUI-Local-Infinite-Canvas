# WAR-164 · N4a-5b2 — 正式启动、Agent 配置及 N4a 限定收口

2026-11-28 · scoped PASS / Ready for N4b。Eric DCR kshell、隔离工作树 war-164-p05-20261128、当前ChatGPT直接实施。N4a-5a/b1/b2、N4a正常路径限定收口，不宣称旧38工具全量语义或真实模型执行已通过。不提交、不合并、不部署、不修改生产，不调用真实Codex/H3/GPU。

## 实现
- 独立正式 CLI：node infinite-canvas/canvas-agent/dist/index.js integer launch /绝对路径/product.json /绝对路径/web-dist [--initialize-empty]。使用实际已构建整数HTML及assets，托管loopback独立web origin与整数API，明确浏览器profile及browser token，不使用Vite/test脚本注入；仅首次空profile显式初始化。旧index.html/旧SPA fallback不提供；不改变当前生产systemd/launcher。准备新私有目录（ws、backend、profile、agent-workspace、codex-home）及0600配置/各角色token后，先执行 integer init config（仅两空数据根），再 launch。浏览器由操作者使用配置的profile打开输出URL；后续同origin/profile重启不带初始化标志。真实Codex认证需在独立CODEX_HOME完成，当前不读取/复制生产凭据、不自动登录。
- Agent模型/effort通过原Codex model/list选择，按原生支持能力校验后传入turn/start；默认沿用provider。复用SkillStore版本检查，实现本地Skill GUI创建/编辑/显式确认删除；不恢复AI草稿生成。会话图片可由用户显式加入当前画布，经同一uploadDraft/IntegerCanvasStore/Port，实际创建数字N、M、F、IT；附件继续可随消息发送。禁止把UI辅助nodeId作为上传协议字段。canvas_read_objects增可选workspace_index投影，真实confirmed graph/Registry返回项目名、C/ST、节点和连线计数及未初始化Story；保持原14工具数量与默认canvas read契约。

## 旧38项工具语义核查（明确不冒充等价完成）
- site_navigate：用户正式项目列表及C/ST路由；Agent不自动跨导航改变会话绑定。canvas_list_projects：workspace_index；canvas_get_state/canvas_export_snapshot：confirmed read_objects；canvas_get_selection：用户显式选中N并随turn引用，非独立Agent选区查询；scenemap_query_readonly：director_professional scene_map。
- canvas_apply_ops/create_node/create_text_node/create_text_nodes/create_config_node/create_image_prompt_flow/create_generation_flow/update_node/update_node_text/move_nodes/resize_node/delete_nodes/connect_nodes：统一create_objects/edit_objects及typed links、真实UI；通用配置/生成计划不等价原立即生成flow和旧任意metadata，禁止旧写入合同。canvas_create_attachment_nodes：用户显式附件加入画布（不提供Agent自动代传字节）。
- canvas_select_nodes/canvas_set_viewport：正式UI单选、拖放和viewport；未注册自动选区/viewport工具。generation_get_status：canvas_generation_status，按G数字查询。
- canvas_generate_text/image/video/audio、canvas_run_generation、workbench_image_get_config/generate、workbench_video_get_config/generate：现仅受控G计划/受控dispatch与专业prepare/gate，真实供应方执行入口/原工作台配置未接通。本轮无授权真实生成；N5进入实际创作前按实际阻塞最小接线，不能把受控回执计作真实生成。
- prompts_search、assets_list/add：现有普通图内文本、资产与共享媒体入口，未实现旧跨站提示词库及全站素材目录等价；pose_atlas_search/get/insert未迁移；这些不属P05当前核心正常创作验收，登记后续按实际需要恢复，不引入旧writer或虚假工具。
- 原专业审批由operator/reviewer/owner明确角色HTTP执行，Agent shell/file/network授权仅拒绝；未完成全部用户专业审批GUI。真实外发及角色选择仍按N5/N6实际授权；不擅自代用户决策。默认Agent功能仍显式关闭（agentEnabled=true才启用）。N4a限定正常路径收口并非所有旧功能替换完成。

## 验收
- launch-r1 实际编译CLI init/launch/stop、构建版Chrome 12/12（5295ms），无测试注入；agentEnabled=true且lazy无真实Codex启动。最终launch-r2 14/14（5227ms），新增实际用户会话附件→N1/F1、图片可见及confirmed workspace_index，普通C1 Rev0→2，同一profile重启完全匹配摘要；不携带owner/operator token至网页、旧SPA/跨origin拒绝、无旧IDB/旧writer请求/page error。
- config-r1 27/27（18483ms），真实Chrome/HTTP/受控JSON-RPC/stdio MCP，实际Skill UI增改删、model/effort精确传入peer、非法effort拒绝不发送、真实N创建、附件SHA、跨ST及重启；一次受控turn，真实模型0。该专项在后续attachment按钮/index增量前通过，最终两项由launch-r2独立验证；不是一轮完整合并会话再跑。
- 最终正式协议78/78，Agent build/Web typecheck/build通过（旧chunk警告保留）；三个隔离副本SQLite 11/11 integrity/FK，前序4161路径中4154未改一致、7修改前版SHA一致、3新增，10路径补丁独立重建/反向检查通过；原I4c4045/4045、前序稳定证据4596/4596，历史空WAL缺失单列、无新增差异。测试凭据清理，未切换生产。
- 不继续重复会话/媒体/Director底层实验。真实Codex app-server认证/模型推理、生产切换、多窗口复杂会话、全部旧工具和外部生成仍未验收。真实创作阶段验证必要功能，未完成的非核心旧工具明确留存，不应视为全部等价。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-5b2/
- N4a-5b2-source.patch SHA256 25bcf14662bfeefeff9f0c14d112d26e8c7b4f93598511ddd7be98e4a37b5885
- source-manifest.json SHA256 3936099c7011abea9425b336e4960fcb0cfba319ddffffd854ac29aa470633f8
- evidence-manifest.json 51文件 SHA256 51a97ee5c2d9fdf1845f41233c101476dbbe1bf804cc105a9fb24d1fe0fd7fda
- launch-r2/evidence.json、editor.png、config-r1/evidence.json、peer-history、protocol-final.json、sqlite-check.json、protection-recheck.json。

## 接续
N4a-5/N4a 正常路径限定收口。下一步 N4b：业务默认创作投影与任务prompt/按需技术细节，优先减少长SHA、namespace、内部路由及调试数据对Agent上下文的噪音；保留技术溯源与CAS必要字段，不损失创作信息，不重复既验接线。随后N4c短ID显示复制及N3a105调用点复核、N5真实新故事闭环及量化、N6独立复核和用户批准切换。WAR-164 In Progress，WAR-159暂停。
