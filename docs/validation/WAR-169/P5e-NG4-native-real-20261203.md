# WAR-169 · P5e-NG4 原生图片与视频真实生成验收

2026-12-03 / Eric / 用户确认临时执行权切换；隔离工作树 war-169-native-generation-20261203，HEAD e7b4b0ffa19fefd86d71fcfa8ecdbc086a0483f7，复用 NG3-R3 最终 CLI UI 构建。无产品代码改动、未合并部署。依据 D1/D3、NG3-R3 收口报告。

## 执行权与实例验证

确认生产 Web 自动重启计数 1092、无监听、旧 Agent/Gateway inactive、共享 journal 4 条全部 released，Hive eligible/空队列/空租约。按用户授权仅停止正式 Web 的自动重启循环，未修改 unit、自启、生产画布、生产配置。重启后 ComfyUI 新实例 http://127.0.0.1:8188|2b7a85c1256e4439a0ef4ce3d5ec532c|435，原 receipt 不可用。复用原 CPU-only PrimitiveString/SaveText 证明脚本，重新核验源指纹与 RTX4090，单次 CPU receipt 15.021s，run 8a891902-7d42-4926-a50c-4c2465c182d4，prompt 2f97d916-b5ee-4781-8df3-976e801f7a46，acquire/prompt/release 各1，journal released、verifier PASS；仅隔离 config 更新，不改正式配置，不绕过门禁。

## 真实验收

采用隔离 workspace 项目 WAR169-NG4-native-real，原生 image/video 两节点相连，真实 catalog 两项 ready，浏览器 UI 选择实际模型/登记参数、生成及直接回填。外部网络与云模型请求拦截；非旧插件入口。真实 GPU submit 恰好2，上传参考图1次，两个独立 Hive lease 与 journal 各单次终态记录，均释放。

| 指标 | Qwen 2.1 t2i | H3 PDD8 |
|---|---|---|
| workflow | image-qwen21:t2i | h3-fast-v1 |
| 参数 | 512x512 seed42 steps8 CFG1 | 768x448 seed42 请求96帧 PDD8 24fps |
| 原生目标 | image-node 真实 slot | video-node whole-node |
| task | fada184b-a5e6-4cd2-80ac-d2ea639b6379 | 757d191c-72ed-4ca4-84ee-7b867cd202e0 |
| prompt | 2531d05d-22a1-4333-a4b5-93283d41b796 | 2a4327a8-7232-43c1-98c6-aee372c43c49 |
| run | 64d1932b-0606-4486-b4f1-d68a276c00e3 | 05ce57ea-2a07-4b72-8c71-f3b6dd970922 |
| lease | 8f2170fa-dcdf-4474-9cb1-546773f4ba0c | 1d87904c-2dfd-4e68-bcc1-1e0bced02334 |
| Comfy history execution_start→success | 15.172s | 70.773s |
| task createdAt→updatedAt | 26.151s | 77.311s |
| 成品字节 | 443445 | 1148488 |
| SHA256 | 3a2fda81c9443cc2a537469652ecb0bb64039a5d5943fb65f84c946780ce491f | d6fcad69586638b4651285752cc70bd5b67b3f1cd62c4df573f61b1486dece01 |
| storageKey | comfy-7ae59f1796cc8d096bb33aeecc50b6444e492eed4223d265 | comfy-c407586789afbd474e71043b345daa1bf387dc9518c91d98 |

Qwen 浏览器生成至回填与刷新等专项 32.683s；H3 真实原任务等待超过60秒仍正常运行，实际自动回填 success，两个任务均 completed，原 binding 清除，素材库各唯一一条，刷新同 key；视频输入仅引用上述 Qwen 成品 key。H3 ffprobe H264 768x448 24fps 107帧 4.458333s，AAC 32kHz 双声道，mean -35.0/max -19.4dB（非静音，未试听）。浏览器真实播放至0.212495s，刷新后同 key。原始输出与浏览器交付媒体字节一致（journal SHA与实际文件 SHA 一致）。技术验收不代表主观画面/音频质量评价。

## 试验偏差与证据

首次浏览器脚本因真实种子字段含说明文字，精确 label 定位失败，trace 无写请求、未生成；更改测试选择器后在独立 workspace 一次真实 Qwen、一次真实 H3 均生成并自动回填。该脚本最后因未先点击按需加载的播放器而等待隐藏 video 超时，exit1（保留，不宣称全脚本 exit0）。关闭真实 executor 后用禁用 executor 的宿主重开同一 workspace，禁止所有 model POST，点击原生播放按钮，查原 task/history/journal 与原媒体，finish-readonly.exit=0。未重生成。脚本 fetch trace 中 acquire/release 计数未捕获 provider 的 CLI 路径，不能据此否定租约或声称捕获所有租约 HTTP；以实际两条 journal 各持有独立 lease、released、lookup/occupancy 以及 CPU receipt 实测为证。生成前轮询短暂 MODEL_TASK_MISSING（先于服务端记录出现），复验 disabled executor MODEL_UNAVAILABLE（目录查询），未影响任务完成或原素材播放。

证据位于 war-169-v1-isolation-20261202/evidence/：
- P5e-NG4-native-real-20261203/：CPU receipt、首轮定位失败；SHA256SUMS SHA256 11e00476c97059a581e78ee81d3417666a02ae663db2588def09e89ad0b89ff0。
- P5e-NG4-native-real-r1-20261203/：native-real.mts、native-real.log、finish-readonly.mts/log、summary.json、两个原生 request/原 prompt/task/history/journal/project、实际媒体与截图、ffprobe/audio-level/closing；SHA256SUMS SHA256 25b86c83c180680e27e03f7387fc06dc33e11b819f661e9ccf5af0dc01db0349。两份 manifest 均校验通过。原 workspace 保留供人工验收。

## 收口与下一步

NG4 技术验收 PASS，NG5 人工体验及正式恢复/部署停靠。22:50:19 +08:00 隔离 executor 已关闭、未见锁持有者、7条历史及本轮 journal 均 released，ComfyUI 正常、queue0/0、Hive eligible/occupancy 空；正式 Web 仍按授权临时停止，旧 Agent/Gateway inactive，未恢复正式服务、未改正式画布或配置。正式原 native 服务此前自动重启失败根因未证，旧 receipt 因实例变化已失效；NG5 需明确确认恢复/部署方案并处理实际启动问题及新实例 receipt 配置。不要重复真实生成，不扩大模型范围。
