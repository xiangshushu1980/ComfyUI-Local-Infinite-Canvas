# WAR-169 P5b-0 · Gateway 独立化基线（2026-12-02）

结论：限定 PASS。独立原 Gateway + 现有 ComfyUI mock 的协议、真实 registry/schema 读取、资源索引与隔离门已证。P5b-1 接入前需提供覆盖真实模型目录/节点的受控 mock fixture，不能将现有 mock 缺失真实专用节点误判为 Gateway 故障。P5a-2 报告 SHA fae97b9c343300aa6705cc922bf896e0c0acbaf1f5773f2636345c25690ea196 已核对。未接入 v1 插件、未修改正式服务或模型资源、无 GPU/LLM。

## 1. 源码与独立副本

以正式 Gateway 实际 WorkingDirectory /home/sean/projects/canvas-lab/comfyui-gateway 为源，版本 v0.24.3、package 0.1.0、Node 24.18.0。复制 src/workflows/resources/mock/test/prompts/comfyui-bridge/node_modules/package.json/package-lock.json/workflow-baseline.json/README.md 及父 VERSION 到 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202（下称 ISO），76M；1655 文件 SHA256 逐一核查，symlink 不得指向源根外。未复制正式 data、任务、密钥、launcher、旧画布或 .git；依赖复用已安装副本，不重新安装。实际源可能含未提交内容，故以文件清单而非仅 Git SHA 标识。evidence/source.sha256 SHA 1e8398802bedfff646fd8496f5a3a67abc9130e25ee9765d5e880eed66db8f27；前后源及副本全部校验通过。

真实 registry SHA c696c3e0e77444bfa7578fef56b4f0eccaefbc9a42697b35c379c794e7753c14；重点 graph：
- z-image-turbo.json 406a09d3ae9c7e5d2c4f422efc08f1dfc98c1ccc1463db01931be0849016596c
- image-qwen21-edit-turbo.json fe9a7cf093d884463e4010b29d3d7fc17ff628585660ac34ead8e9ef61c83e76
- image-qwen21-inpaint.json aeaaebcc63b2680dcc82d0141560b3402e8ad03f7ff7d6f4f1a572d571c7bc4b
- image-qwen21-outpaint.json 796471e55491249ad339410802a7050192992a15cb504569754e39cbbdc7faf5
- image-qwen21-t2i.json c0ad8fe0d3e727c30eaf6c45564cb30bddb1a3e26ffb31e0dd3f4cf279c8fd19
- h3-ref2va-drama-vdn.json 3e92bb313b2675ac080a5ab4790354e4f28c59dd45d862afe56ac3e293fa2900
- resources/index.json 550ea2da4a9809cf6e0ab7aaf7dc576f41c8754a5ed5b9ca1cc37e7d52e32104

## 2. 实际隔离与副作用

审计 src/config.js、comfy-client.js、server.js、resources.js、setup.js、comfy-bridge.js、update.js：appRoot 由源码父目录决定；createGatewayApp 启动会调用 recoverWorkflowBackups、detectInterruptedUpdate、comfyBridge.ensure、resources.init（本地索引及硬件探测）、ensureBundledNodes；客户端失败时会自动探测 8188/8190 等常见端口，COMFY_URL 单独配置不足以阻止连接正式 ComfyUI。正式系统控制通过 Hive URL；资源/更新可通过外网或本地进程执行。故使用 bwrap 独立 user/net/pid/ipc/uts namespace，根只读、隐藏 /home、/mnt、/run，私有 /tmp 和 /dev、独立 /proc；仅 ISO 映射至 /tmp/lab 可写，Node 安装目录只读挂载 /tmp/node。首次尝试 /lab 挂载点在只读根无法 mkdir，留 initial 脚本，改用 /tmp/lab。实际 netns 与宿主独立，只有 lo、无路由，8188/8190/3198/3000/17373 连接均拒绝，回环测试成功；正式路径隐藏、/dev/nvidia0 与 /dev/dxg 不存在。

run-isolated.sh SHA 19fca969630d635a0419f872b76691ee7d18978a8d00a6a72c9dd97978539c78，清空环境，实际 loadConfig 验证 appRoot=/tmp/lab、rootDir=/tmp/lab/comfyui-gateway、HOST=127.0.0.1、PORT=18199、COMFY_URL=http://127.0.0.1:18188、DATA_DIR=/tmp/lab/data、OUTPUT_DIR=/tmp/lab/outputs、WORKFLOW_DIR=/tmp/lab/comfyui-gateway/workflows、COMFYUI_DIR=/tmp/lab/comfy、COMFY_WORKFLOWS_DIR=/tmp/lab/comfy/workflows、COMFY_FRONTEND_DIR=/tmp/lab/frontend、CANVAS_DIST=/tmp/lab/canvas-dist；UPDATE_ENABLED=0、DISABLE_NODE_BOOTSTRAP=1、SCAN_ON_START=0、WATCH_WORKFLOWS=0；HIVE0_SERVICE_URL、LAUNCHER_CONTROL_URL、资源索引/更新远端 URL 均空。手动执行独立 scan；不启动正式服务。隔离真实 registry probe 中 /api/update/apply dryRun 返回 409 update_disabled；两个 restart endpoint 返回 503 hive0_unavailable；update recovery pending=false；本地资源索引 indexVersion=2026.11.01-33、indexSource=local、无错误。资源安装没有执行，网络与文件边界阻断外部副作用；不声称安装/恢复实际行为已通过。启动硬件探测仅在无 GPU device 的隔离环境，未推理。隔离脚本是本轮实验工具，不是未来正式部署设计。

## 3. 定向回归与契约实证

同一 sandbox 中执行 node --test test/{bindings,qwen-edit,h3-lora-workflow,runner-vdn,preview-hub,tasks,retry,runner-oom,free-workflows,uploads,registry-atomic,gateway}.test.js（12 文件，原 npm test 的定向子集），56/56 PASS、exit=0、3s；无 skipped/cancelled。原日志 targeted-tests.log SHA 613b4ab27ea16469b173abde19d54031ceaabadcc6699166f57a73ed3e9b9247。没有修改测试或绕过可用性；非整个 npm test 的结论。

probe.mjs SHA 8f64b6a247df20a570b85fa5da7ed0ec51836597508619acd5867f328913ac6d，分两次独立 namespace、每次 createMockComfyServer(18188,70ms)+createGatewayApp 和临时 18199 listener，退出时 stopGateway、mock.stop。真实 registry probe exit0/1s，原测试 registry probe exit0/2s。
- 真实 /api/workflows 返回全部 21 定义；health 可见候选统计14（隐藏/辅助项不计），available=0、unavailable=14，/v1/models=0、/api/loras=0；现有 mock object_info 缺真实节点/模型（UNETLoader、QwenImage21Cache、MiniMaxH3 等），正确保持 unavailable。未提交真实图，mock.runs.size=0。
- 四重点 /api/workflows/:id 与 /schema 全 HTTP200，保留完整原响应。Z-Image prompt/width/height/batch/seed/steps/cfg/sampler/scheduler/unet（schema 动态参数含 unet）；Qwen prompt/negative/cfg/steps/seed/resolution/refs 及四类变体由完整 schema 固定；H3 Ref2VA refs/videos/audios、minMedia=1，Frames task_type/frames，两者共有 length、steps/cfg、transition_step/lowres_scale/rho/w_min/w_max；实际模式含义仍按定义，未执行真实图。注册表无音频/3D 独立 type。free-workflows sources/list HTTP200，导入/错误绑定/同步由既有定向测试验证，未作新版 UI 验收。
- 原 test/fixtures registry（独立 fixture-workflows/data/outputs）三个模型实际可见；通过 HTTP image generation JSON、multipart image edit、multipart video task/poll/content 各一次。真实 mock /prompt runs 3 个，number 1/2/3、graph 7/8/6 nodes、全部 completed，视频终态 completed。请求、响应、上传输入 SHA、实际 prompt/graph、轮询、媒体均留 evidence/mock-contract/。PNG 与 edit PNG 均 1901 bytes、SHA ee2623f09ef37c3b6103f5a8a3ac6dc6d210018b2139ca5c6185e671d34b39df；MP4 2483 bytes、SHA 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e。mock 视频是预制媒体，不证明请求时长或画质。现有 mock 不提供完整 WebSocket 预览，记录连接警告；沙箱 PATH 无 ffprobe，兼容转码跳过，媒体仍可读；后续专门验证预览/转码及真实 registry mock execution。原 runner OOM/retry/cancel 测试为 mock/stub，不等同真实 GPU/Hive 租约。
- evidence/contracts.sha256 SHA 8e64b5f203b6d67eac3b7ddfd7ee5c4529cbcd8d1e2765cddafe329642c4d9c9，完整 real-registry 与 mock-contract fixture。保留原 source 与结果不覆盖。

## 4. 保护与下一门

正式根、I4e、v1 独立树 HEAD/完整 porcelain status/tracked diff SHA 前后相同（写本文档前）；正式 Gateway 源清单前后全相同；正式服务 PID/WorkingDirectory/ActiveEnterTimestampMonotonic/ActiveState 相同，3000/17373/8190 全 HTTP200；sandbox 结束，无宿主 18188/18199 listener。无生产代码提交或插件接入。
下一 P5b-1：先 P5b-1a 在保留原 mock 的前提下补充针对冻结四图的模拟 object_info/loader options/LoRA 与输入 fixture，真实 registry 可用性验证，禁止直接关闭门禁；然后 P5b-1b 接入 v1 插件，registry/schema/动态参数/LoRA/可见模型/自由工作流。需让 v1 与 Gateway mock 共用独立 net namespace 或等效隔离，禁止沿用真实 host loopback 自动扫描。P5b-2 才执行真实定义的模拟全链，P5b-3 处理维护/资源租约门。上述拆分为本轮根据 mock 缺口提出的实施选择，未提前执行，待用户确认。
