# WAR-189 Previs · P2 · 能力、成本与实验设计
2026-12-13。P2 方案研究完成，尚未冻结 P3 或开始 P4。继承用户决定：Blender only；最低必要表现精度、最高拍摄意图忠实度；当前对话（用户指定 Sol M）直接驱动建立基础，后续 Astra M 探索上限、本地 Qwen4 足额尝试。研究独立于 D2d 主线，B00 文字审阅结束后共同验证；本轮不运行 Blender/LLM/GPU，不安装或修改正式代码。
权威前序同目录 r6a-2-d2d-previs-p0-p1-audit、p1a-scenario、p1b-blockout、p1c-camera、p1d-playblast、p1c-template-discussion（均 -20261213.md）；本轮 SHA 复核一致。

## 1 最小组合及分层
优先 Scenario Blockout bx_blockout/bx_kits（MIT，实施前锁提交/核验许可证、安全及依赖）；jointed 或更低精度代理，关键姿态/路径/朝向；直接 native Camera location/target/lens/keyframes，Scenario place_camera 初始求解/rail 或现有 AutoCam 复杂轨迹按需；同空间连续时间线 camera markers；跨场/非线性/转场才调用现有 VSE compile_animatic；MCP look solid + Workbench MP4 + 按需 camera cut/framing/motion QC。若单个 helper 兼容失败，局部 native bpy 替代（仍通过 MCP），不整套重写，不建设新中间 Schema、NLE、资产系统、Canvas 集成或动作制作系统。Scenario 5.3兼容性、幂等、速度未验；不调用云端服务。
预演执行不选择导演叙事手法；只忠实执行拍摄本，缺失尺寸、位置和参数记为可替换假设，不新增镜头、改变节奏或自动纠正艺术设计。

## 2 当前对话直接驱动可行路径（静态证据）
当前 functions 可用工具清单无直接 Blender tool；Eric DCR 可达。实际 config.toml blender enabled=true，command=/usr/bin/python3，args=/home/sean/projects/3d/scripts/blender-mcp/pool_server.py。3d AGENTS.md 强制 connected Blender MCP-only，不允许直接启动/搜索/回退 Blender executable。历史 canvas-lab/docs/validation/WAR-96/experiment-015-mesh-camera-blocking/run_mcp.py 是已有 stdio_client→ClientSession→list_tools→get_scene_info→execute_blender_code 的实证脚本；其旧断言 enabled=false 与现状不符，不能直接照跑。可在获准后使用最小确定性 MCP client/已有环境，当前 Chat 提供操作代码，非另起 Codex 推理；这不是权限绕过，且不改变配置或启动独立 Blender CLI。必须先验证资源准入、pool 隔离身份、实际 tool schemas/返回、超时、文件路径、视觉图片回传及释放；当前只证明静态候选。pool lease 随进程生命周期，结束可能关闭实例；若跨轮调用，应先确定可保存/重开同一工作副本或可靠会话生命周期，不能依赖未保存 GUI；不启动后台 Agent 或占用用户已有会话。如 MCP 不可用则停止并报告。所有测试产物放独立研究目录，不覆盖现有工作。

## 3 P4 候选实验（待P3确认，不是正式拍摄本）
独立 E01，12秒/24fps/640x360（288帧），两人 A/B、一扇门、一桌两椅、同一房间；空间尺度由 fixture 固定，人物颜色区分。例：A 入门行走至桌边停下，B 在桌旁注视 A，A 转头/坐下；不演微表情。冻结一份简单拍摄本、空间尺寸、动作 beat 与审阅要求，三镜同一动作时间轴：SH01 帧1–96（4秒）固定全景交代空间；SH02 97–192（4秒）中景轻推、A停下转头/开始坐；SH03 193–288（4秒）反应或双人中景、动作延续并留停顿。具体 A/B朝向、精确 beat、视线、camera side 与运动幅度由 P3 冻结，避免 P2 假设冒充用户决定。一次镜头修改：仅 SH02 推进幅度减半，不改时长、切点、表演、其他机位；第二次切点小改可选，必须声明受影响区间。
E01a 先用当前 Chat/简化代理建立可编辑 v1，记录关键帧联系表与完整 MP4、重开检查；E01b 仅局部修改 v2，比较非目标镜头/角色/道具状态；E01c 如存在审阅盲点再选择一个动作增强（同机位、节奏、空间，不能把额外表演误认为导演改善），不默认完整 UAL 对照。初次对照不同时测试所有引擎/代理/相机组合。若工具选择影响执行质量或成本才用同段 native bpy 复验。P4 实测是否采用 Scenario/AutoCam、具体 fixture、GPU/运行授权在 P3 决定。
第二阶段模型：基线工具稳定后，Astra M 相同任务/独立起始文件 + 可选陌生更复杂段落探索上限；Qwen4 在相同冻结输入/工具/证据条件下充分执行，不用先前文本低分限制其额度。为公平对照保留一次固定输入，后续足额迭代单独记录；不强制所有模型相同 token cap。当前 Chat 的建立过程有既有上下文，不能与纯净独立模型单次结果直接排名，正式横比需要另设同环境 Sol baseline（用户允许后）。Qwen 本地文本模型和图形任务互斥，先验证资源策略和工具循环，必要时分阶段推理/执行，禁止默认同时驻留 GPU；记录卸载/重载成本与视觉是否由 Chat 辅助（不可将辅助当独立视觉能力）。

## 4 结果判定：三个独立维度
F 忠实度硬检查：镜头数/顺序/切点/帧率/时长、空间关系、人物关键位置和动作节点/朝向、镜头类型及运动方向、指定焦距/构图约束、未请求变更；每项 PASS/FAIL/NOT_SIMULATED/NOT_SPECIFIED 并带拍摄本原句/帧号。明确规定的要素漏掉是执行问题，不能用审阅质量抵消。检查逐帧切点及媒体探测；帧采样不能证明所有帧无碰撞；主观构图由实际画面确认，特写不强制完整人物入画。
R 审阅收益：先只读冻结文字独立记录可疑问题，再看同一白模补充，标出新增/确认/撤回；每条证据归类 D=导演方案问题、E=执行偏差、A=执行假设、U=无法由白模判定（表情/精细接触/音效等）。用户共同判断真正有价值的 D 项，保留误判/重复；不按发现数量奖励挑错、不强迫虚构问题。文本与画面有学习/顺序效应，首次仅配对探索而非盲测结论。
C 经济性：同一可审阅合格结果的实际墙钟时长、首次与增量、输出视频时长、模型 usage、调用/重试/人工轮次、资源占用。若失败纳入成本，不把不可见数据记零。F 合格后才比较成本；不预设某模型胜出，不以图像精细程度评分。

## 5 计量与停止条件
分阶段记录 t0 任务接收、t1 MCP/资源可用、t2建场完成、t3动作完成、t4相机/切点完成、t5首轮观察及必要修复完成、t6渲染完成、t7编码/传输/验证完成、t8用户可审阅；记录 revise start/end、修改范围与失败。串行阶段耗时可求和；若重叠报告真实墙钟，不重复累计模型等待/工具时长。首次加载、MCP 启停、场景重开、资源排队单列。Render factor=render seconds/video seconds；合格分钟成本=总实际生成时间/合格视频分钟；局部修改耗时和整段生成耗时分别报告。不将视频长度当生成耗时、不将 WAR-116 GS 74.18s 直接外推白模。
建议软观察线（P3 可调整，并非硬限或承诺）：12秒基线首次15分钟、单镜修订2分钟、视频输出60秒；超过先定位瓶颈、继续必要尝试，不因阈值掩盖失败；Qwen 足额探索单独记录。媒体 24fps 完整288帧，帧范围 inclusive 1–288；不降帧率来偷改节奏。30–120秒目标仅做按实测不同场景数/帧数的情景外推，非性能承诺。
当前 Chat 无可读精确输入/输出/推理 token 或5H归因遥测：NA，记录工具调用数、输入脚本/输出文本大小、实际可观测时长、人工轮次；不能用字符数冒充 token。模型独立运行获取 raw usage（input/uncached/cached/output/reasoning；reasoning 若已包含在 output 不重复计费），保留实际 model ID、档位、版本、资源等待、失败。复用 WAR-185 economics-20261212 台账惯例，云 API 等效仅按当时核实费率乘实际 usage，非 Plus/Codex 实际账单；订阅差额仅独占前后可得时归因。Qwen 电耗需功率随时间采样；GPU 快照不等于电耗，未测 NA；本地不等于零成本。WAR185 的文本测试成绩/费用不迁移为 Blender 执行成本。
停止：隔离身份不明、资源不足、MCP失联、源文件写入风险则停止；技术异常先记录再有目的修复，禁止无上限自动重试。F达标并形成一次可审阅视频与一次局部修改即完成初始能力试验，不继续美化。若 E01不能表达某表演，先标未模拟，再判断是否值得增强；不因效果精细而无限扩展。P3 确认后才开展 P4。无本轮新 Blender 执行或成本实测。

