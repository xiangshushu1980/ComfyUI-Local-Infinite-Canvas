# WAR-169 P6e · 正式版本统一准备检查点
## 已完成
- 固定候选 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，main d7213856e2c629769d042c7d01cc6cd39e2137f4，可 fast-forward；两个工作树clean，未合并。P6d无须吸收上游。
- 独立正式候选发行已构建并保留于 /home/sean/.local/share/canvas-lab/releases/unified-f10f254-war169，392个文件hash通过、从该发行启动器10/10，使用独立临时测试数据/端口，无正式启动或真实推理。
- 新runtime目录 ~/.local/share/canvas-lab/runtime 不存在，磁盘余量约647GiB；Node/ffmpeg/ffprobe现有绝对路径可用。现行Web PID19456 / SIWC PID427 / Caller PID318914 active，Web health OK；不声称业务任务已全部终态。
- 11个新版仓库工作树：原C4 10个tracked修改（205/21），WAR-179 4个tracked修改，绝对保留；其余tracked clean不表示无独有未跟踪资料。旧仓库、历史实验数据、全部refs及旧发行保留，不清理。正式Web及SIWC unit基础/覆盖文件仍有旧路径，需在授权切换时消除；独立Caller等不改。
## 待授权切换（按C5b报告执行）
1. 重新核对用户任务/资源终态、候选sha及392文件hash、目标不存在、5个story registry当前值和scope hash，任何变化先停靠。确认没有真实任务在运行；只停SIWC和Web/Director，不停止外部Caller/Hive/Strata或其他任务。
2. 停写后备份完整旧RUN_ROOT及原unit/drop-in/config，权限0700/0600，记录逐文件sha、SQLite quick_check/外键/绑定和逻辑快照，确认所有服务/锁已退出；原始root保留，不动登录state。仅复制workspace、registry、story、stories、deny-runner.py到新runtime；核验副本字节及数据库，随后仅重定位registry authorityRoot、scope runner script（当前5+5，重新核对），保持其余内容不变。
3. 新独立工作流设置建议 ~/.config/canvas-lab/native/local-workflows-war169.json（不覆盖原设置）；workspace指向新根/workspace，workflowDirectory指向固定发行/comfyui-gateway/workflows，sourceDirectory/instance/receiptRunId原样。Web新配置明确CANVAS_NATIVE_MODE=real、CANVAS_NODE_BIN、RUN_ROOT、CANVAS_LOG_ROOT、CANVAS_WEB_PORT=3000、CANVAS_DIRECTOR_PORT=17380、CANVAS_WEB_ORIGIN=http://canvas.localhost、CANVAS_RUNTIME_HOME=/home/sean、CANVAS_WORKFLOW_SETTINGS及FFMPEG_BIN/FFPROBE_BIN；保留systemd现有PartOf/After/Restart/Timeout。SIWC切到固定发行scripts/canvas-siwc/login.mjs，保留原17390/17392/17393、dependency root、WS mode、affinity、UMask和state；去除旧基础unit及drop-in引用，保留目标关联。配置具体值及权限以C5a原生README与现行unit为准。
4. daemon-reload后先启动Web，health和存储/绑定核对后启动SIWC；仅检查已有登录状态、画布读写与资源准入状态，无真实GPU或模型测试。验证通过后本地main fast-forward到f10f254；不push、不创建远端。正式写入开始前保留回滚窗口；一旦发生真实写入不自动恢复旧数据，先保全新根并停靠。
5. 失败时停止新服务并恢复旧unit/drop-in/config和旧发行/旧根，按既有顺序启动；main若已变动不自动重写历史。成功后另开P6e清理审计：核对每个工作树独有资产和保留refs，旧C4/R5b、WAR-179 WIP及研究成果不删除。正式清理及不可逆删除另行批准。
## 结论
P6e准备通过；尚未真实迁移模拟、停写备份、合并、部署、登录状态切换或清理。用户需明确批准正式切换，届时先执行任务终态核验。私有远端未指定，官方upstream禁止写入。无需新增旧Director整改。
证据：evidence/p6e-preflight-20261213-yXXHjo/SHA256SUMS，SHA256 6e6f46706f1d073125b3f6fa6b51a87c205d38bae4b9794c6bae5dd18074791a。
