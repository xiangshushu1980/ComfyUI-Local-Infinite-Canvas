# WAR-169 P5b-1b · Gateway 插件配置接入检查点（2026-12-02）

**结论：首个配置接入检查点限定 PASS，P5b-1b 尚未整体收口，不进入 P5b-2。**

## 依据和版本

- Eric 正式根 `/home/sean/projects/canvas-lab`；P4b 方案 SHA256 `3277d969ab1a81531619c7193a87888f9ae125723d4109ba5dce004512dd7c44`；P5b-1a 权威报告 SHA256 `c657365e88275db6f366bf17b1da5c969c4eb9be947c2315923847ef602ec5ec`。
- 隔离 v1 工作树 `/home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202`；上游基线 `a848b4694c81409992bff6950a188a8c97ec6e1b`，测试整改父提交 `2ab48fd42e0c758e049c001af1fbec7a7cdcee65`；本次本地提交 `ab11e3ccef38289d63ba0c6ee4a51877a342f66d`，16 文件、320 行新增，未 push。新增插件 `plugins/canvas-lab-gateway`，未修改宿主运行时代码。锁文件仅增加模板同版本依赖 importer；借用已安装模板依赖的本地 node_modules 符号链接（未提交），未安装新依赖，未证明全新 frozen 安装。
- ISO=`/home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202`；证据 `evidence/P5b-1b/`，清单 SHA256 `39be74368196e0b4332247da6c9e142c93db5fb892530182ac0ff1e5ea606a79`；最终包 `r5/canvas-plugin-canvas-lab-gateway-0.1.0.tgz` 45248 bytes，SHA256 `e7be7c1cfdcbc6e8b5abfd7b1a34f6634deb97e6ff26e4cc0063def3b91a0dd2`。

## 实现

官方 SDK v3 definePlugin/contribute：settings、canvasSideTabs、nodes。连接设置显式配置本地 HTTP origin，默认不连接；SDK storage 保存地址；独立 typed client 沿用原 Gateway 目录、schema、models、LoRA、自由工作流 sources/list/import/sync API，无生成方法。侧栏显示可用性及变体、可见模型、自由工作流绑定概要和诊断。节点依真实 schema 显示动态参数、模型、变体、家族 LoRA，使用 SDK metadata 事务保存，显式 await canvas.flush 后确认持久化。当前 LoRA 只保存文件名。自由工作流仅目录导入与同步，尚未提供其节点绑定。未实现任务派发、进度、预览、取消或结果回写。

## 实测

- 独立 bwrap 网络与设备边界；原 mock 18188、Gateway 18199、v1 CLI 17379 同命名空间；生产 3000/17373/8190/8188 不可达。V1、浏览器工具只读挂载。原 P5b-1a catalog 正例复用，全部 POST /prompt 被 mock 明确禁止。`connect-r2.log`：21 workflows，6 models，CORS GET 与 preflight 204 PASS。首次连接探针只挂 dist 导致依赖缺失，退出清理曾等待已退出子进程；确认后只停止该隔离进程，修正为只读工作树挂载及清理逻辑。
- Typecheck、官方 SDK bundle、离线 npm pack PASS（r5/typecheck.log、build.log、pack.log）；最终包按实际 CLI 插件安装路径上传并启用。浏览器 r1 Playwright 挂载缺失，r2 未进入连接 tab，r3 未展开侧栏；修正测试步骤。r4 配置成功但立即 reload 时节点未落盘；修复为显式 await SDK flush，并用稳定作品 URL 重开；原失败日志及 r4 包/截图保留。
- 最终 r5 实际浏览器，exit0，15.55s：SETTINGS_PASS（21/6）；SIDEBAR_IMPORT_SYNC_PASS（冻结 Z-Image graph 的 API JSON 导入201，修改源后 sync 200/changed，非法 JSON 禁用）；NODE_CONFIG_DISK_PASS（Z-Image FP8、提示词、参数及 LoRA 落盘）；RELOAD_PASS（重新打开恢复；非家族 LoRA 排除）；QWEN_H3_CONFIG_PASS（Qwen 四种变体可见、inpaint 和 Qwen LoRA 保存；H3 Ref2VA transition_step 和 H3 LoRA 可见）。UI_PASS、CONNECT_PASS；browser-errors.json=[]。浏览器 POST 仅自由工作流导入与同步；mock 请求日志 POST /prompt=0。未执行真实模型或 GPU 推理。
- `r5/project-saved.json`：作品 AfCEmXFv-osUm2kwogSpS，节点 canvas-lab-gateway:workflow-1796203795251-x710o，modelId img-zit-fp8，832x1216、batch1、steps10、cfg1、sampler euler、scheduler simple，LoRA Z-Image_fixture.safetensors。r5 截图、请求 JSON、复现脚本及全轮日志已保存。

## 保护核验

保存本报告前，正式根与旧 I4e 的 HEAD、status、diff SHA 前后一致；原 Gateway 与隔离副本各 1655/1655 文件 SHA 通过；三生产服务 MainPID、WorkingDirectory、ActiveState、启动时间均未变；HTTP 根探针 3000=200、17373=401、8190=404（仅表示原有 HTTP 监听响应，非完整业务健康验收）；无隔离端口残留监听。生产根仅本报告及 docs/README 导航新增/修改，不提交其既有脏改动。不切换正式服务，不启动 Codex，不申请 GPU 或模型执行。隔离源码本地提交、证据在 Eric 保存，未做异机备份。

## 下一停靠点

继续 P5b-1b（配置验收补齐）：H3 Frames 的实际 UI 配置；复用 P5b-1a 缺节点/模型/变体/VDN 反例验证 UI 禁用和诊断；自由工作流 UI JSON/错误绑定、节点绑定与保存重开；核对 LoRA strength/多项绑定、schema 输入验证和交互回归（纯 Web、主题、其他插件未证）。区分当前配置可用与生成可用，保持真实推理禁令。达到完整 P5b-1b 门后，再按授权进入 P5b-2 模拟任务生命周期，不提前连接真实 Gateway/ComfyUI/GPU。
