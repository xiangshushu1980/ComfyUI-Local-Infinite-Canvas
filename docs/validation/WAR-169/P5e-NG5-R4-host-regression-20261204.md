# WAR-169 · P5e-NG5-R4 本机回归与隔离预览更新

2026-12-04 00:05–00:11 +08，Eric。承接 R2/R3 Sol checkpoint，用户批准下一步；本轮使用 DCR 确定性执行，无额外 LLM、真实生成或正式部署。

## Git 落地
验证 bundle SHA256 00e88318bb0f5823e2bcc780ee981b4577d18b3d9b896dfe99a855c436491f2e，父链与 a3aabbe 一致；临时 index 对目标 tree 比对工作区零差异，唯一额外未跟踪项为既有插件 node_modules。仅 mixed reset 更新本地 ref/index，不覆写文件；实际 HEAD d813d2995932225ff35720a559605d7eabb348cb，R2 5a852ab7406385dbe673c4ec989d9552c5277c70，未合并或推送。

## R4 测试
正常 Eric shell loopback bind PASS；复用已冻结 CLI/Web 构建，mock 任务不访问真实执行器。Hive 34/34 PASS（Node22，1.73s）；Server 14 PASS、17 opt-in skip（Node24，16.33s）；native human feedback 浏览器 1/1 PASS（13.76s），NG3 focused CLI/Web 2/2 PASS（12.92s）。四项 exit0；本轮合计51 PASS。此前 Workbench223、Gateway14、Server mocks4、CLI/Web构建 PASS 有独立证据；不重复计数宣称全项目测试覆盖。浏览器覆盖切换节点保留环/采样数值、未知状态无百分比、状态陈旧、无重复提交、无需刷新回填、空/错误H3提示拒绝、六段可编辑及有序参考图、云路径隔离。未重跑完整NG3长等待及所有 opt-in 项。

## 隔离预览
预检：原 preview 5节点2连线，3历史task均completed，8 journal released，queue0/0，Hive无租约。仅停止原 war169-ng5-preview.service；systemd 等待 SIGTERM 45秒超时自动 SIGKILL（原服务退出异常，原因未进一步诊断）。随后同一原 workspace、新 CLI UI、新独立临时 unit war169-ng5-r4-preview.service（PID104816，端口17379）启动成功，正式 Web/Agent/Gateway 仍 inactive。原 workspace 全部25文件 SHA256 清单前后完全相同；未重复生成、未修改素材。
真实 /health ok protocol12；/api/models/local-workflow/status ComfyUI available，queue0/0，4090 global 16.3/24.0 GiB，allocator 0.02/0.03 GiB（不同统计口径）。只读 Chromium 打开 /canvas/WAR169-NG4-native-real，5节点及状态栏可见；首次播放超时，定位主动拦截 PUT scripts/state 与 POST canvas/state 引发保存提示；Escape 后原视频播放至0.218148s，768x448，duration4.458333s，READONLY_PREVIEW_PASS，原始失败日志保留。未做新的真实 GPU 进度样本；环及H3模板由mock验证，Qwen Edit尚未接入。最后queue0/0、leases空、journal 8 released。

证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG5-R4-host-regression-20261204/；SHA256SUMS SHA256 893f27c1a6088805127a235763021fc53afb07072c093f9e76f040f509037dde（校验成功）。含执行脚本、exit、日志、preview 截图、状态JSON、前后文件hash。
前置构建与实现证据：evidence/P5e-NG5-R2-R3-20261203/，manifest f52bcebe4ff8197b6a7f47d60e79c93c15c93bbc63c7ccbc9b366723c291c4f5。

结论：R4 自动化及隔离预览限定 PASS，进入用户体验验收；入口 http://127.0.0.1:17379/canvas/WAR169-NG4-native-real（Eric本机）。正式部署另需授权；R3 Qwen Edit角色绑定/完整mock未证，不能视为已实现。无须重新生成已有素材。
