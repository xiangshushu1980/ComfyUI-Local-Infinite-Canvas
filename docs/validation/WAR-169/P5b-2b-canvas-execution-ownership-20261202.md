# WAR-169 · P5b-2b 隔离画布执行接入与结果归属（2026-12-02）

**限定 PASS：官方 CLI 浏览器中，Z-Image 单图与 H3 首帧单视频通过原 Gateway 隔离 mock 执行，独立节点附件持久化、同项目归属与断开 Gateway 后重开验证通过。** 尚非 P5b-2 整体完成；不授权生产生成。

## 实施

- 继承 P5b-2a 请求映射 be3bca4，隔离 v1 源码提交 1ceb45a9aed911f985f7b82d13e4382818af106e，6 文件 179 增/11 删。仅插件代码、说明和 manifest；没有修改官方宿主或原 Gateway。
- 共用 execution.ts / execution-panel.tsx，使用 SDK getSnapshot/getNode/subscribe、images.read、media.read、updateMetadata 附件及 canvas.flush。只选择当前画布已持久化的原生图片/视频/音频素材，按显式添加顺序冻结 nodeId/kind/storageKey，读取前后及发送前核对；Qwen 第一项为目标图，重排仍由原 Gateway 负责。当前测试仅原生图片读入，其他类型接口存在但未进行画布级实测。
- 运行时固定隔离 origin 127.0.0.1:17379、Gateway 127.0.0.1:18199 且必须通过无缓存 fixture 标记 /__war169_mock_execution。该路由仅由隔离 harness 提供，原 Gateway 无此路由；隔离 Comfy mock 独立限额显式放行两次 /prompt。未部署生产、真实模型/GPU 不可达。生产租约验收仍在 P5b-3。
- 执行前刷新原服务 catalog，复用已验 request-plan；工作流 UI 改为 Z-Image 原 steps 预设与固定 CFG、H3 秒数及旧帧数换算，Qwen outpaint 参数输入。自由工作流共用执行面板与旧版本校验，未在本轮浏览器中执行。待补全 UI 组合回归。
- 提交前保存 projectId/nodeId/runId/endpoint/phase 以及配置和素材引用，flush；视频回执 taskId 独立持久化，轮询终态后下载指定 task content；图片仅接受同一隔离 Gateway /files 返回地址。结果按 MIME、SHA 与独立 slot 持久化到原节点，显示时核对 projectId/nodeId；保持原有附件，使用 SDK media.read 读取，非临时 Gateway URL。当前只展示首项附件。发送中/queued/unknown 锁定重复执行，网络不确定不自动重试；完整恢复、取消与失败语义仍待后续。

## 实测

ISO=/home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202。
命令：./run-v1-browser-isolated.sh node /tmp/lab/real-workflow-mock/v1-execution-harness.mjs r2。
r1 exit0 15.34s；r2 增强断开 Gateway 重开、发送前复核和显示归属，exit0 18.50s（包含 typecheck/build/pack）。独立 CLI、浏览器 profile、Gateway/Comfy mock、数据目录及网络命名空间；原生产 3000/17373/8190/8188 隔离内不可达。

| 场景 | 验收 |
| --- | --- |
| 模拟许可未打开 | 实际按钮拒绝，0 生成 POST，0 mock prompt；随后 harness 明确许可两次 |
| 原生上传资产 | 使用宿主上传入口真实导入 ref-a.png，原生 image 节点 storageKey 落盘 |
| Z-Image FP8 | 用户操作选择底模、steps12、seed123、prompt；1 mock prompt，PNG 1901 bytes |
| H3 缺首帧 | 按钮拒绝，未增加生成 POST |
| H3 first | 从原生画布选择 ref-a；真实上传 SHA b00e99d72db618cb54b36bff8c37ec6b5ee9755066a0fc1b0ad68b7f06d51006；graph I2VA，3s->73帧，实际视频 taskId，MP4 2483 bytes |
| 同项目两节点 | 两个 runId、两个附件 slot、两个 storageKey；第二次执行不改变第一节点的 run 记录 |
| 断开 Gateway 重开 | 浏览器拦截全部 Gateway 请求；两节点图片/视频从宿主保存的附件读回，浏览器可解码，blob SHA 与原 mock 文件相同，未重复 POST |

最终 r2 2 次生成 POST/2 mock prompt/1 冻结参考图上传/2 结果，0 浏览器 pageerror。项目 2lKD6SLIjLnkcuBW88-ra，两个节点和运行 ID、taskId、storageKey 详见 r2/project-saved.json，完整原图与请求日志归档。输出 PNG SHA ee2623f09ef37c3b6103f5a8a3ac6dc6d210018b2139ca5c6185e671d34b39df；MP4 SHA 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e。此为原预制模拟文件，不是真实模型产物。typecheck、构建、离线打包通过；复用已有依赖。最终 0.1.0 插件包 SHA c530478ef7b4ea2c0b0f54896d371d8a6200279c3bbff57f1b45da5a33877182，证据 manifest SHA 0dd659530becf82290e43fd44d7ad3a25d84e2443dfca949b40f6c340143e201，目录 ISO/evidence/P5b-2b/，r1 与 r2 原始证据保留。

## 保护与未证

报告写入前正式根及 I4e 的 HEAD/status/tracked diff 一致；三正式服务状态/PID/启动时间不变；原 Gateway 和隔离副本各1655/1655文件SHA一致；隔离端口无残留监听。根 HTTP 200/401/404 仅说明服务响应，非完整健康检查。仅本地提交，不 push，不切换生产。
原 mock 预览 WebSocket 不可用，隔离 ffprobe 不存在，转码跳过；MP4 可解码，不证明真实时长/声音/生成质量。未证运行中刷新、关闭/删除节点、切换项目、未知提交、取消、失败、显式恢复/重试、复制节点、并发编辑与提交、附件失败原子性、任务进度、预览、下游原生资源消费、自由工作流执行 UI、多结果显示、多媒体浏览器素材选取、Qwen UI 实际执行、纯 Web 与跨插件回归。当前成功路径锁定提交前状态，但运行期间配置保存、历史操作及其他并发写入仍需验证；不能声称已具备完整生命周期或生产可用。

## 接续

下一停靠点 **P5b-2c 模拟任务生命周期与恢复**：继承真实工作流 fixture 与 SDK 附件落盘方式。先针对明确回执、未知提交、运行中刷新与项目/节点归属、取消及失败/重试、进度与实时预览做定向 mock 验收，确保未知提交不补发、只取消本任务、恢复不重提、状态与结果一致；随后补自由工作流与多素材 UI/下游资源和旧接口对照。仍保持隔离许可及实际生产推理禁令，P5b-3 资源边界另验。
