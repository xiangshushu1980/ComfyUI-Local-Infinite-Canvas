# WAR-169 P5b-1a · 真实工作流模拟目录与可用性门（2026-12-02）

结论：限定 PASS，P5b-1b 可以进入。依据 P5b-0 冻结报告 SHA 2b05eb0cfa03dcc23c75b1a0ec15053249675487491c76a8080d24615c317cf0；源与隔离副本原 1655 文件逐 SHA 核验前后全部一致。官方 v1 树、旧 I4e 树、正式根未改；本轮仅添加隔离 fixture 和证据，没有插件代码或生产配置变更。

## 1. 可复用模拟环境

ISO=/home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202。复用 P5b-0 的 run-isolated.sh（独立网络、设备与写入边界）；每个场景独立网络命名空间、新 case/data/output/模拟 Comfy 根、原 mock 18188 和原 Gateway 18199。生产端口不可达。使用原 createMockComfyServer、createGatewayApp、setup.scan 及 HTTP API，原 mock 和 Gateway 源均不修改。

新增 ISO/real-workflow-mock/catalog.mjs（SHA 0ed21b51966d737bfafcd19a42842dc57ee0f5509f2c2f7c0d927d063613d557），以原 mock object_info 为基础，从冻结 registry 四重点 entry 的六个实际 graph（Z-Image、H3 VDN、Qwen edit/inpaint/outpaint/t2i）提取所需节点类和 loader 输入，附 graph 来源。40 个 graph 所需类，合并后 catalog 47 类；模拟返回 /object_info、/internal/folder_paths，loader 选项来自真实 graph，额外提供 Z-Image FP8 变体和明确 fixture LoRA。非完整真实 ComfyUI object_info，未证明真实节点输入输出类型/执行能力，不替代真实节点环境。

H3 运行期检查依原 resources/index.json：10 个 VDN/engine 文件存在性测试标记，明确写入 WAR169 TEST-ONLY NON-MODEL MARKER，位于隔离 case，绝非真实权重或可运行 engine。隔离 Python 包装器使用系统 Python 3.12 与 test-only sageattention/tensorrt 模块，供原 find_spec 探测；未安装任何真实依赖，未编译 TRT。保持原资源判断逻辑、真实 registry 及资源索引不变。其他无关 pip 依赖探测（如 einops metadata）产生日志，资源页仍 HTTP200，非真实运行期验收。Mock 包装器强制拒绝全部 POST /prompt；本步不执行生成。

## 2. 正反例

probe.mjs SHA 70d3ecedb3707e1436ac0e43b094d6875635c9667e357f2564c3399a0aa64563。逐场景执行 run-isolated.sh node /tmp/lab/real-workflow-mock/probe.mjs <scenario>；positive 3s、missing-node 3s、missing-model 3s、missing-variant 2s、missing-vdn 3s，均 exit0。全 5/5，通过实际 HTTP 及原服务断言验证：

- positive：真实 registry 21，四重点 available=true，Qwen edit/inpaint/outpaint/t2i 4/4；四 schema HTTP200。可见模型共6：image-z-image-turbo、img-zit-fp8、video-h3-ref2va、video-h3-t2v（共享 graph 附带可见）、video-h3-frames、image-qwen21；Z-Image schema unet 动态 options 实际含 FP8，模型 metadata.baseModel 一致。/api/loras 返回5条（3个家族 fixture、1个 unrelated fixture、graph 原 outpaint LoRA），q=Qwen21 过滤命中并排除 H3。free-workflows sources/list HTTP200。未测新版插件的 family LoRA 筛选或用户配置 UI。
- missing-node：仅删除 ConditioningZeroOut，Z-Image/H3 对应入口不可用；Z-Image 不在模型列表，提交返回 HTTP409 workflow_unavailable。
- missing-model：从 CLIPLoader 选项删除 qwen_3_4b.safetensors；Z-Image 不可用，原模型候选诊断存在，提交 HTTP409 workflow_unavailable。
- missing-variant：删除 InpaintCropImproved；Qwen 主入口仍可见，edit/outpaint/t2i 可用，inpaint 不可用；针对 inpaint 提交返回 HTTP409 workflow_mode_unavailable。
- missing-vdn：不创建 Stage-B default adapter 标记，其余相同；H3 Ref2VA/Frames 不可用，原诊断明确 Stage-B，提交 HTTP409 workflow_unavailable。

五场景 mock.runs.size=0 且 POST /prompt 到达次数=0。未关闭/绕过可用性门。完整 catalog、实际 HTTP 请求/响应、可用性状态、mock 请求日志与每场景耗时保存在 evidence/P5b-1a/；P5b-0 原证据不覆盖。

## 3. 后续输入

ISO/real-workflow-mock/inputs/manifest.json SHA a368be034de9bc940e6f7ded6b9a04b67e616fd8a131e0e5475249d918a08ed0。生成两张 128x128 明确不同颜色的 PNG（ref-a、ref-b），复用原 mock 预制 MP4，标准库生成1s 16kHz 单声道低幅正弦 PCM WAV；无模型生成。分别 SHA/字节写 manifest。本轮仅冻结输入，不验证上传/绑定/视频音频输出或实际时长，P5b-2 再授权执行。

## 4. 保护与接续

evidence/P5b-1a/evidence.sha256 SHA f296d97dd96cd5b2511382aa749e61fabef373c472841833623a270606c85ee8（排除临时 pyc 与清单自身）。正式三服务 PID/WorkingDirectory/ActiveEnterTimestampMonotonic/ActiveState 前后相同，3000/17373/8190 均 HTTP200；正式根、I4e、v1 HEAD/status/tracked diff SHA 前后相同（本报告/导航写入前），源文件清单一致；没有宿主 18188/18199 listener。没有调用模型、GPU、安装/更新或生产服务控制。未重新跑全部 Gateway npm test；P5b-0 56/56 基线保留，本轮新增 5 场景验证。

下一 P5b-1b：在官方 v1 隔离分支新增最小 Gateway 插件，优先使用原 SDK 扩展点和现有 API；先确认客户端网络/服务同一独立 namespace，复用上述正例 fixture 的模型列表、schema、LoRA、动态参数和自由工作流。不能把 catalog 中合成的对象描述当真实 ComfyUI 完整节点 schema；如遇宿主扩展能力缺口先查最小方案。P5b-2 才扩展 mock 执行支持、回写/取消/预览及多媒体实际绑定；P5b-3 才检查资源租约与独立维护。正式切换仍须单独授权。
