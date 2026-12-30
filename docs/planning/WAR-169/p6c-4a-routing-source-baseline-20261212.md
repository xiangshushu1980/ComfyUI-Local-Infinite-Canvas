# WAR-169 · P6c-C4a · 通用模型路由来源核验及候选准备（2026-12-12）
状态：C4a 来源/隔离基线 PASS；下一 C4b registry/provider/candidates/SSE/failure；未移植源码、未启用模型执行、未合main或部署。

## 1 权威及边界
用户批准P6c分批方案，C3e已完成。main及新候选均 d7213856e2c629769d042c7d01cc6cd39e2137f4，tree babb2153ca3ab0a185da1bec0eb5a39626ba140d，clean。候选 /home/sean/projects/canvas-lab-worktrees/war-169-p6-c4-20261212，branch war-169-p6-c4-20261212；从main快照独立切出，复制现存离线node_modules（含包级依赖），tsx/typescript解析到候选内部。无安装、无生产启动。
只读WAR-169/179 Linear，p6b-3/4、C3e报告、WAR-179 README、现行架构与Final检查点；WAR-179 Linear正文仍较旧，现场HEAD b8379da592766207eb793daf601f4116f7e0ad4f、原R4/Final文档与既有审计优先。Final旧v2/v3未完成正式交付，不能以通用路由吸收为WAR-179结项。P6a 4/4 manifest、WAR-179六份原保护复制（5内存文件+Final文档）与现场/快照哈希6/6一致；原工作树仍原先脏状态。通用路由文件原本为已提交Git对象，并非那5份未提交内存复制；取固定commit并保存blob及patch哈希，不把未提交保护误称路由原件。

## 2 来源选择及实际差异
主来源4040b3f3c4de612ce8e47739cd89d6bb82dabb35（R3交互+R3-R1资源状态语义）。保存b1f90eb、39577c5、fd3daf5、f2cb56b、4040b3f、11ac830、e8c3fb7的完整commit identity/原始patch；29条source-selection.json条目列原commit、path、blob SHA、当前main文件SHA或不存在、分批scope。不是可直接套用的patch白名单。不得整合原分支或整文件覆盖director-text、host、UI及已有C2/C3资源模块。e8c3fb7新增frozenStageModelBinding和coordinator script Strata准入，排除；b8379da后续专业实验、旧Simple/TaskPack/schema/Coordinator及业务Skill排除。11ac830与b8379da的safeValidationDiagnostic函数993字节、SHA c891668b6ccfd677e0bee98cf3aa5b9e0e9090f4b5e6ec2b64fda9ad8564a55a一致，仅提取一次并测试脱敏，不能引入stage实验。
现行main的DirectorTextRuns仍只有Luna/Terra、SIWC路径；正式D7/脚本流程、归档/分叉/删除/stop等由现行代码保留。旧WAR179 host自动创建realStrataLifecycle/旧恢复/卸载方式不兼容C2激活及FIFO，严禁复活。现main已有createActivatedStrataResources、runtime contract/receipt、gate state/status/release/close；仅允许进程信任的显式注入与复用，不签发激活、不绕过新gate、不读生产私有数据到证据。没有激活接线时本地执行admitted=false，远程不受影响。正式入口与候选路由只在当前获授权角色文本交互开放Strata，原正式Process仍ChatGPT。当前健康GET字段白名单：model qwen4-35b-a3b-ud-iq4_xs、max_context 524288、loaded=false、images=true；旧registry vision=false是文本角色能力上限，不关闭实际视觉、不把images=true直接判不兼容；需证明文本请求/运行身份、模型/上下文/协议/effort合法，健康并非Hive准入。未知或漂移不fallback、不猜配置。旧模型名称及Medium仅沿用当前现行正式候选，不擅自更新选型。

## 3 执行分批（在此前C4批准范围内的实施安排）
C4b：独立纯shared registry、provider、candidates、strata SSE、failure；优先4040b3f对应模块及测试。现server依赖已有eventsource-parser与AI SDK，无新增依赖。逐项检查精确loopback/端点与唯一group/model、显式错误拒绝、不默认Strata、身份包含稳定配置且不含密钥、健康/策略/资源分层、不向任意URL发凭据、SSE原/summary去重/缺terminal/错误/取消，SDK真实模拟协议。保留ChatGPT SIWC头、配置与合法模型名单；不做实际请求。
C4c：最小hunks适配现DirectorTextRuns/session；显式主会话替换、Side/Node继承、旧记录兼容、执行身份漂移拒绝、原CAS/工具对/归档删除/stop/401/affinity-v2/严格前缀保持。Host只使用C2/C3已激活的注入gate，执行边界保持内存/租约、shutdown；无激活能力则明确不可用。bounded validation诊断独立脱敏测试，禁止引入旧stage契约。正式Process不扩大为Strata。
C4d：候选API及UI、store与状态/release DTO；复用现有顶部栏、主会话选择、新对话/显式释放，角色与purpose控制服务端，忙/未知/身份变化不能绕过；显式release绑定当前lease和自有gate，外部PI不操作。正式插件保留现行业务及ChatGPT selection。浏览器和HTTP隔离fixture，不动实际画布。
C4e：全部C3同SHA基线510 pass及17 skip逐名对比，补Workbench/插件及真实SDK模拟、会话/模型漂移与资源故障组合测试、构建/typecheck和Astra 6.3 Medium独立静态审核；未经ACCEPT及用户批准不得合main。真实模型/GPU与正式激活/部署另批授权。

## 4 基线及证据
C3e原24/24、R2a原88/88证据校验通过；新候选原director-text/professional-chat-fork/usage/work-context/activity五文件定向21/21通过、2.51s、0fail/skip。只证明离线候选依赖与既有交互基线，尚未运行C4新路由测试。继承C3已验收的510 pass+17 skip、3历史tsc诊断、原297日志缺口。现场/PI指纹前后一致（services-delta.txt、pi）。无源码提交、真实模型调用、GPU、Hive写入、服务重启、PI迁移、生产路径改动、main/push。证据 evidence/p6c-4a-20261212-BC1MI4/SHA256SUMS。
