# WAR-189 Previs · P7-1c-1 实际优化消费审计与执行策略
2026-12-14。实验整改，不修改正式 Skill/Canvas/导演主线。依据 3d/docs/previs-review-guide.md、P6-1 closure/P6-2a、P7-1b retry 原生记录和实际脚本；用户要求先排除测试流程重大问题，再正式制作。
## 实测与修正
P7-1b retry 完成，真实墙钟 13m55s；两版 6s/144f/640×360，主+子 Luna M。原生累计 input 6174920/cache 6038272/uncached 136648/output 45548（仅有明确父链的主子；Guardian 未单列；非 quota）。主36 shell、11 MCP。真实子线程与使用模型、用量已独立核对。Scenario B.make_scene/lock_format/box/proxy_figure/smooth_keys/bind_cuts 与文件路径+SHA执行生效；原生渲染/编码、自主视觉发现遮挡并修订生效。刚体箱子/人物代理由局部 keyframes 自编；未调用 author_transform_motion 或 camera_framing_qc/camera_cut_qc，适用时优先现有入口；骨骼 animation_qc 不适用于本次无骨架代理；P6-2b geometry_query 仅适合经确认的盒体大量数据，本例直接小范围测量合理，不为使用率强制调用。P6-2b 未证明真实Token收益。主Agent反复读自身日志（约47k字符单次），环境、权限、路径、工作区和格式探测、强制委派等均增开销；模型能力疑点未做同条件隔离。
## 对应策略
1. 已知环境由 host 提供短收据：Linux 原生路径、既有 MCP、--approve-for-me 自带 workspace-write 与明确stdin、先建输出目录、MCP保护原场景且校验copy，operator set用list序列化，Workbench PNG→host FFmpeg。任务开始时实际确认状态，不将静态事实当新鲜资源许可。
2. 默认单主Agent处理简单任务；独立专业疑问或可分离实质工作才委派。保留Astra M规划/审阅、Sol M执行的正式候选按需路由，不把此次Luna预演固化为全局模型策略。制作Agent只做意图、专业参数、局部创作与视觉审阅；保持必要动作、实际画面、修订与交付质量。
3. 复用既有工具按适用域选择。提供确切入口而非长规则/全量工具源，文件路径+哈希、短摘要；机械检查及用量采集由host完成。摄影机投影不能证明遮挡、叙事或美学；既有五条专业审阅知识保持。禁止读取上轮制作答案以免污染重复验证。
4. 不新增常驻服务/复杂Schema/调度器/正式Skill。使用已有审计器与一次性轻量宿主用量收据脚本。Noah系统Python和现有MCP venv均缺Pillow，独立实验venv安装pillow==13.0.0，不改全局环境。
## 本轮实际验收
Noah /data/workspace/war189-previs-p7-20261214/efficiency-p7-1c/：既有render_sequence_audit对V2全部144PNG完全解码、尺寸及哈希审计，0.58s，pass_with_limits；无缺帧/损坏/尺寸不符。usage收据程序对原生主子会话实际运行，0.03s，完整复现上述累计值，父子显式关系，Guardian和未关联线程不计；并未启动模型或Blender。短交接单 next-run-handoff.md；收据脚本 collect-usage.py；环境requirements.txt；本地审计manifest/report及原始用量收据留档。收据包SHA256 126f87af5d0528d9f4463f1ecfd4ec1830f4a8d9e18bd78a39a9810f6b72a1af，Eric副本位于3d/.production-runs/war189-previs-p7-20261214/efficiency-p7-1c/（历史实验工作区，不部署）。
## 下一检查点
P7-1c-2 同一6秒输入、Luna M、同质量标准、独立输出，实际预检、按需委派，外部核验收据；目标5–10min、硬15min；对比13m55s及非缓存输入136648+输出45548，5H实际变化需查询前后且共享并发不可归因。此测试同时变更多个流程因素，不能归因模型单变量，未证明Token降低。仍显著低效/工具选择有问题再讨论同条件Sol M对照（未启动）。P7-2须测试无重大问题且正式WAR-193样本冻结后才运行。最终视频尚未经Chat独立观看，不宣称专业质量验收通过。
