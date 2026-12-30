# WAR-169 · P5e-NG5 人工体验准备及 canonical 启动诊断

2026-12-03 / Eric。依据 D1/D3、NG4 权威报告，用户确认进入下一步。候选 war-169-native-generation-20261203 HEAD e7b4b0ffa19fefd86d71fcfa8ecdbc086a0483f7，无产品代码变更、未合并/部署。

## 正式 Web 启动故障定位

原 canvas-lab-web.service 已在 NG4 经授权停止，MainPID=0/inactive，NRestarts=1099。原 director.log 明确 EEXIST: file already exists, open human-acceptance-20261202/story/director-loop.lock；runtime.ts 353-356 采用 wx 排他标记，源码明确非正常退出故意保留，操作者确认旧 loop 停止后才移除，禁止超时抢占。现场 lock 为0字节、mtime 2026-12-03 16:23:29 +08，早于 Eric 本次 boot 21:33:54；未见旧 Director/host/launcher 进程，17380/3000 无监听，fuser 未见 owner。原 preview.log 保留上次成功启动记录；启动脚本先 Director 再 Web。故障为已确定的首个阻塞，并非已验证恢复成功。尚未清理原锁，未修改正式配置、服务定义、自启或原工作区；无权擅自正式部署。旧正式 receipt 亦因重启实例变化失效，新 CPU receipt 在 NG4 已验证。

## 隔离人工体验

使用 NG4 完成态 workspace 的独立副本、NG3 最终 CLI 构建的持久化副本及新实例 CPU receipt（仅改隔离 workspace 配置）。未复制 canonical 用户凭据，测试渠道为 NG4 synthetic fixture，不能用于真实线上验收。真实 candidate host 通过 user transient unit war169-ng5-preview.service 启动于 127.0.0.1:17379，PID92388，正式3000未被替换，未改变开机启动；不运行旧 Gateway/Agent。仅一套真实执行宿主，按 Hive 规则；本轮无模型 POST/生成/租约。UI 体验不要重复已有生成，若用户主动需要新样本仍走正常 Hive。入口 http://127.0.0.1:17379/canvas/WAR169-NG4-native-real （Eric 本地 Chromium 验证；Windows 转发尚未验证）。NG4 原证据工作区不作为可写体验区。

实际 /health ok protocol12；catalog executionAvailable true，image-qwen21:t2i 和 h3-fast-v1 均 ready。浏览器打开2个原生节点，两个参数面板可显示，原 H3 视频重开后播放至0.214621s（768x448，4.458333s）。第一次浏览器参数面板后直接找播放按钮超时，保留失败日志；复验先刷新/重新打开画布再点击播放通过，尚未证明选中状态的播放入口可用，不宣称修复产品。未重复生成。真实线上渠道、用户主观体验、工作流动态变更的人工确认待 canonical 阶段，NG3 已有模拟回归证据，不冒充实际线上调用。

证据目录 war-169-v1-isolation-20261202/evidence/P5e-NG5-human-preview-20261203/，SHA256SUMS SHA256 4e3fbe3a9bc6bf3778f4900ee5d56dc20a85e42939d137be6784c7d0ae9d5b24，校验通过；保留原浏览器失败/复验日志、参数截图、播放截图、health、catalog、closing。23:02:02 +08 预览 active，正式 Web/旧Agent/Gateway inactive，SIWC active；Comfy queue idle，Hive eligible/leases空，7条 journal 全部 released。

## 下一门

用户在隔离入口检查原生参数/参考图/媒体。如同意正式恢复与部署，先关闭临时 preview 并核查无 lease/任务及唯一执行权；复核旧 Director 停止后将残留 lock 改名留证，必要时只恢复现有启动机制，正式配置采用当前实例有效 receipt、候选代码和持久化 UI，保留 canonical 原 workspace/线上配置与原 Director 数据；实际 health、Caddy 同源 canvas.localhost、原画布与 Director/登录/模型列表验证，旧独立 Gateway/Agent 仍停止。Hive helper 旧8190/17373健康检查仅按现状最小整改。正式切换、合并及旧入口清理需明确确认；不重生成、不扩大模型与历史数据迁移。
