# WAR-164 · R4b 原 Store 整数项目创建与打开（限定 PASS）

2026-11-29。R4 取消替代编辑器决策仍有效。唯一实施副本：`/home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129`，HEAD `1af62f7281e4db99d7d4e225de80d911a5289067`，未提交累计工作树。原 I4c 冻结清单重新核查 4280/4280 无变化；候选替代 service inactive，原 target active。本阶段不是整体产品通过。

## 实施及实际证据
- 原 useCanvasStore 使用原 Agent 的真实 SSE 浏览器注册、已发布库存读取、创建请求与原 IDB V2 CAS 回读；原 canvas/index、home、project.tsx、原项目卡片和原 Agent Bridge 接入。持久 C 为 number，原页面路由/表现 key 纯派生，不建立 UUID 映射。
- 显式测试开关 VITE_ORIGINAL_CANVAS_IDENTITY=1；旧模式默认不切换，原整数模式仅接通空画布创建与打开。未接线的普通编辑、导入、删除、资产、WebDAV、旧 Agent 写入等在测试模式中拒绝/限制，不能作为产品退化验收或正式切换。原产品界面仍为原 project.tsx。
- Eric Codex Sol Medium workspace-write 实施，首次 stdin 等待未开始推理而终止；第二次会话达到 480s 上限退出（124），其沙箱 TCP/IPC 监听拒绝的运行记录保留。ChatGPT 经 DCR 独立在真实 Eric 隔离临时目录执行本机测试，未改变 Codex 安全设置。最终重新构建和验证（总 30.71s）成功：Agent build、Web typecheck、Web build PASS；Agent session/operations/new inventory test 38/38；真实 Chromium 原 HTTP/SSE+IDB+原产品 DOM 27/27，C1–C6、双窗 stale、丢 ack 确认、原项目列表 C4、实际 UI C5、菜单 C6、真实 Agent read、旧 Agent write 拒绝、重启恢复、旧 V2 sentinel 未变。首轮 DCR 27/27 与 37/37 保留，不覆盖；最终源码额外资产防护后再次 PASS。GPU/H3=0，无实际导演生成/生产修改/部署/提交/合并。
- 最终累计较 I4c 16 个原有路径修改，包含前一轮 5 路径；未新增替代入口。git diff --check PASS。

## 接续及限制
下一步仍为 R4b：直接扩展原整数状态及原 SQLite reserveCanvasObjects/prepare/commit/readback/ack，完成原 Store 的普通节点/连线/复制/组/删除与布局编辑 CAS；允许开放插件和原 metadata，再接媒体/聊天及 Director 原 HTTP/MCP/Agent 上下文。测试开关中的编辑限制须由真实接线替换，不能将只读模式作为正式产品。保持原 UI、交互、三类关系，不再另建编辑器。禁止重复全 N1–N6 矩阵。正式启用与完整原产品不退化验收仍未完成；WAR-164 In Progress，WAR-159 I4d 仍阻塞。原用户已验历史不改，不调用 GPU/H3。

## 最终证据 SHA256
证据目录（实施工作树）：`docs/validation/WAR-164/r4b-original-product-evidence/`。
- `final-agent-build.log`：`fb658beed7efe2665bc34f0b772d861e7550cb1fe653f736f12c10aad96a580b`
- `final-agent-http.log`：`8e749d1e852bba4abb120a20c3cf5486677f03e797c4b05a849343734060159f`
- `final-agent-tests.log`：`88258954699cd6c33c6d34918fdf886a840df546ab9df7b617976e0805a5bda7`
- `final-browser.log`：`3af4543b1046078b4784183630b032f00bfd1ecc849ec12edd7bc80dce81be3e`
- `final-original-editor.png`：`f14c60e48eb15fb4d583663d45a97b9afc148fe12cdef9ab272277355291f9f9`
- `final-web-build.log`：`8ecc945fde813ff244f41bb7b151dd0ec6c5ef75c89c98b8cc76d2ab02b53f3a`
- `final-web-typecheck.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
