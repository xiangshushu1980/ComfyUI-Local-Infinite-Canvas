# WAR-164 · R4b 原节点与连线整数身份接线（核心链路限定 PASS）

2026-11-29（Eric 本地）。实施工作树 `/home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129`，HEAD 1af62f7，累计未提交。原I4c冻结清单4280/4280保持；原target active，3000/17373/8190 HTTP200，替代service inactive。无部署、提交、合并、GPU/H3。

## 实施
复用原 HTTP/SSE、原 IDB V2、原 Store/project.tsx、单一整数Runtime。新增 original-canvas-graph.ts 及原图 presentation adapter，保持节点类型开放与 metadata 内容，持久 node/connection/groupId 数值引用；原 React key 纯派生。新建走 reserveCanvasObjects/prepare/同事务receipt/CAS/readback/ack，原图变更同一revision序列回放，不覆盖原创建凭据；仅布局编辑无新预约。实际原页面创建、连接、复制、分组、删除及拖动/resize接线已有源码，但未全部实测。测试开关内媒体/生成/chat/插件/Director和旧Agent写入保持受限，不作为产品验收。

## 实测
Eric Codex Sol Medium workspace-write 达480秒执行上限（124），由ChatGPT DCR接续编写扩展浏览器测试并执行。Agent build PASS；Web typecheck/build PASS；原定向session/operations/creation inventory 38/38 PASS（非新增图全量单元测试）。真实 Chromium R1 34/34：原工具栏N1/N2、数字分配回执、真实HTTP/SSE L1、既有N1布局CAS无新分配、stale拒绝及重开。R2实际鼠标拖动与角部resize两项均PASS，随后浮动节点工具栏遮挡菜单导致超时，失败原始日志保留。R3按Escape取消选择并刷新后继续，最终37/37 PASS：实际鼠标拖动、角部resize各一次CAS，无新增分配；刷新恢复；原空画布协议、旧V2保留及Agent重启复验。连线是通过真实HTTP/SSE接口创建，未证明用户鼠标连线手势。未验证全部复制/分组/删除、开放插件的实际行为、媒体/聊天及Director专业接口。长图历史回放成本和普通编辑多窗/丢回执的完整反例尚待验；原创建回执恢复专项继续通过。git diff --check 使用原文件CRLF容忍参数 cr-at-eol 后通过（默认检查报告原CRLF文件新增行）。

## 下一步
直接完成原普通画布用户连线手势、复制/组/删除与相关反例的最小真实验收，补齐未接线业务身份（媒体/聊天/插件），随后原Director HTTP/MCP/Agent正式接口及整体验收。不启用替代编辑器、不扩大研究、不以测试模式只读/受限能力代替产品完成。WAR-164仍In Progress，WAR-159 I4d仍阻塞。

## 证据
实施工作树 `docs/validation/WAR-164/r4b-original-graph-evidence/`；浏览器测试源码 `infinite-canvas/web/tests/original-canvas-identity-live.mjs`。文件SHA256如下：
- `agent-http-r2.log`：`9390aefe086de8ab5d55f8eb3f940f524089e7059e0ca4ee344b66a38553d220`
- `agent-http-r3.log`：`ca691e28d4d7acf1e60b0f5d919006f93f13dc87440332b904c93419226d8e2c`
- `agent-http.log`：`e3563aa1c4dc4dce3ad96cb27ab16529e16443f3f375ddaa752eb23a8511b5f8`
- `agent-tests.log`：`894345ce2056eafe2fdfb199c7384f723f1793481ab1c748aef046e2a8cee0fc`
- `agent-typecheck.log`：`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
- `browser-r1.log`：`7ec853a8d47ae84abe1c5dce16753c0623dad1ce4b4ae7e08436dd6fe254472c`
- `browser-r2.log`：`bb9071b226626525a34635c41388f8d68e11a0412d76e1ce9d1d433c9a598fb0`
- `browser-r3.log`：`a163a7d3cee0eb3068fd224d0c7096e4bbd94fc4b0cc21dc4642a870caedcaff`
- `original-editor-r3.png`：`35fbacdae0ef9b76ea2323d9692eeedc2cb7c679017bd582fc1f23c0f420cdb8`
- `original-editor.png`：`35fbacdae0ef9b76ea2323d9692eeedc2cb7c679017bd582fc1f23c0f420cdb8`
- `web-build.log`：`814df1a3ddec01762e80dfe03f4f128080a6c882cbb637c9470b88a054e7ccb3`
- `web-typecheck.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
