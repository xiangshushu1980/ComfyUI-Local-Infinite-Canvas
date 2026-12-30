# WAR-169 P5e-CS5b-0 · 实际 CPU 回执及原生宿主接入
日期 2026-12-03；候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 20e00ec42c82966e5d0b51ee4dcfcf0722896db2；实施 98cfba2f4c87cbb8cc2dc82ed82ef0e177474687。真实 CPU 回执及宿主目录限定 PASS；模型生成未验。
## 用户决定与变更
用户明确要求直接停止旧 Gateway，新旧不同时生效，不增加旧服务运行时判断。现场核实旧 Gateway 26历史/0活动、queue0/0、leases0、journal0 unresolved 后 systemctl --user stop canvas-lab-gateway.service。MainPID=0/inactive，不恢复，未改 static unit/开机机制、未删旧代码/数据。移除 CS5a-3 新增的 legacyGatewayInactive 检查与相关 import，保留原 Hive/provider/journal/flock/receipt。verifier 2/2 PASS，git diff --check PASS。正式 Web/Agent 不切换。原有旧画布 Gateway 调用当前不可用，属明确停用决定；重启/target重新拉起需后续正式切换时处理，不加运行时共存代码。
## 实际 CPU 与恢复
实际 ComfyUI instance 127.0.0.1:8188|e9a68ccb2f7a4f5fbbea2c6ba7105e29|436，源指纹与4090检查通过。单次授权 CPU smoke，runId 4c2d1cab-c563-4dad-80bc-d2959bd9c2b1，promptId 3460aa8e-3886-41a1-9089-361c62062845，leaseId ee931f87-d96b-41ca-9a6f-da25c11f349b。固定 PrimitiveString→SaveText 图、仅一次真实gpu:0协调租约（无GPU模型），POST prompt 200，Comfy日志 Prompt executed in 0.73 seconds。首次history查询于输出完成附近发生10秒timeout，run结束exit1、journal reconcile、原lease保留。未重试submit。只读查询同prompt发现success、queue idle、同实例/原租约；原文件token逐字相等。使用原gate recoverInFlight持同flock，禁止除原lease heartbeat/delete之外的所有写请求，6.57s完成对账，journal released、accepted/request graph/nonce/client/history/terminal一致、lease lookup null。真实提交1/获取1/释放1。初次错误日志及恢复前后证据均保留，不把首次运行称为无异常PASS。已写真实 verified-config.json 并实际 verifier PASS。无需重跑CPU。未分析本次history超时的根因。
## 实际宿主
以真实 verified-config 启动原 startLocalServer 隔离工作区、随机本地端口45268，官方UI目录，skipThirdPartyPlugins=true，fetch限制GET/HEAD。health200，native catalog executionAvailable=true，实际Qwen四变体/h3-fast-v1 ready、旧三-novdn missing（CLIP/UNET/upscaler）；管理来源入口 enabled。该验收是实际HTTP宿主执行权/目录，不是本轮实际浏览器插件或生成验收；宿主测试结束正常关闭，释放flock。未写全局MCP配置，未改正式画布。
## 下一步
CS5b-1：以该隔离配置与现行工作流启动新宿主/实际插件，授权一次真实Qwen图像生成（先小尺寸文生图验证实际闭环，不为测试重复生成），检查原生节点结果/素材可用、实际浏览器刷新及资源释放；之后另做H3代表生成，复用现行fast-v1，不用缺资源旧图。GPU资源授权前重检实例及队列。旧Gateway保持停止，后续CS5c处理正式服务/自启配置，禁止同时生效。无真实GPU模型推理、未修改正式服务配置。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5b-0-real-cpu-20261203
- before.json SHA256 cfcedfc76de78b919f44ccfb9eb7ff5fcdbb9c4efb02fdf9dd544f36d3a40f35
- cpu-receipt.mts SHA256 e682927eb69b16ad4b5d017dd072249efea281e4447e5af287facc083bc63767
- frozen-graph.json SHA256 2dbd14103605dce2089783ea8426960a14fadb6d073a30ed1101a1e960d66587
- run-started.json SHA256 5402ac9f6bfae3daa81df5ebbf5228b10e619336917150824a1654bd02807322
- sent-prompt.json SHA256 fceb6a7eeb6012139630b916339cbd7bfe1031998d076c336ec73b6476c2fcac
- ack.json SHA256 5d4e4ddfc3b9f5a4520392f6ba88eaba202c98002dd4e4cd476690b0c48367c3
- cpu-run.log SHA256 7febd02b6a8e0faa1224d3475af4d0966a9f542951cc49234d577782ddab8a06
- http-trace.json SHA256 07f605e004eade849535ddd878883940f9704232161fa062bb99963184ac0f09
- recovery-before-queue.json SHA256 76439488a9141dda599d39442d20e6a5ec1580ac0cb64cf37a68d542556fa1fd
- recovery-before-lease.json SHA256 c95ba90cec48f8436b2b8ad8775912b2c4d3e5207eb56fcf8d97fa24485c9bac
- recovery-before-history.json SHA256 55965583d05e50798b75feac3776e700e22c57ff31e46324419a9c33c9d0a1e7
- reconcile-cpu.mts SHA256 40153fcb3de4a57f3200a7dbec482d094a63fe1e43cb539df5550324f865be6a
- reconcile.log SHA256 34e8eb8d230c2e2a02b385d439165c662c0507076e7ebf32941f7d2aa3e82654
- reconcile-trace.json SHA256 d6a1cd797a299ce23902fc90569906ae0a658a46098020ad132803282fccf963
- recovered-journal.json SHA256 19ea9b5e837a61a7630ca21c5bfa277073ccf3d084c8a1853fe2533b78f81884
- verified-history.json SHA256 839c401623a13bc1f9448b1c6b6dcfa13debdefbf8ddaff8241c4706904eee7b
- verified-config.json SHA256 a812f75c2c87434f01685e319bddc9de4bce1917cf62921b95d1b1d21ccd20d3
- cpu-result.json SHA256 5d579205e39b76b0923c4f394f027d1c726f4a34c9d371ab70eba0614bccf472
- host-proof.mts SHA256 167cdbd5bc55a0473d85800771337c2de0f3f631e1d0232d695ce71711eaaec5
- host-proof.json SHA256 cfa38a41e26452a32cd99f018d4f111eb99391bd5edce1956fc0b38a59228dd5
- host-proof.log SHA256 d693ceb69d3d0ae22ae0d155efe5ee8de8c0f79ca383c99a60b3765a9f3c0505
- closing.json SHA256 3578fc354e49a9fd2100bdc43e412f9d91ef90e0408623b66ab1486212700756
