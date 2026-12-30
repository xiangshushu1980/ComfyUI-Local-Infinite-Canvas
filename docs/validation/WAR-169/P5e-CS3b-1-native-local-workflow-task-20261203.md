# WAR-169 P5e-CS3b-1 · 原生本地工作流任务接入
2026-12-03。候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 8525971c548a9da0d1d1511a23265e63864be492；实现 commit c11eb193cc4b94b327e98c42e979fb28d85e2035。
限定 PASS：实际产品服务端源代码接入、隔离 HTTP 与故障验证；不是生产启用、真实模型或浏览器 UI 验收。
## 实现与边界
- packages/server/src/models/local-workflows.ts：process-owned 显式 LocalWorkflowConfig、固定 loopback、可信 resolver、冻结 workflowId/revision/parameters/typed inputs 与 graph SHA、单 image/video 成品描述。HTTP 不接收任意 graph、provider、baseUrl 或脚本。现有独立资源锁，单执行工作区；未启用或锁被占用时线上服务仍可启动。首版不实现跨工作区自动迁移和第二套调度器。
- packages/server/src/models/tasks.ts：同一 ModelTasks 与 native task storage/worker/observer，submitLocal 分支、taskId+request+target fingerprint，先持久化 run/plan 再启动，恢复优先未结 journal，其他未完任务显式 resume。恢复不提交新图。正常 completion 通过原生 save，不再用 CS3b-0 fixture 直接改 task。资源终态与结果交付分开；普通路径 gate scope 内下载成品并记录输出哈希，恢复使用已匹配的 terminal history/instance/receipt，稳定 asset key 与字节校验。只支持一个 image 或 video 成品；混合及多输出后续按需。
- packages/server/src/server/models.ts：POST /api/models/local-workflow/task 沿既有 /api/models 同源保护，复用原任务 read/resume/changes；local cancel 202 waiting-only/remoteCancelled:false，不中断远端或 heartbeat。线上 cancel 保持 204。
- packages/server/src/index.ts：显式内部配置才创建 executor；默认禁用，未设置真实 CLI 启用入口、无实际 provider verifier 配置。关闭顺序先 ModelTasks，再释放锁。无 key 仅属于该本地路径，原模型渠道检查不变。
- comfyui-gateway/src/local-workflow-runtime.js/.d.ts：薄复用 gate/client/journal/flock，不启动 Gateway HTTP，不复制 OpenAI 协议。现有 gate 增 suspendClosedRun：已结束回调安全停止旧 heartbeat 以移交 recovery，保留 journal，不 release/acquire/replay。运行中 ACK 丢失由同一 worker 进入 recovery，宿主重启按原记录恢复。
## 实际验收
Node v24.18.0。packages/server/src/models/local-workflows.test.ts 6 项，fixture host 启动实际 startLocalServer；mock Hive/ComfyUI 均随机 loopback 端口，不是 8188；真实子进程 SIGKILL，实际 HTTP、FsStorage、原生 ModelTasks，无 GPU/真实租约。测试：
1 同源拒绝、严格 schema、跨工作区唯一 owner、同 ID 重试/冲突、忙时拒绝、cancel waiting-only、原图字节。
2 远端接受未 ACK 时 SIGKILL，原 lease heartbeat 后终态/唯一提交/唯一释放，native target 回填到 task snapshot，重开原结果。
3 运行中丢 ACK，原 gate handoff recovery，未重发。
4 无 receipt contract，0 acquire/0 submit，确定未发而 failed。
5 实际 asset 写入后、完成快照写前 fixture intercept native save 并 SIGKILL，重启复用 asset key，只一份 asset，1 submit/1 acquire/1 release、2 downloads。
6 单 video 输出走 native media，字节一致（合成字符串，不可播放）；默认未配置禁用本地，未知 workflow 拒绝。
既有插件 manager 3 项，合计 9/9 PASS (8.691s)。既有 Hive gate/provider/recovery/standalone 60/60 PASS (1.434s)：git archive baseline + 当前 gate 源码到隔离目录，复用已有依赖；未安装。CS2 原生 image/video/no-key/同 ID 冲突/视频重开实验复跑 PASS。CLI Node22 bundle esbuild PASS，输出在证据目录，不覆盖 dist。
类型检查：候选与 git archive 基线各同一 TS2769，原 server/models.ts fetch headers union（基线126行，候选137行），没有新报错；不称 tsc PASS，不顺带修改上游线上路径。git diff --check PASS。独立工作树仅既有 untracked plugins/canvas-lab-gateway/node_modules 未纳入提交。
## 尚未证明与下一步
本阶段可信 resolver 是测试注入，尚未实现真实工作流目录管理与参数/素材绑定、产品 plugin Panel、实际浏览器画布节点回填或下游消费；task target 字段匹配不能代替实际项目/节点状态验证。没有真实 ComfyUI 执行、真实 receipt verifier、GPU、正式服务切换。图片与视频素材字节测试不等于模型效果/视频可播放。生产仍默认禁用；原 Gateway 保留。
下一步 CS4a：在独立候选接入真实工作流目录及配置描述，复用已有 registry/bindings/resource/LoRA，使用官方 Plugin SDK 的工作流节点/Panel，按实际需要接入素材类型与角色。优先固定代表性 Qwen 工作流走 mock 产品链，不新增线上渠道或第二套任务；真实实例 verifier/GPU/切换仍需单独授权。CS4b Qwen 编辑、CS4c H3，CS5 实际生成与退役决策。
## 证据（原始输出不覆盖）
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS3b-1-native-http-20261203
- http-tests-r1.log SHA256 e4a949280c44c2ee796867b55ef09344552ea12cd0de54a55fbd2df58aea23c8
- http-tests-r2.log SHA256 3f28673b11a3ca2ba0a6529fcabcacb599f361e706206174183266b3415374df
- server-tests-final.log SHA256 8af95b186c4c20f1e8021a2090e3df1b389c5cfe85f7647c96f0a38d0c21293e
- server-tests-r3.log SHA256 d05213fa5e28ef721d35e8beaec19c2d4bf8c0303ea99f57b32714050afce311
- cloud-regression.log SHA256 0a42e5d2b693d4b218234fc16ddaf016820803f47083bebe944325415da2812a
- tsc-baseline.log SHA256 cfbf96b8bb5c39aef71666f14767cc37092245bf0ea70a24967977821ec40e54
- tsc-candidate.log SHA256 7e03c105372153e105a6c0b7ad54433e238e82140f0da202b9de77d68c73a3a5
- bundle.log SHA256 5f93732d43e680447a41472ba18e253247334987ab18e58cbb5bee4d7832c6e2
- gate-regression.log SHA256 ba4590161c596d7f5a483eff20b1746bb96ef95e4f4fa87e18c13d6796f26141
