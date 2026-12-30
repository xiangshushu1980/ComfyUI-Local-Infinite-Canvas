# WAR-169 P5e-CS4a-2 · 通用工作流导入与原生执行
日期 2026-12-03。候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 98afacd249760d9df421f426cacfc3dfcbc41fa6；实施 b05e01c138653555f4c390a26e3d43f721fa3ec2。限定 PASS：单图成品的自由工作流导入、同步、动态配置、浏览器模拟执行闭环。不是任意 ComfyUI 图的完整兼容。
## 重启后核查
DCR kshell 账号 Eric 在线，实际 Git HEAD 与前报告 SHA256 一致；Web、Agent、Gateway systemd active；Web 200，Agent /health ok、clients=0、hasCanvas=false，Gateway /health status=ok。ComfyUI service active。本轮不启动或重启正式服务，不修改其配置，不接触用户现有画布。
## 实现
- 复用原 createFreeWorkflowStore、convertUiWorkflow、detectFreeBindings 与内容存储。受信宿主显式配置来源目录与独立数据目录，管理 API 仅 import/sync，复用原生同源保护及执行所有权。导入同一来源复用 ID；同步来源使用内容 SHA（包括文件大小/mtime 不变的修改），原子保存，strict 模式报告持久化失败，损坏来源不覆盖原图。原 Gateway 默认行为保留。
- free-workflow-plan.ts 复用自动识别的文本与图片输入；将受支持常用数值及枚举按节点 ID+字段区分，依据 object_info 的类型/范围/选项，维持各节点独立的宽高/seed/steps/cfg 等。Seed 限 JS 安全整数。仅登记单一 SaveImage，沿成品节点回溯依赖（不以最长预览支路选择成品），单图 batch，图片角色有序、使用原生资产、冻结图并执行。保存的文件名不作为参考图替代。工作流内容/参数/图输出 revision 冻结，源已变/缺失时拒绝新执行，旧任务不改。不可执行图仍显示在管理目录，未支持多成品、视频/音频输入、任意自定义加载器或所有 widget 类型。
- 原 Gateway 插件 sidebar 改为 ComfyUI 本地目录优先，来源导入、源状态与同步按钮，旧 Gateway 目录通过显式入口保留。统一现有 workflowNode 选择 Qwen 或导入工作流；没有另建普通生图节点，也没有为 Krea 写专用 UI。旧自由卡片节点保留历史执行路径，未自动迁移。新版本显式采用时重置配置；后续按用户体验决定是否保留相同字段。
## 实际验证
- 真实 ComfyUI 来源 /home/sean/projects/ComfyUI/user/default/workflows/krea2_quadview_turbo_fourview_frontblank.json（26 UI 节点、27 links），仅只读复制；真实 /object_info GET 取相关 18 类节点元数据后冻结到证据目录。源 SHA256 03ce2342793eee6109d0758e390150055bc11ed3bc0770dec59763abf70c5f9b，收尾再查原文件不变。转换 20 API 节点，原成品 SaveImage #29，按成品祖先保留 14 节点（不包含 PreviewImage #126），21 参数、1 图片输入 #72。真实 object_info 捕获不是执行验证，后续所有测试均为随机 loopback 模拟服务。
- Krea HTTP opt-in 1 PASS (1.799s)：真实 UI 导入，重复导入复用 ID；拒绝路径越界；同内容 sync false；同大小与恢复 mtime 的 seed 215782529644523 -> 215782529644524 变更识别，源变化阻止提交，sync 保持 ID 且新 revision；旧 revision 拒绝。提交 prompt='four view test', steps=12, 最终宽1280（原1536），参考图 resize 宽1024保持；batch=1；一份冻结参考图上传；实际原生 HTTP/native task+素材库；1 prompt/1 mock acquire/1 release/1 download；宿主重开目录与结果仍在。
- Krea 浏览器 1 PASS (9.372s)：实际 Chromium、已构建插件与官方 Web，真实点击 ComfyUI sidebar 导入、修改测试副本、刷新源已变、同步恢复源一致；同一节点面板填写动态参数/选择图/执行；合成 PNG 正常解码、插入原生素材节点、服务端保存确认后刷新仍在。1 prompt/1 acquire/1 release/1 upload/1 download。Qwen 浏览器回归 1 PASS (5.421s)，2 uploads。测试隔离浏览器仅允许当前宿主 origin、data/blob/about，禁 GPU；生成输出为合成 2x2 PNG，不是实际 Krea 效果。
- API 格式 resize 单图测试 1 PASS：独立宽高、范围校验、多 SaveImage 仅可管理不可执行；损坏源 sync 失败保留原 revision 且阻止执行。最终默认 server+plugin tests 12 PASS/3 opt-in skip (10.174s)，三项 opt-in 分别上述 Krea HTTP、Krea browser、Qwen browser 均 PASS；旧 free-workflows 11/11 PASS。最后仅补 strict 目录结构验证/API 格式测试，opt-in 证据来自该最终小补丁前，默认回归在最终源码执行。
- plugin typecheck/build PASS；CLI server bundle PASS；server tsc 仍原基线 TS2769 fetch headers (150行)，不称全量 tsc 通过。git diff --check PASS，只有既有 untracked plugin node_modules。没有实际 GPU/租约/模型推理、正式启用或退役 Gateway。
## 下一步
CS4a 单图片成品通用工作流闭环可收口。CS4b Qwen Image 2.1 编辑体验：复用官方图像/蒙版编辑能力、实际 outpaint 图绑定/四边扩展与输出尺寸、验证多图编辑和文生图的浏览器流程；先隔离模拟，不调用真实模型。CS4c H3 与通用视频/音频参考、输出契约；CS5 真实实例 verifier、资源授权和真实生成，之后正式切换/退役。未证明任意工作流自动适配、真实图片质量、管理重命名/归档、任意视口边缘 Panel 布局或下游真实生成；不扩大当前范围。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS4a-2-free-20261203
- krea-source-ui.json SHA256 03ce2342793eee6109d0758e390150055bc11ed3bc0770dec59763abf70c5f9b
- krea-object-info.json SHA256 6d1bb89d036c34475484b0887e3b3c77421146a28359bdab1fc1d9285f87cc78
- krea-converted.json SHA256 9ac92e9b4d29de78ac2e36113dbe20c1337e41a5b35ba05e5a7161431fd94e77
- krea-http-r1.log SHA256 717d88a7c1932a2ec1b24745fdffe19a386e99a1d67ca6067905e59d2b30b804
- krea-browser-r1.log SHA256 c12d53e1f8a34f56b85bdd512a34dcbc7e9ae7d59527b67419f96af333187989
- browser-Krea2-result.png SHA256 6742d894c07452a5f476e850398f10c1350c63c14ecc523f0f81876f7553dd1f
- qwen-browser-regression.log SHA256 ef8611f5662bcec561118345e9fdae9bb59c6ca1df0ac97390fe96c3ad5fa068
- browser-Qwen-result.png SHA256 1880ef7ae3d9eef32f7a4fc9b176889cf5e84110f5abd477fffb8fad64c45b87
- api-format-r1.log SHA256 e0f4a782932985a3be19e4f141f9c5093ceb21ff1fde66164a4efa6d86e9ea0a
- server-regression-r1.log SHA256 9bdcc147847a159d324deb13e1a62fdd7100b0090a8f7b59cafb10c71e26bc2c
- server-final.log SHA256 1c1e3c4f238fe73353742c6fc9fd76cf1fad818e20bbc861c956567a21fa9b2a
- free-legacy-final.log SHA256 a9f273a0715f67c1ce3e7d6142b79e941b68ed91b22999496c6b594a7f8d69ea
- plugin-build.log SHA256 43d324d8e6e7c79e10753d98a8ed00d211b2048971c1432d7e3e298a2a149b4a
- server-tsc.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- bundle.log SHA256 5f93732d43e680447a41472ba18e253247334987ab18e58cbb5bee4d7832c6e2
