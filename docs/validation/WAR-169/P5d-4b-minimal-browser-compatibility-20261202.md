# WAR-169 · P5d-4b 最小产品兼容与真实浏览器验证（2026-12-02）

自动化限定 PASS，人工界面验收待执行。候选 8525971c548a9da0d1d1511a23265e63864be492，父 a199d1836fa42baf29493e41c431928b4d020d8b。严格遵守 P5d-4 兼容范围修正，不另做业务开发。

- 自主插件只新增 operator.tsx、views.tsx 最小接线。复用现有只读侧栏与已验服务接口，提供 Plan 仅保存修订、已有修订策略、Gate 审阅/决定、Take 播放/审阅/选择、已有任务暂停/未发送取消。owner/reviewer 令牌仅驻留界面内存，不进入 Agent 工具或插件持久配置。Gate 使用兼容 JSON 输入，不是最终业务交互。没有重写通用画布、旧编辑器或聊天。插件构建及类型检查 PASS。
- 实际官方 CLI dist 启动 17379，Director 17380；独立复制 P5a 测试工作区和原官方 3D 导演台，创建新的专业模式隔离 Story，使用 inert runner、无 nativeH3/cameraCPU/Codex。bwrap 只读宿主、独立 network namespace、独立 HOME、隔离可写目录，Chromium 禁 GPU 且浏览器请求仅允许两个本地 origin。通过官方插件上传界面实际安装并启用 Gateway 与 AI Director，原有官方 3D 导演台同时存在。官方原生 Agent 和聊天面板正常显示。隔离插件安装页面尝试读取外部 registry 被禁网拒绝，不影响本地安装。
- 真实浏览器设置页保存 Director 只读连接，打开 AI Director 侧栏，ST01/SC01 真实绑定成功；官方服务 /api/tools/list 发现三个自主只读工具，/api/tools 真实跨浏览器调用 list 成功；不执行真实模型对话。真实 UI 打开已有 Plan 草稿、修改 S02 视觉描述、owner 仅保存，服务端持久化 R3→R4、S02.V2→S02.V3、S01 不变，页面真实版本标签与服务一致、hold 保持、Attempt=0。首次浏览器修订已成功但误断言 V2 标签（实际 Plan 标签为 R3），按真实身份重验 PASS。截图与日志已保存，未宣称人类视觉验收。
- Gateway 本轮仅安装/启用共存；复用 P5b 独立真实 CPU 工作流已验成果，不重复租约或推理。Gate/Take 等沿用 P5d-4a 的服务测试，本步未逐个浏览器交互验证；有效任务暂停/取消仍未验证。当前是最小兼容入口，不是完整 I4e 创作闭环；真实专业 runner、相机通用化及 Native H3 实际生成仍未接入/验收。无真实模型/GPU/Hive 请求，无正式切换。
- 正式根/I4e HEAD/status/tracked/staged diff、正式三服务状态/PID/启动时间及 Gateway 源码前后一致（本报告前）。两个隔离监听已退出、一次性测试凭据删除。独立测试数据保留；截图为隔离浏览器。不得把端口描述为当前仍运行或将正式 canvas.localhost 指向候选。

下一停点：P5d-4b 人工界面验收（必要时在 Eric 启动新的隔离验收实例并明确仅本地测试，不做真实模型/GPU）。随后 P5e 整体兼容收口（记录可用/未完成的明确边界），P6 正式切换须用户确认，回 WAR-159 继续 I4e。不要为了全面功能开发延长 WAR-169。

证据：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5d-4b/；SHA256SUMS SHA f149f992daa361eba8e9a0927affdb9a2c484c7830a9f51dbc9199757c277f10。含真实插件包、browser-install.cjs、browser-smoke.cjs、run-smoke.sh、日志、截图及保护指纹。
