# WAR-169 · P5b-2a 请求与媒体映射（2026-12-02）

**限定 PASS：冻结工作流的请求适配模块经真实 Gateway HTTP 与显式许可的隔离 mock 执行验证。** 本轮未接入产品执行按钮、SDK 素材读取及节点结果回写；尚非 P5b-2 整体验收。依据 P4b、P5b-1a、P5b-1b 收口报告与最新 WAR-169。

## 基线与改动

- v1 隔离树 `/home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202`，父提交 956cf1b54d7e3a987ce1ed1c186007c5446ef8a0，本轮提交 **be3bca4f02c1e97504a0697ea886b1ced70245e4**，4 文件 122 增/3 删。新增插件 src/api/request-plan.ts，统一 WorkflowConfig/FreeConfig 类型，原配置 UI 暂不改；无宿主运行时代码或原 Gateway 改动。计划函数生成 URL path、JSON/FormData 和 headers，不自行发送、存储、重试或绕过可用性。
- 严格限定本批 Z-Image、Qwen21、H3 Ref2VA/Frames/T2V 和自由工作流；检查模型归属/可用性、模式、LoRA 家族及有限强度、媒体类型/数量、重复 H3 图字节 SHA、参数枚举/范围/步长、自由工作流版本/归档/文本绑定 allowlist。
- Z-Image 步数映射原 quality preset（6/8/10/12/16），CFG 仅支持原绑定默认1，不把任意数值伪装成有效请求；H3 seconds 由原服务转 17n+5，旧隔离 config.length 仅接受合法帧数再除24；Qwen edit 顺序重排由原 Gateway 负责。自由工作流采用原 texts/size/ratio/n/seed/seedFixed multipart 契约。Qwen outpaint 参数的请求映射已加，原 UI 尚未同步。
- 复用冻结 inputs manifest SHA a368be034de9bc940e6f7ded6b9a04b67e616fd8a131e0e5475249d918a08ed0。新增隔离 execute-fixture.mjs，仅在每个正例显式给定 prompt 次数许可；未修改原 catalog.mjs 的 deny-only 入口。原 mock 的默认上传回执对所有素材同名，不能验证顺序，因此新 fixture 解析真实 multipart，记录 SHA/长度/MIME/独立文件名，原 Gateway 与 mock 的实际 /prompt graph/history/view/预制媒体流程继续复用。没有模型执行；每个正例耗尽对应许可，隔离网络/设备边界与原 run-v1-isolated.sh 不变。

## 实验结果

ISO=/home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202。
命令：`./run-v1-isolated.sh node /tmp/lab/real-workflow-mock/request-mapping-probe.mjs r3`。
最终 r3 exit0，DCR 实测 7.58s（包含本轮 typecheck 与执行）；12 正例、11 构建阶段拒绝反例；13 次 mock /prompt、13 次素材上传、13 份下载结果，实际请求、上传 SHA、graph、任务回执和结果 SHA 均归档。所有正例输出 SHA 对应原预制 PNG 或 MP4（非模型生成）。最终 r3 各 case HTTP 往返 171–344ms，不能当真实推理性能。

| 正例 | 验证 |
| --- | --- |
| Z-Image FP8 / batch=2 | FP8 unet；641x481 -> 656x496；steps=12、seed123、LoRA0.65；batch2 原服务因 mock 每次仅1图补跑，2 prompt、2 独立结果 URL |
| Qwen t2i | 输出尺寸640x480 |
| Qwen edit | 上传 B,A 原服务重排（A 目标图、B 参考图）；graph 链与提示词重编号匹配；两项 LoRA 0.75/0.25 有序链 |
| Qwen inpaint | 原图 A、蒙版位 B 的节点绑定顺序；B 为合成彩色图，不证明真实二值蒙版效果 |
| Qwen outpaint | A 上传、left64/right32 参数进入图 |
| H3 Frames 3 模式 | first/I2VA、last/L2VA、both/FL2VA；仅对应首尾连接；5s ->124帧，终态 completed |
| H3 Ref2VA | 两图、MP4、WAV 字节匹配且4个独立文件名；图、视频帧、视频音轨和独立音频 socket 绑定；3s ->73帧；H3 LoRA0.8 |
| H3 T2V | 无输入素材，T2VA，5s ->124帧 |
| 自由 API image | 实际导入冻结 Z-Image；text、640x480、seed123 与原节点绑定 |

11 拒绝：Z-Image 非支持 CFG、Qwen 缺蒙版/视频输入、H3 重复帧/缺帧/无参考/非整数步数/多视频、自由工作流过期版本/伪造文本字段、跨家族 LoRA。全部未新增 mock prompt；这些是请求适配层反例，非服务端新增错误码验收。

r1 真实提交通过但 /files 404：实验把 outputDir 与 dataDir/outputs 分开，而原任务 store 固定写后者。r2 起将两个隔离配置路径对齐，未修改原 Gateway；r2 11 正例9反例，r3 补 batch、重复帧、步长校验。保留 r1/r2/r3 日志和脚本。TypeScript typecheck-r3.log 成功；本轮未重新打包插件，因为适配模块尚未被运行时 UI 消费。未变更 0.1.0 已冻结包。

## 保护与未证

保存报告前，正式根/I4e HEAD/status/tracked diff SHA 不变；三正式服务 PID/WorkingDirectory/ActiveState/启动时间不变；原 Gateway/隔离副本各 1655/1655 SHA 匹配；隔离端口无宿主监听，隔离内无法连接 3000/17373/8190/8188。HTTP 根探针 200/401/404 仅表示原监听状态，非完整业务健康。无真实 GPU、模型、生产切换或 push。

mock 的预览 WebSocket 不可用（日志），隔离 ffprobe 不存在导致浏览器兼容转码跳过；没有验证真实视频时长或声音内容，不代表真实节点/GPU执行。未证自由视频、自由 UI JSON 实际执行、旧前端同输入 HTTP 对照、原 SDK 素材选择和存储、请求前最新目录核验、参数 UI 与请求限制一致、所有 schema 及输入语义、任务状态机取消失败恢复预览、归属与回写。尤其当前 UI 仍允许若干原接口不支持的数值配置；下一步按适配器已验证边界调整 UI。实际生产执行继续禁止；P5b-3 租约与真实推理另有门。

## 接续

下一停靠点 **P5b-2b：隔离画布执行接入与结果归属**。先核查 SDK 读取素材/持久化资产与节点事务、明确选择顺序、适配参数 UI（Z-Image quality，H3 seconds，Qwen outpaint）；复用 request-plan.ts，发送前刷新 catalog/free entry 和检查绑定，只有隔离 mock 获得显式许可。先单图/单视频成功路径及回写/重开，再逐批补取消/失败/预览/恢复与自由视频等，不接生产，不执行真实 GPU。所有证据位于 ISO/evidence/P5b-2a/，manifest SHA256 4922e363acff0ec477faf7cf902af8ff8e0c224446d008ed6fd1ccc41415f007。
