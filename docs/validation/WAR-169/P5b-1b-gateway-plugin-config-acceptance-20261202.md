# WAR-169 P5b-1b · Gateway 插件配置验收收口（2026-12-02）

**结论：隔离 CLI 配置阶段限定 PASS，进入下一门 P5b-2（模拟执行链，需后续授权）。** 本结论仅针对当前固定上游、既有 Gateway 与合成 ComfyUI fixture 的配置流程，不是生成能力验收。继承 P4b 计划、P5b-1a 报告、P5b-1b 首检查点（ab11e3c）。原冻结资料及原证据保持不变。

## 1. 版本与实现

- v1 隔离工作树：`/home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202`。
- 源码提交 `f0faac90f7b341342734bba1075e169744d7c8d6`：6 个插件源码文件，100 新增 / 12 删除。官方 Plugin SDK settings、canvasSideTabs、nodes；无宿主运行时代码或原 Gateway 修改。
- 仍为开发态包 0.1.0，最终 tgz SHA256 `feba673a195486ad05831a1186e23d9c3ce452c0e5d1da61f6937186b90132b3`，与首检查点同版本号但不同字节，以 SHA 区分。使用已有模板依赖链接，未新装依赖。
- H3 Frames 配置按原服务 /v1/videos 的 params.frameMode = first / last / both，非 graph 内部 task_type=FL2VA；排除媒体字段伪文本输入，工作流 length 原始帧数标注待执行映射。LoRA 保存有序 name/strength 对象（采用原服务默认 1），只限制有限数值，不虚构权重范围。Schema 枚举、必填、数值 min/max/step 校验。
- 新增自由工作流节点：绑定 Gateway entry ID 和 updatedAt，保留 textInputs 的 node/input/value 与尺寸、宽高比、数量、固定种子配置；原服务已有批量 1–15。来源变化、缺失、无输出或过期绑定禁用保存；同步后可重新绑定，明确不自动沿用旧文本。媒体上传、真实绑定和调用请求映射留 P5b-2。
- 修正连接设置异步读 storage 时覆盖快速输入的竞态；侧栏展示模式缺失诊断；节点事务显式 flush 后确认落盘。未迁移隔离首版字符串 LoRA metadata；此为隔离测试版本，原项目数据不变。

## 2. 实际浏览器验收

ISO=`/home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202`，本轮证据 `evidence/P5b-1b-complete/`，清单 SHA256 `c1758770284eb2b683b86b6ebcf8c43188944c8e048fe4772ebf13a8ff03fdaf`。复用 P5b-1a fixture、原 Gateway、v1 CLI 与 Chromium，在独立 bwrap 网络/设备边界中运行（17379/18199/18188）。最终同包 5 个场景 5/5，全部 browser-errors=[]，全部 mock POST /prompt=0。

| 场景 | 最终日志 / 证据目录 | 实测 |
| --- | --- | --- |
| 正例 | positive-r5.log / r5-positive（exit0，13.81s） | 21 工作流/6 可见模型；API、UI JSON 导入；非法 JSON 禁用；未知 UI 节点导入返回 400；无输出工作流拒绝绑定保存；自由来源改动后同步成功；FP8 动态默认、必填/seed=0 反例，LoRA 0.65；Qwen 两项 LoRA 0.75/0.25 顺序持久化；H3 first/last/both 保存，重开恢复 both；Ref2VA 配置/LoRA、浅深主题切换；自由节点文本、640x480、批量2、固定seed123 保存并重开，源变化后禁用保存。 |
| 缺节点 | missing-node-r2.log / r2-missing-node | 1 可见模型，缺失模型不在选择器，诊断可见，不能保存空选择。 |
| 缺模型 | missing-model-r2.log / r2-missing-model | 4 可见模型，CLIP 模型缺失诊断，Z-Image 不可选。 |
| 缺单模式 | missing-variant-r3.log / r3-missing-variant（exit0，8.24s） | 6 可见模型，Qwen inpaint 禁用、edit 可选；缺 InpaintCropImproved 原始诊断可见。 |
| 缺 VDN | missing-vdn-r2.log / r2-missing-vdn | 3 可见模型，H3 Frames 不在选择器，Stage-B 缺失诊断。 |

构建、TypeScript、离线打包均成功（build-r2.log/typecheck-r2.log/pack-r2.log）。测试前轮保留：r1 并行反例暴露连接初始化竞态，修复；个别脚本使用未展开的重复诊断、Playwright 对 option 的 isDisabled 语义等导致失败，改为实际 DOM disabled 属性和目标诊断定位；r4 补充回归因两个节点同一默认位置重叠、指针被覆盖而失败，r5 在单节点时先重开、完成 H3 回归与主题切换，再创建自由节点，不修改宿主行为。初版包保留在 r1-positive/initial-plugin.tgz。最终 r5-positive/project-saved.json 与浏览器截图、请求日志、源 fixture、脚本及失败轮次均保留。正例 Gateway POST 仅四次 import（含400反例）与一次 sync；反例无 Gateway POST。

## 3. 保护与未证边界

报告写入前正式根及旧 I4e 的 HEAD/status/tracked diff SHA 前后一致。原 Gateway 和隔离副本各 1655/1655 SHA 一致；正式三服务 MainPID、WorkingDirectory、ActiveState、启动时间前后一致；HTTP 根探针 3000/17373/8190=200/401/404（仅监听响应，不代表完整健康验收）；隔离端口无宿主残留监听。无生产切换、无真实模型/GPU、无 Codex、无远端 push。正式根仅增加本报告及导航。源码本地提交、证据本地保存，未做异机备份。

未证明纯 Web、全新 frozen install、跨插件组合或用户实际产品体验；本阶段以此前冻结 CLI 为主要宿主。配置校验不是完整请求验证（媒体数量/类型、seconds 到 frames、原 Gateway request 字段映射、LoRA 实际注入及自由工作流执行均未验）；来源绑定按目录刷新后的 updatedAt/source 状态判断，执行前还需核验；本次没有模拟结果生成。未授权真实模型或 GPU。下一阶段不以此结论替代执行链验收。

## 4. 下一停靠点

P5b-2：先复用 P5b-1a 冻结输入与真实工作流 fixture，逐个验证真实 API 请求映射、上传与媒体绑定、模拟任务提交/状态/取消/失败/重试/预览/产物与节点回写；确认结果归属、生命周期、持久化和恢复。模拟 /prompt 只允许在隔离 mock 中显式开放，不接真实服务或 GPU；优先使用官方 SDK 与原 Gateway 契约，分小步保存。正式切换另行授权。
