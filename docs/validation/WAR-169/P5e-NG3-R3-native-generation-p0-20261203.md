# WAR-169 · P5e-NG3-R3 原生生成 P0 收口

2026-12-03 / Eric / 隔离工作树 `war-169-native-generation-20261203`。
输入 HEAD `4c1e05c7c4f29fafa2a580f3741c62e925a0e101`，冻结提交 `e7b4b0ffa19fefd86d71fcfa8ecdbc086a0483f7`，未合并、未部署。预存未跟踪插件 node_modules 链接不纳入提交。
依据 NG-D1、NG-D3 审核补充（冲突以 D3 为准）、NG3-R2 权威报告。R2 SHA256 ccf31a09c6fa0841fd3d72936dcb362b18ae3f4d5abff0fe93a630f34665dc89；R2 证据 manifest SHA256 de7a566b56292b26bb7d0fe28274631db0513759cdfd93b9a0abd3dfe4563ad9。

## 验收

NG3 D3 P0 整门 PASS（隔离浏览器 mock + R1/R2 已通过证据），不是 NG4 真实模型验收或正式部署。
- 纯 Web：独立浏览器 DB、真实 Web 构建，持久化本地 image/video selection 与残留线上配置。实际点击生成，明确提示本地执行不可用，选择未丢失，不产生任务，不发送本地或云模型请求；外部路由拦截。
- Create 图片/视频/Agent 选择器、Canvas Agent 模型选择器仅线上配置，不出现本地工作流；实际插件 SDK listModels 同样隔离，显式传入本地 ID 被拒绝，无模型请求。channels PUT 0、SIWC 配置前后相同。
- 图片局部修改及多角度入口：真实 UI 点击拒绝本地选项，无新增节点、无额外 local/cloud 请求；修复两个 dialog 将包装后的 ModelExecutionError.cause 具体消息显示给用户，要求主动切换线上模型。其余错误保留原处理；不改变执行路由。
- 真 SDK 插件订阅 result.applied：图片/视频各恰好一次，projectId/kind/nodeIds/taskId 一致，刷新后不重放。mock 图像 e2cdc4ca-50d9-4c92-97d4-f01d036f45ac，视频 23164cd1-32f1-4a24-bc76-fd75787f660a（非真实生成）。
- 最终 focused-r4：2 PASS/0 fail，12.948s；CLI/Web 隔离构建分别 13.30s/13.83s，exit 0；关键回归 222 PASS/0 fail；tsc Workbench 23/Server 1 既有诊断仍保留，非全仓类型通过。git diff --check PASS。
- R2 已通过的长等待 63044ms、完整套件 79.915s、任务恢复/提交绑定/线上兼容/离线与跨项目隔离/删槽/素材双 key 等直接复用，不重复长等待、恢复及全浏览器套件。

## 证据与复现

`war-169-v1-isolation-20261202/evidence/P5e-NG3-R3-20261203/`；SHA256SUMS SHA256 8f0692fbba9a759e813287d3ccde6d9e9d557d9a2fac971787aaab2ee6d98330，manifest 校验通过。保留早期定位失败日志；最终以 focused-r4.log、regression.log、cli-build/web-build.log 及对应 exit 为准。复用 R2 synthetic video（非推理），SHA 见 video-fixture.sha256。运行 native-generation.browser.test.ts 时 WAR169_NG3_FOCUS=1，WAR169_UI_DIR/WEB_UI_DIR 指向 artifact-dir.txt 中 cli-final/web-final；WAR169_NG3_VIDEO 指向上述合成视频；Playwright/Chromium 同 R2。未更改生产服务、画布、journal 或租约。

## NG4 进入条件与停靠

22:36:19 +08:00，正式 Web 仍 activating/auto-restart，MainPID=0、NRestarts=995，间歇瞬时 active 但随后退出；3000/17373/8190 无监听，Agent/Gateway inactive；未观察到 standalone.lock 持有者。启动失败根因未证实。Hive 22:34 inspect eligible（snapshot-only），ComfyUI 健康、4090 gpu:0，occupancy 空，22:36 queue running/pending 各 0；尚无本任务 lease。
正式服务仍反复尝试启动，不能因暂时无锁就抢占其执行权，不能另起竞争生产 journal 的执行器。用户要求此类切换停靠讨论。NG4 当前仅只读 preflight，Qwen 2.1 和 H3 PDD8 真实生成均未执行；不得标 PASS。建议经用户明确确认后，临时停止正式 Web 的重启循环（不改 unit 或开机设置），核清实际共享 journal、旧任务和当前实例身份、唯一 owner 后，使用隔离候选和 Hive 租约逐次执行一次 Qwen + 一次 H3；记录实际回填和 lease 释放，停隔离 executor；正式服务恢复/部署另按实际状态和授权处置。不得绕过 Hive 或将异常现场视为隐含切换授权。
