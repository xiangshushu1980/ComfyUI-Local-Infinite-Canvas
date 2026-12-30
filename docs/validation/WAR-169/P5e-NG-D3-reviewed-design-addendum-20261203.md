# WAR-169 · NG-D3 Astra 审核吸收及实施补充（2026-12-03）
状态：独立静态审核有条件通过，设计层吸收完成，实施验收待做。D1 主线不变；本补充优先于 D1 冲突条款，不覆盖原报告。
## 审核证据
基线 6c0596c84e6ebc819173fcbd75be42717af64dd2，tracked clean。Astra High，Codex CLI 0.173.0，read-only，禁 Hindsight/MCP，thread 01a23b2f-d814-7620-8bf4-31bd16d968fb。17:15:20–17:22:13 +08:00，耗时413s，exit 0 / turn.completed，input994517 cached898304 uncached96213 output8219。原始报告 P5e-NG-D2-astra-review-20261203.md SHA256 c6d7da5ad0c8a91af22b58ea0746269734c4aba0e45259400b4deb77cf64b291；原运行证据保留 evidence/P5e-NG-D2-astra-20261203。ChatGPT复核 selection helper、local submit schema、task binding、beforeSubmit、fixed definition。审核未运行测试，unknown 根因仍待 NG1；不能宣称代码整改或上线 PASS。
## 必须吸收的 P0 契约
1. 明确来源：metadata.model 保留官方线上模型语义，增加类型化独立 localWorkflow（enabled,workflowId,revision,values,inputs/roles as needed）；原生 picker 加附加选项/回调，选择线上模型时原子关闭本地启用标记，不写用户 channels/不伪造 key。原生面板/生成/无绑定重试在云端 readiness/default resolution 前分派本地；本地不可用/禁用/失联/纯 Web/未接线的编辑命令均明确拒绝，不允许隐式 fallback。仅原生 image/video 且能力匹配的画布入口提供选择；创建页/聊天/插件调用仍原样。其他编辑命令如果针对当前本地选中节点，须明确不支持或要求主动切换，不得借用残留线上选择。
2. 任务目标：native image 建真实 slot 并绑定；native video 绑定整个节点、slotId 省略。同步修改 localWorkflowSubmissionSchema、submitLocal 和 executor.execute 校验；服务端按已解析 output.kind 确认允许无 slot 的 video，不允许任意图片无 slot；保留独立插件既有带槽请求兼容。sourceId 属画布 binding，HTTP target 仅 page/projectId/nodeId/slotId?。如 prepare 已锁定 run 后才拒绝 target，释放未提交 preparation；已有 taskId 查询先复用原身份，禁止重复提交。
3. 提交及回填：复用 useCanvasTasks.options.beforeSubmit，先持久化本次参数快照及真实 binding，取得 save receipt，再 POST 单次 submitLocal，登记提交 Promise。仅明确 admitted:false 按未接纳处理，HTTP 适配保留该标识；断线/回执不明/资产读取失败/暂停保留 binding，原 taskId wait/read/resume 对账。begin 前检查未解决 binding，不能清空旧任务；local cancel waiting-only UI 表达停止等待，不误报取消或释放，不盲重发。首次和刷新恢复共用本地 result validator：预期 action、唯一成品、collection/key/MIME，原生 apply path 直接复用交付 key，不二次上传或复制；图片槽与主图、视频 metadata 实际宽高/时长/bytes、素材库记录及 result.applied 验收一致。H3 raw key 与浏览器 delivery key 分离保留。复用现有 native task API 与 storage，不重写调度/租约/日志。
## P1 登记和参数演进
保留单 registry/fixed/free → WorkflowCatalog；revision 按各现有可验证散列语义（Qwen 解析图+绑定等、H3 definition+template bytes），不强制重做统一 hash 协议。用途/启用与资源状态分离，受控刷新、无效单条诊断而不拖垮全部目录；历史绑定可见，旧运行冻结图/实际 seed/输入资产 hash 恢复，输入上传重读验 hash，不误称另存了输入 bytes。参数更新时兼容值保留，越界/删除/不兼容提示重设，不静默替换；首版不做复杂管理编辑器。
Qwen t2i：保留 registry qwenSigmas、CFG1、steps8、negative 默认；空 seed 省略由 binding 随机一次。宽高成对32对齐；resolution 不是参考图尺寸文案，尊重原 latent/outputSize 映射。单真实槽、首版 count=1；重跑排除自身成品，用户显式图引用报不支持，不能隐式走 edit。H3 fast：保留六段 prompt、有序0–4图及 Picture N 编号、宽高32对齐、seed、请求96..355帧、固定8步24fps；验证额外/缺失/越界编号及不支持媒介，实际时长由媒体探测。首版单参考图真实验收。固定 definition 的普通标量字段按登记枚举，保留 prompt/参考列表/输出专用校验；以 mock 增加普通标量及改范围/默认值验证 UI 与绑定，无需新框架。
## 执行与验收门
NG1：实际一次同实例 object_info 响应状态/耗时/大小/解析/并发诊断；15s 超时只是怀疑。按证据选择合并读取或定向查询，显示错误原因、保留目录、不假 ready，提交仍需新鲜校验。
NG2：登记投影和上述参数更新最小测试，固定首版两个模型；旧 N1 managed channel、六模型、HTTP Gateway 路线已退役。无需独立 SDK 注册框架。
NG3：先隔离真实宿主浏览器 mock。验证线上 image/video group/model/script/参数/结果、缺 key 拒绝、local 不发渠道 PUT/线上请求、SIWC 配置保持；覆盖 picker/model 切换、纯 Web、创建页、Agent/插件、编辑入口、旧节点参数、未接纳/丢回执、>60s、切项目/删槽、刷新、停止等待/恢复、显式重跑与重新生成（上次提交快照 vs 当前面板）、一份原生素材且同 key。上述 P0 契约不通过禁止 NG4。必要时仅相关关键测试、构建与浏览器，不扩大范围。
NG4：按用户已有 GPU 授权，仅原生 image 一次 Qwen + 同图为唯一参考的原生 video 一次 H3，验证真实资产、音视频、播放、刷新同 key、原目标及租约收尾。无盲重试，不争共享锁。此前 CS5b 仅插件入口验收，不能充当此门。
NG5：用户真实体验和 canonical 正式候选部署另停靠，继续原 D1 其余边界。其他工作流、编辑器/通用 SDK/Director 迁移不扩大。用户本地个人工具，避免商业级过度设计。
## 停靠
NG-D3 设计吸收完成（非产品实现通过），下一步新对话 NG1；以 D1+D3、原始 Astra 报告及实际源码为准。无产品代码、服务、画布或 GPU 修改。
