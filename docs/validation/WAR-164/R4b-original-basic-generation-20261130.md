# WAR-164 · R4b 原基础生成恢复（图像受控限定PASS；产品切换仍NO GO）

Eric / 2026-11-30；实施树 /home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129，HEAD 1af62f7 + 未提交变更。用户授权继续必要功能恢复。原project.tsx、原Agent、同一Workspace。没有提交、合并、部署、改生产配置、启动replacement、真实GPU/H3/Codex推理。

## 实现
- P05原CanvasGenerationHost仅受控模拟适配器，不直接作为实际生成服务复用。原图形契约增加可选generations、addGeneration和finishGeneration，复用现有G分配、原图CAS、原SQLite canvas_generation_dispatch；旧收据未加字段不改变既有digest。一次发布G/来源N、模式、提示词、模型、请求摘要；正式claim前确认原已发布收据、原Canvas作用域与当前storage revision；同一原namespace单调timeline，witness epoch=1、expectedRevision=计划发布revision。claim先于任何原provider请求，同一G不重发，同源未完成G禁止再分配；完成时原图事务绑定实际写入结果节点、来源连线（原节点覆写除外）、新媒体F/M/IT与SHA或实际文本，持久回读后完成登记。丢失登记确认时status根据已发布结果恢复completion；未完成claim保持unknown，不冒认结果。
- 原文本生图悬浮工具栏、基础节点面板、Config原内容面板接入，浏览器用户触发复用requestGeneration/requestEdit/requestVideoGeneration/requestAudioGeneration/requestImageQuestion。结果直接入原整数Blob存储，不走legacy uploadMediaFile；支持图像多结果独立节点（未测批量）、覆写策略（未测）。文本仅一次响应，未保留原多候选文本/逐token持久化语义。请求摘要来自浏览器冻结配置、提示词、引用SHA，不保存配置原文/API key，不等同于provider完整可重放请求包。原API传输外部ID仍非业务身份。原FreeCard生成明确禁止旧写入，插件generateImage/Video/Text仍关闭；没有假装它们恢复。
- G未完成显示待确认并阻止同源重新登记；没有自动补发，没有人工结算/查询外部视频任务的完整UI。浏览器退出时无法证明已发送与否、外部videoTaskId未持久化；未完成G只能留待人工处理。取消调用仍沿用原AbortSignal行为，不声称已取消远端执行。真正GPU/资源租约仍按授权与Hive规则，真实Gateway adapter、资源路径和视频/音频/文本实际请求均未实测，不能宣称正式产品生成全恢复。

## 实测
- 原正常源码启动、真实Chromium、原UI真实鼠标点击N1文本生图；隔离provider请求通过Playwright本地响应64x64 PNG fixture（FFmpeg CPU），不访问实际模型/Gateway。R1未选中节点、悬浮按钮等待超时，无模型请求；R2 11/11；R3补同源服务端拒绝/严格图像解码后12/12 PASS。R3仅1次受控图像请求，拦截点独立只读DB观察G1=claimed；实际返回字节SHA、N/F/M/IT、L及来源一致；完成登记、重复claim拒绝、浏览器重载解码、G2故意不返回结果且新同源G拒绝，重启后G1不变、G2仍claimed。原图与原生Agent均用实际HTTP/SSE/IDB/SQLite，非替代编辑器。隔离根 /tmp/war164-original-id-27XO1R。脚本 infinite-canvas/web/tests/original-generation-live.mjs；证据本实施树 docs/validation/WAR-164/r4b-original-generation-evidence/。
- Agent89/89、Web typecheck/build、Agent build、git diff --check PASS；原I4c4280/4280、冻结专业102/102保持，隔离SQLite完整性通过，生产3000/17373/8190 HTTP200，p05 inactive；无正式服务切换。
## 接续
限定完成原通用图像生成的受控闭环，不提前宣称正常Chrome产品验收。视频/音频/文本实际受控适配器及错误恢复未证，插件/自由工作流生成、真实Director执行与正式选片、项目/素材必要操作仍需接入或明确延期。下一步应聚焦用户真正使用的原产品主线：复用本轮G成果完成必要模式和插件兼容/真实Director受控入口，尽快集中不退化验收，不再扩展身份架构。不能把原旧产品生成能力随意删减，也不以受控响应冒充真实推理。实际GPU实验需按当轮授权及资源门。WAR-164 In Progress，未切换生产，WAR-159 I4d仍待恢复。
## 证据 SHA256
- `agent-build-final.log`：`fb658beed7efe2665bc34f0b772d861e7550cb1fe653f736f12c10aad96a580b`
- `agent-r1.log`：`6dced0beebbb018133b0a0b13719d0692ad877fdab12ef03583c443c066fbddd`
- `agent-r2.log`：`28e4615dc763fc4abb57b6347acaf8df4b03842b9ba80c8b04afea4466369403`
- `agent-r3.log`：`e9791d27bf77ee53700cf0f70300003ca2b5a80f3c477c06b2500aa9759be1a9`
- `agent-tests-final.log`：`baeddee74374d56cebd0e2b422ffc56f4f0f02cbe462ded3c59a693b2e03f11e`
- `browser-r1.log`：`534a7cbb16b7c568f7ea4a6ea30fa1fe6cc6ede3240b8e10aeab38e596da3736`
- `browser-r1.png`：`1730f671fd8afc7fc953e8848fb661a514406a571aab59aa974add90ccb09ac7`
- `browser-r2.log`：`e622f13d9d1b5b4300f87cd8b5757b8797a6b939e20d9909fe422c529131e289`
- `browser-r2.png`：`9ebabe075959429301a0c785948d2757d9680fc2f726c3e94cb6bcf339852184`
- `browser-r3.log`：`e1ced33d08c2b34832c7ef15c890c359b45e1fd84c58865a7fde4692f8e530f3`
- `browser-r3.png`：`e5492761f7590f7e0b7a1b0d85780e173abf40e9c610a0642223f8dab47928f8`
- `protection-final.json`：`55026931ebb7404c674e6547025eac6967b84414f40999917e29569de4c4d22c`
- `web-build-final.log`：`3290f8d45ace2c85f994ce2e28047eef0404ae07c9d20c077d0795213a946452`
- `web-typecheck-final.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
