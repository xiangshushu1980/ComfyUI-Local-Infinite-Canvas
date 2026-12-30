# WAR-169 P5b-3b2R 运行中故障接续与真实能力前置（2026-12-02）

## 结论

**P5b-3b2R 隔离故障恢复门 PASS，P5b-3 整体仍未签。** 保持方案 A，复用 Hive 原租约及真实 service/run owner，不创建第二资源仲裁。真实 scoped cancel、free 和实际执行图谱契约仍须专项完成；不申请真实租约、不执行真实模型/GPU、不启用候选生产入口、不切换正式环境。

- 前一候选 cdf28d608b2846b71324bcd12446c55527c7137d；本阶段独立 commit fba09079ecb595d1cbbfbfaf61fc7aa79f5ba902，4 文件 366+/6-。未跟踪的 plugin/node_modules 保留不入提交。
- 独立 Eric Codex Sol Medium 两次只读审阅：r1 P1 瞬时 lookup/heartbeat/终态复核失败中断续租，P2 acquire 前崩溃永久锁定；针对性整改后 r2 静态复审 PASS，无该专项剩余阻塞。r2 后仅补一项 lost acquire 测试并校正预意图 fixture，无生产源码改动。

## 实施与证据

- standalone 持同一内核 flock，先读取账本和恢复原租约，再初始化 Gateway/HTTP 准入。恢复期间禁止新的 acquire/submit/cancel/replay。仅确证原有效租约 ID、owner、gpu:0 与原 instance 后才续租；过期、外来 owner/实例或不存在拒绝，不伪造新租约。
- 仅严格 pre-acquire-intent 持久状态可直接结账；未知 acquire 响应先匹配唯一原 owner 租约。queue/history 需精确 clientId、graph SHA、promptId；未知/歧义/外来队列保持原租约与准入阻断。终态再读取证据、两次空队列、释放并核对 occupancy。瞬时查询/心跳/DELETE/终态复核错误继续原租约恢复，刷新 journal 而非覆盖新回执。
- 恢复只负责资源归属和原执行终态；不重跑 workflow、不恢复旧 HTTP 响应或媒体回写。原租约失效后仍在执行时不能凭 TTL 判断已结束；需人工/既有资源管理路径处理。若宿主长时间宕机或连续续租不可用，不能保证租约不失效。未知执行可能保持阻断直到出现确证，需运维干预；不做通用高可用。
- 最终定向综合 66/66（18 故障恢复 + 原 48 共享门/HTTP/standalone/安全），运行于原 bwrap 隔离环境，仅 fake/loopback，无真实 GPU/租约。实际 SIGKILL 子进程验证 kernel flock 转移、同原租约续期、一次 acquire/submit/release；使用真实 startup recovery helper + mock provider，并非正式服务启动。专项 r1 10/10，独立整改后 r2 17/17，最终增加 lost acquire，66/66 全通过。保留原始日志。
- 正式根 d6b6731e44b21260885160bd9e6825a7ed274143、I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37；正式三服务 PID 432/430/431、启动时间不变，均 active。现有 Gateway systemd Restart=on-failure、RestartUSec=5s 只读核实；本阶段未改服务配置。原 Gateway 和 P5b-0 冻结副本各 1655/1655 SHA 一致。ComfyUI 相关四源码文件 SHA 核对通过。

## 真实能力前置（源码验证，不签实际运行能力）

Eric ComfyUI HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7；server.py/execution.py/comfy_execution/jobs.py/app/node_replace_manager.py 原文件哈希另存。通过 Python stdlib AST 提取本地真实纯函数和 interrupt_if_running 方法（fake queue/lock/nodes），隔离验证四项：仅原运行 prompt 可 interrupt；旧快照不会取消后续任务；pending→running 竞争窗口可定向取消；客户端 canonical UUID 被原样接受。无重型模块导入或实际服务请求。

1. 当前本地源码有原子 POST /api/jobs/{job_id}/cancel；旧 /interrupt 检查与全局 flag 不原子。真实 scoped cancel 必须改用该入口并与确切实例/版本绑定；pending 删除未必形成 durable history，布尔 ACK 不是终态，不应自动释放。真实取消仍默认禁用。
2. /prompt 先 trigger_on_prompt、node_replace_manager.apply_replacements、validate_prompt（输入类型转换）再 put queue。因此提交 graph 与实际 history graph 的 SHA 可能不同。现有严格比较不会误放行，但可能让有效任务无法结账。建议下一阶段采用预分配 canonical promptId + 唯一 clientId + 原提交 SHA 的 receipt 元数据绑定，另存实际受理 graph SHA，明确原始/归一化图谱差异；需要证明实际后端回显契约，不把任意变更的图视为同图。暂未放宽现有比较。
3. /free 只是设置异步 flags，HTTP 成功无实际卸载完成证据；仍禁用真实 free，不做自动 OOM 重试或共享运维写入。
4. 资源历史异常已定位：H3 refresh fixture 依赖旧 remote index，现独立维护 loadIndex 强制 local authoritative，旧测试前提失效；尚需保持当前目录/VDN 可用性的独立 fixture（不重启真实服务）。Qwen PE 旧 alias test 断言 TE_Qwen_Image_2_1_Prompt_Enhancer 主模型/mmproj，当前真实模板为 CLIPLoader.clip_name + QwenImage21_T2I/I2I；隔离独立双模式 alias 检查 PASS。旧测试未删除。资源数量 73→76 对应 PE node + T2I/I2I 权重 3 项；PE 本地节点随包 MIT (Benji) LICENSE 已读取，节点缺单独来源 SHA 且旧索引 autoInstall=true，实际安装入口已拒绝。五原缺件保持记录；模型许可、payload 物化及目录契约仍需明确，未下载或安装。

## 接续

P5b-3b3：以本阶段实际源码前置发现为依据，完成实际 API 契约的最小隔离整改与测试：可证明的请求/实际图谱身份、原子 scoped cancel（未证终态保持拒绝）、free 禁用边界；处理当前目录/PE fixture 与源 pin/许可，不放宽不相干测试。保持原 H3 Native 路径、官方宿主与正式服务。通过后真实能力验证需要单独授权；不以 mock 代替真实执行，不未经授权启用 lease/GPU/正式切换。P5b-3 整体通过才进入 P5c。方案 A 不再重新选择。

证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b2R
evidence.sha256：1bdb582603c04109c53d112b2e93dbc370d5c9adb750f342aaf44ff4c28afc47
