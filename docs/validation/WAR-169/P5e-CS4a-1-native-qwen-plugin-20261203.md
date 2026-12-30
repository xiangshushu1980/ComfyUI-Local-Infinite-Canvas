# WAR-169 P5e-CS4a-1 · 本地工作流目录与 Qwen 插件首个浏览器闭环
日期 2026-12-03。独立工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 c11eb193cc4b94b327e98c42e979fb28d85e2035，实施 commit 98afacd249760d9df421f426cacfc3dfcbc41fa6。限定 PASS，非 GPU/生产验收。
## 实现与取舍
- 复用原 registry.js、bindings.js、qwen-edit.js、lora-chain.js 和 Comfy Client，通过 local-workflow-runtime.js/.d.ts 薄导出；不重建第二套描述语言或 OpenAI 协议。
- packages/server/src/models/workflow-catalog.ts：显式受信本地目录，实际 registry.json 与 API JSON，每次刷新重新读，内容 revision 包含 graph/bindings/defaults/参数等。首版仅登记 Qwen t2i/edit/inpaint 三个变体；不把其余模型宣称可执行。outpaint 暂缓至编辑专项。字段根据现有参数与显式标量 binding 生成，支持新增普通参数无需改 Panel。复用 Qwen 多图重排及编号转换、t2i/edit 尺寸绑定、LoRA 链注入。基于 object_info 基础节点/常见模型文件及 LoRA 列表检查，离线为 unknown，资源缺失阻止提交；尚未完整迁移旧模型别名、资源安装和全部可用性扫描。
- GET /api/models/local-workflow/catalog 复用同源保护；配置由受信宿主注入，默认真实运行仍未启用。native task admission 接收 workflowId/revision/parameters/有序 typed refs；真正读原生素材并冻结 hash，runId 唯一文件名，上传前核对原实例 receipt 契约与素材内容，上传回执要求文件名一致，保持实例相同；图在提交前冻结，使用既有 Hive Gate。当前仅图片输入，非通用视频/音频上传。明确未接纳任务的 HTTP 响应 admitted:false，UI 可修正；未知回执保留原 taskId，不自动重发。
- plugins/canvas-lab-gateway/src/nodes/native-workflow.tsx 与 api/native-workflow.ts：现有 workflowNode 新建节点使用原生宿主目录/动态参数/角色选择/LoRA/保存/提交/查询，结果通过 native asset URL 显示；原生 canvasInsertAsset 插入普通图片节点，复用同一素材 key，确认当前 project/node/run/slot 后回填。旧配置或旧回执仍走原隔离 mock 节点逻辑；不自动 fallback。旧 free-workflow、目录 sidebar、设置入口尚未迁移。不做另一个普通生成节点。
## 证据与验收
实际 startLocalServer + 官方 FsStorage/ModelTasks/HTTP + Playwright headless Chromium（禁 GPU，限制浏览器网络为测试 origin），随机 loopback mock Hive/ComfyUI；所有输入为合成 2x2 不同灰度 PNG，真实 Qwen 图由候选复制到隔离目录。无真实 GPU/租约/正式切换。
- 11 项服务端/插件管理测试 PASS（浏览器专项默认 skip，单独执行 1 PASS），server-final-r2.log 10.383s；回归 CS3b-1 六项；真实 Qwen inpaint HTTP 检查两份不同素材 multipart、原图/蒙版 node1/2、prompt=change coat、CFG2.5、seed42、LoRA，过期版本、参数越界、角色顺序拒绝且零上传/提交。修改 registry 的 CFG 默认值后出现新 revision，旧任务结果仍匹配。独立 plan 测试 t2i 768x1024 与多图 edit 重排/提示词编号、增加 mask_expand_pixels 绑定（expand=64）无需改 UI 源码；缺模型、离线资源阻止执行。t2i/edit 只做计划验证，不是浏览器生成验证。
- Browser r5 5.526s（整个测试 5.842s），实际官方 UI 加载已构建插件，在独立 project cs4a-browser-project 选 inpaint，输入 prompt/CFG/seed、原图/蒙版、LoRA，执行；结果 img 自然宽度 2 正常解码。canvasInsertAsset 后 4 节点，HTTP read-back 证明新图片节点使用原任务的素材 key，刷新后 4 节点及预览恢复。计数 1 prompt/1 mock acquire/1 mock release/2 uploads/1 download。没有旧 Gateway 服务调用。不是实际 Qwen 图像效果/蒙版尺寸像素校验，也未验证下游真实生成。
- 前三轮 UI 测试在 x=0 锚点导致官方 600px panel 左侧超屏，补充垂直滚动 maxHeight=360 并将隔离样本移到正常区域；不承诺任意屏幕边缘布局已修。r4 插入后未等持久保存回执即 reload，r5 等实际存储确认通过。原失败日志保留；早期 layout-r3.png 被 r4 重跑覆盖，不作为首轮原始证据，最终 r5 截图单独保存。资源 fixture 包含其他 Qwen outpaint LoRA，首次综合回归过度限定只有一个 LoRA；改为家族过滤断言，11/11 通过。
- 插件 tsc/build PASS，CLI server esbuild bundle PASS；官方 server tsc 仍有基线已证的 TS2769 fetch headers（141行），无新错误，未顺带改线上路径。git diff --check PASS，只有既有 untracked plugin node_modules。未安装依赖。
## 剩余与下一步 CS4a-2
目前首个闭环成立，不等于 CS4a 全部完成。目录仍限制 Qwen 三变体；完善通用工作流 descriptor 入口：优先复用已有 registry/free-workflows 导入、UI JSON 转换、显式源同步、现有管理 sidebar 和参数发现，至少一条非 Qwen 自由工作流的隔离端到端；把新目录/执行接入原工作流管理界面，避免每个工作流写前端。增加真实 typed video/audio 绑定前先验证上传契约。之后 CS4b Qwen 遮罩/扩图真实编辑交互，CS4c H3，CS5 实例 verifier、真实资源授权与退役决策。保留原 Gateway，不改正式服务。用户无需现在进行人工验收。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS4a-1-catalog-20261203
- http-r1.log SHA256 0ab0b11dbf20730958a3bd7bd41c9bb776545007ebafc6e90cdcd48f0e2fecf4
- browser-r1.log SHA256 3f6cb468bfbc2fb0664d3ff1767c7b515c40a93841b1edfa9f6c7ef45d0a0ac3
- browser-r2.log SHA256 bf80f6252896d2d243483dce8c993e2fe426d9525ea7ebfe859face4b9744436
- browser-r3.log SHA256 ee139959f82cad73b6292d7df67589a14344156362e6d4d2de4a29f515c0786c
- browser-r4.log SHA256 8838a5971aa7cdb4b44591133e9aaf2677112ad7d99ec940fbfc40cd9fd57257
- browser-r5.log SHA256 c57174adbe1795d41088b8816f1e7ad997e1ea4355e1067f36bd311d9d4e2e0d
- browser-layout-r5.png SHA256 de024c9bcdf7ba8d2a2c17e5a3a25d588b611d023636ee56b790208af7e082f0
- browser-qwen-result-r5.png SHA256 df7e5a6579cbf7ff602baee3d3dc194f761f50f765f14b7ba1051ebc899e5d68
- server-final.log SHA256 96d89a213d02a1b7da4231b3330b6140ad07aa39aebc0c54eab2c34a9fef54bd
- server-final-r2.log SHA256 294b6d2f153e44dbac0bd493971c1a1c3873bcfb2a6086e4b9293c687f5baa74
- tsc-candidate.log SHA256 1b226180fead4924acb0e2e3927f716fff57439457d551ca025fe4761d453289
- plugin-build.log SHA256 5b665ef5166766641af9ea8e351514b4ca0f019b55e0996649d877ed109b9db0
- bundle.log SHA256 5f93732d43e680447a41472ba18e253247334987ab18e58cbb5bee4d7832c6e2
