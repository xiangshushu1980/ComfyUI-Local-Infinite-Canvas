# WAR-169 P5e-CS5b-2 · 实际 H3 生成与长任务回填修正
日期 2026-12-03；候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 98cfba2f4c87cbb8cc2dc82ed82ef0e177474687，轮询修正 a829f1741a5717f6976f1e1b45f84ac80b04589f。真实视频/原生素材闭环限定 PASS；未正式切换。
## 实际生成
- 用户授权后续 GPU，按 Hive 单次提交执行；旧 Gateway inactive。实际官方 host + plugin Chromium 选择 h3-fast-v1，复用 CS5b-1 Qwen 512x512 原生资产 key，真实上传文件 SHA 与原图一致（3f87e08e033162a640a7bb2ae214e7ce6cc4016b9594ec6d0bf5e29b79a91c47）。新隔离项目 WAR169-CS5b-real-h3，同一测试 workspace，原 Qwen 项目未改。六段式茶杯雨窗镜头提示词、seed42、768x448、请求96帧，原共享图 PDD8/Sage，标准音频及视频 VAE。
- 实际一次 prompt eee3f31a-1151-4d12-8a09-60ac6474b4fb，run ed130e8b-81d2-4fa8-abe1-b4422da58fc9，task c8621bd5-1fbe-4824-94ab-41aebb617542，lease 13cc6f93-313a-44a6-8159-72a51b9a37c7。Comfy 日志执行53.72s，客户端观测服务端 completed 74s；原 journal released、lease lookup null，资源安全释放。SaveVideo 成品 canvas-h3-ed130e8b-81d2-4fa8-abe1-b4422da58fc9_00001_.mp4，1331384 bytes SHA256 18434c700713c581010660be75e10552ee151c230fe22b172df37511e84c7cf5。浏览器交付原字节，不需转码。ffprobe H264 yuv420p 768x448 24fps 107帧 4.458333s，AAC 32kHz stereo；音量 mean -30.8dB/max -16.2dB（非静音，未试听）。
- 首轮实际 UI 等待约60s（120×500ms）提前结束，服务端正常完成，UI仍running，自动化等待按钮超时。未重新生成。使用原项目/任务的查询恢复按钮，实际读取并播放原视频 currentTime>0.2、插入普通视频节点、存储回读和页面刷新3节点及同素材 key；续验收6.06s PASS。原始失败日志保留。技术验收不等于主观画面/音频质量确认。
## 修复与回归
- native-workflow.ts poll 改为在有效 node/project scope 内持续观察原任务，1s查询，取消固定次数上限；相同running状态不重复持久化，不创建新的任务调度，不重新提交。scope失效仍停止，重开可查询原任务。真实H3已用原任务恢复，不重复真实GPU。
- 隔离实际 Chromium + mock H3 fast 70秒延迟专项（75.407s），超过旧60秒上限后自动回填、播放/插入/刷新成功；一次mock prompt/acquire/release/download，2 uploads，2 heartbeat。插件tsc/build通过，默认 server+plugin 15 PASS/17 opt-in skip（11.16s），git diff --check PASS。提交 a829f17。未重复运行全部先前浏览器专项。
- 收尾实际queue0/0、leases0、journal0 unresolved、旧 Gateway inactive；真实隔离host已关闭，正式Web/Agent配置未改。仅既有 untracked plugin node_modules。
## 下一步
CS5b-3 人工体验验收：使用新版隔离宿主与本轮已保存两项真实素材及工作流节点，用户检查目录/选择参数/连接参考素材/原生图片视频使用体验，必要时只修实际交互缺陷；可按已授权 GPU 生成需要的额外样本，不为重复验证重生成。随后 CS5c 正式切换：单一原生宿主、旧 Gateway 开机/target 清理、旧代码历史资料保留、现有 Director 功能接续，先确认切换边界。GPU授权不是正式切换授权。ComfyOps 工作流整理另行开展，不批量删除。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5b-2-real-h3-20261203
- real-h3-browser.mts SHA256 5fdab91086869bb3c9d5cdae0a4801f817833242fa9c684fba60c3c2dbe64441
- run.log SHA256 f50ea62e94eb0f34a4fa726a2a73d2b24c456e73c04a3b94a25a127fa446d602
- sent-prompt.json SHA256 39947444fc9e1948db219f1e6306241c270fb11ae80f77bbd0b238bd2119bc3e
- http-trace.json SHA256 34a3a812368de55a7aa389621813ede54b5cdf3d0f9a24cb18cdc37fb56ca030
- before-submit.png SHA256 0e9d93fdfc42f191623a5554afebb10c8ab9cf1461df547998805212e67acc9f
- finish-h3.mts SHA256 b2123b355547c48924c35d5166f2c068ac2dc0ae69bd2be204103a984b0cdf1f
- finish-h3.log SHA256 39b0c5e2b0662d9b2962fc851bc905522bafe61ee4ac9ed10478c30c785dbf76
- result-r2.png SHA256 eb1b61ce0b220164c0e8a8ac8ef11431bea5e0a7ad6457540ca823678e20e56f
- result.json SHA256 72e33b4b08686a2f4dd4692e83f18f58dc77be3dfd29a7deae69f6c1514f8f01
- history.json SHA256 a74fea553398fd773bc89f32a08177647102c1936bd36e6ebcc8d3861ffc2501
- journal.json SHA256 7f9c800f7fb4913a16bd5b125b9ce7ce6fb3508a3a3ccca19fa95718df8ff407
- task.json SHA256 22214ab3e16f99c3d167b3dbcc2caa0eef884ddb814cc92c5cc0ad194da5c026
- project.json SHA256 74edbc3d65fb5d15694190f70102470f52cd30eed7b1100cc93b386920ca5268
- h3-output.mp4 SHA256 18434c700713c581010660be75e10552ee151c230fe22b172df37511e84c7cf5
- ffprobe.json SHA256 c8479a211b59d8e9e6bcc19488a0c154dfffc7e3730a7a29e2e03d584f11b092
- audio-level.log SHA256 be27666bbd001aa8f96949c8376387fe405c957d2e814f48435c3293552c4576
- closing.json SHA256 c81371962438084b02741217bb92867ea9560c52b712dbff3f5fa47b552e1794
- server-regression.log SHA256 41f631c7b5a34160de7cec954fcbb5989aec42afbed268ffa098a301be9890f3
- long-browser-regression.log SHA256 bc2061f82110659e30685007058f4bc13fe6b95f23d1b93d8a8fbff8cb7689f6
- browser-H3-fast-result.png SHA256 34b4e9c0977df254bde7465b0cf05a853dd806869fd01d80ad515a5c2aef3865
