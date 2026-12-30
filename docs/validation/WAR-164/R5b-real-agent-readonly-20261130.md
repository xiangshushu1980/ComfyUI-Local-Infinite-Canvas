# WAR-164 · R5b 真实 Canvas Agent 只读验收

日期：2026-11-30  
结论：**限定 PASS**（真实内置聊天 Agent turn、整数上下文、Director 读取及线程历史回读通过；@对象引用和显式 POST resume 不在本轮证明范围）。

## 1. 授权与隔离边界

用户明确授权在 WAR-164 独立体验 HOME 完成 Codex device-auth，并执行一次只读 Agent 对话。认证存储位于：

/home/sean/.local/share/canvas-lab-validation/WAR-164/R4b/user-preview-20261130/home/.codex

隔离 HOME 登录状态为 Logged in using ChatGPT。正式 HOME /home/sean 保持原有登录状态，未复制或读取生产认证文件，未共享生产线程数据库。

本轮实际使用已有 Canvas Agent 实例（预览端口 17475）及原编辑器 Web（3318）。Codex CLI 只用于给该隔离 HOME 建立认证；真实对话不是 CLI 直接聊天，而是经由 Canvas Agent 内置聊天面板所使用的会话/发送 API：
- POST /agent/codex/threads/new
- POST /agent/codex/turn

对应前端发送实现位于 infinite-canvas/web/src/components/agent/local-agent-panel.tsx。使用当前已连接浏览器 client，Agent health 显示 clients=1、hasCanvas=true，conversation sourceClientId 与当前 integer target 的 clientId 一致。对话事件回到同一 Canvas Agent 会话，不创建第二套聊天产品或 Agent 架构。

## 2. Runtime 与模型

- DCR：kshell@live.cn，Eric 在线。
- Canvas Web：3318；Canvas Agent：17475；HTTP health 200。
- Codex CLI：0.171.0；隔离 HOME 登录成功。
- /agent/codex/models 返回 10 个模型；本轮使用 gpt-6.2-sol，reasoning effort medium。
- infinite-canvas 与 codex_apps 在 conversation bootstrap 中均为 ready。
- 正式服务 3000/17373/8190 未切换、未重启；没有生产配置修改。

## 3. 真实只读 Agent turn

通过内置聊天 API 建立新线程并发送一次明确的只读任务。要求只允许：
integer_workspace、integer_list_connections、canvas_read_confirmed（creative）、director_objects（仅 list/read）、director_professional（仅 snapshot）。

实际结果：
- Turn 01a22b5e-d89b-7772-a036-8e231064950a：completed，无错误。
- MCP 共 8 次；调用均来自 infinite-canvas，状态全部 completed。
- 实际工具序列：integer_workspace, integer_list_connections, canvas_read_confirmed, director_objects:list, director_professional:snapshot, director_objects:read, director_objects:read, director_objects:read。
- 禁止调用清单命中数：0。
- 没有调用 canvas_mutate_graph；没有 Director create/commit/reserve/revise/choice/prepare；没有审批、派发、租约、生成、GPU/H3 或其他 MCP 操作。

### Agent 实际读到的上下文

- 当前画布 C1，Story ST1，storageRevision=23；画布节点数 0，连线数 0。
- Director 对象：SC1/V1、S1/V2、S2/V3；合计 3 个。无 Entity、Segment、Take。
- SC1/V1 Plan 的核心动作：狐狸只跳过小溪一次并在对岸落地。S1 负责蓄力、起跳到腾空；S2 接续同一次动作并证明落地，不出现第二次起跳。
- director_professional snapshot：processes=0、tasks=0、attempts=0。

模型最终答复与上述真实数据一致。短引用 C/ST/SC/S/V 已作为模型的可读业务身份使用，不需要暴露长业务 UUID。

## 4. 会话保存与恢复读取

- 线程已出现在 Agent thread list（1 条，包含本轮线程）。
- GET /agent/codex/threads/01a22b5d-480f-7750-b229-05770b9a1ea5 成功，historyReady=true。
- 回读消息共 11 条，settledTurnIds 包含本轮 turn。
- 最终 health：codexBusy=false、conversation status ready。

因此线程列表持久化及历史读取/恢复投影通过。显式 POST .../resume 额外动作未执行：两次尝试均在调用到达 Eric 前被客户端安全检查拦截，review panel 未能创建；没有在设备上执行该动作。不能把它记为 POST resume PASS。

## 5. 未覆盖项与限制

1. 当前 C1/ST1 是 WAR-164 隔离样例，不是 WAR-44《等一下》I4c 真实故事；不能作为 I4d 真实故事验收。
2. 当前 C1 无 Canvas 节点，因此本轮没有实际选择 @ 节点引用。原 Agent 聊天面板及 @ 资源引用实现保留；不为本轮测试创建节点，以遵守只读授权。
3. 本轮验证的是 Agent 的整数上下文和 Director 只读工具，不代表真实 Gateway/provider 生成、插件生成、Take 真实媒体、审批或派发已恢复。
4. 历史读取成功，但显式 POST resume 未验；后续在正常 UI 线程切换/重开时仍应单独验证。
5. 未修改源代码、UI、服务配置；未重启服务；未执行 GPU/H3。

## 6. 证据

结构化证据：docs/validation/WAR-164/R5b-agent-evidence/r5b-agent-turn-evidence.json  
证据中的事件历史源 SHA256：563153709486edd7010a8854e7aebc1a597ea155d6cedc9825422807e9c1639c  
本报告由现场健康状态、Codex 模型目录、Canvas Agent thread/history API 和隔离 HOME 的 CodexEventHistory 共同生成。证据不包含 auth.json 或任何 token。

## 7. 下一步

进入 **R5c**：只读核验原 I4c《等一下》真实故事的整数 Director 投影与历史媒体。必须使用原 I4c 已验收基线的受保护独立副本；不得把当前狐狸样例、其他 P05 fixture 或 simulated Take 冒充真实故事/Take。保持原故事、TAKE01、原选择和冻结证据不变。仍不调用真实 GPU/H3、不执行修订、不做界面变更。完成 R5c 后再判断旧产品功能的最小必要恢复范围，最终才进入正常 Chrome 用户验收与正式服务受控切换。
