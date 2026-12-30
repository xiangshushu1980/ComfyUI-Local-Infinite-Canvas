# WAR-164 · R4b 原普通图/媒体/插件接线及验收（限定 PASS）

2026-11-29 Eric，实施工作树 `/home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129`，HEAD 1af62f7，未提交累计工作树。由 ChatGPT 直接 DCR 实施/测试，无 Codex 推理、GPU、H3、生产部署、提交、合并。原 I4c 冻结清单 4280/4280；原 target active，3000/17373/8190 HTTP200，取消替代服务 inactive。禁止替代编辑器路线继续有效。

## 已实现与实测
- 原节点、连线、复制粘贴、分组、解组和删除：真实 DOM 鼠标与键盘，N/L/整数归属、关联删除、重开 PASS。原 R1 43/43。
- 复用原 IDB V2 app_state，在单个 strict CAS 事务内原子写入文件 Blob（namespace:F 派生 key）、原 graph receipt 和状态；SQLite 独立分配 F/M/IT/N。文件内容 SHA/字节数/MIME 回读；浏览器 blob URL 仅表现，不持久化，也不以 legacy storageKey/nanoid 作为身份。复制媒体节点共享 F/M、新建 IT/N；删除副本保留不可变素材。原文件选择器导入 CPU ffmpeg 生成的 PNG/WAV/WebM，实际解码、刷新、复制/删除测试通过。媒体 R1 48/48。原上传/拖入/替换入口已接，当前仅文件选择器新建与复制删除/重开实测；未验拖入、替换、共享跨画布资产库、媒体导出、真实生成及批量图片/文本 IT 等。未扩大 UI。
- 恢复原扩展节点创建菜单及开放自定义类型、原插件 host metadata CAS、原插件内容和自定义 panel。真实原 LoRA 插件 DOM 创建、选择参数、持久化回读、重开可见 PASS（本地模拟 LoRA 列表，不推理），原 R1 51/51。插件生成与 applyOps 仍受限，未验其它插件/真实生成。
- 最终 Chromium 53/53（上述原真实操作/旧V2隔离/重启恢复，加伪造F拒绝不改变revision、隔离Blob损坏拒绝且原字节恢复通过），最终命令43.73s；Agent build PASS、Agent既有专项38/38，Web typecheck/build PASS；git -c core.whitespace=cr-at-eol diff --check PASS。保留43/48/51阶段证据。未调用GPU/H3。

## 聊天身份事实与处理决定
原 project.tsx chatSessions/activeChatId 只有初始化/恢复/历史恢复/保存，无现行创建写入 UI；原 plugin-loader 将 canvas-assistant 明确列入 RETIRED_PLUGIN_IDS。实际右侧 Local Agent 是 Codex thread/turn/item、conversationId 与 clientMessageId 传输关联及 durable metadata，按 D2 Q13 外部标识/必要跨重启通信关联保留；不能无理由强行重建独立聊天编辑器或将 provider ID 转换为本地业务整数。旧聊天数据不改、不宣称 CH/MSG 业务对象实测。实际 Agent 的创作上下文/引用、message metadata 边界及原HTTP/MCP写入必须在下一正式接口阶段验证，必要真实业务对象才引入 CH/MSG。

## 限制及下一步
原 UI 测试开关仍受限，未正式启用。资产库列表/共享引用、生成入口（G/批次IT等）、真实插件生成、普通项目重命名/删除/导入导出、Agent/Director正式接口与正常启动仍待接或实测；媒体大文件回读哈希全历史的时间/内存成本未测，图历史回放成本亦未测；原真实生产数据不动。下一步以恢复 WAR-159 I4d 为主，集中接原 Director/Agent HTTP/MCP 和必要业务写入/上下文，不重复既有核心图/媒体测试。补必要剩余产品能力并执行原产品不退化验收，再正式切换。WAR-164 仍 In Progress、WAR-159 仍阻塞，不以测试模式收口。

## 证据
实施工作树 `docs/validation/WAR-164/r4b-original-operations-evidence/`；最终复现 `infinite-canvas/web/tests/original-canvas-identity-media-plugin-live.mjs`。文件 SHA256：
- `agent-http-final.log`：`ced8a3bca310ed8d32ec7fcbd154a377c59540e0f7256412383327ef41af32f0`
- `agent-http-media-r1.log`：`1f83c53c83f741c36798a5682f120eb96392334a27c98be02f3bdb863538f533`
- `agent-http-plugin-r1.log`：`f9356bfb8e8123393229dd69709f1548d87bf8e30b28d5ac03aa8c212748f9c5`
- `agent-http-r1.log`：`2696ebfa6ce7356076b375eb97c4d35c8735cb87d396464b986da5b17112eefe`
- `agent-tests.log`：`95f47aafc4f2df0227f2c0f6e3a3f8868b28f93ff343755b8f508649b7bd5c18`
- `browser-final.log`：`08ea7c515a7bbe195917e2233c0e8aaccc68625c1b5d94f39bf5e21674dd63a4`
- `browser-media-r1.log`：`89bc0143a5b940cce644f69ea59b419b97a268aa974a29c8d2de7c9abb736de2`
- `browser-plugin-r1.log`：`da5c9fc90b967d17a284025975824c163359b3c9a17396f2b5c1f07308a9e2e3`
- `browser-r1.log`：`b18937e90e31f826fc9c80bfc24ed39aa07747d7d9074835d666c5b5245a0188`
- `original-editor-r1.png`：`a95122bcd99742f583546411a69db3b3c34c0b349bdf61c763cb1be281600953`
- `original-media-final.png`：`53e83927322a21edeccad2b2e03b7c5459bcbf02a2e4f2d12aebf2ec4dea0fbe`
- `original-media-plugin-r1.png`：`768dcc7e3250ec36a6e8a452c34a26de2c9affc650e87fb71a4edbd12eb129b6`
- `original-media-r1.png`：`68ecce7cc3da67808861d31c36b6366aca5437017360ae2225886e09c578b976`
- `original-plugin-final.png`：`78f5c672b244e726999c3dd60becccb740dd3fb4ebc7b0b83a18520b253aa944`
- `original-plugin-r1.png`：`bf95c6370755fc8779659eee82d0178f63c20e2671e6c1ba690136f2ee1ffcbf`
- `web-build-final.log`：`f51276bc2d301cefe07e650ddb6d5222d80bdeddbe9d24c68752ac08a72d6086`
- `web-typecheck-final.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
