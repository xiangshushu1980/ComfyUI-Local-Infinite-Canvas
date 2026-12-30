# WAR-169 P5e-CS5b-1 · 真实 Qwen 图片生成
日期 2026-12-03。候选 98cfba2f4c87cbb8cc2dc82ed82ef0e177474687，未改产品代码。用户明确授权后续 WAR-169 GPU 生成，不再逐次确认，仍遵守 Hive 协调、单次提交及原任务对账，不自动重复昂贵生成。正式切换另行确认。
## 实际闭环
- 旧 Gateway inactive，实际 ComfyUI 与 CPU proof 同一实例，队列/租约空；隔离官方 host 与实际已构建插件，Chromium 点选 Qwen 文生图，512x512、seed42、默认8步、CFG1，提示词为红色陶瓷茶杯及雨窗。没有旧 Gateway 调用。
- 实际 ComfyUI prompt b63c0874-12df-475b-b66b-72296e80aa1b，14.52s（Comfy日志），UI 任务 completed/completed 在30s观测到。run abe8a6a8-1695-4460-8e99-659c69042456，task cbe9396a-d1a7-429c-bc2d-86dbc0d89023，lease 4861688f-6f3e-49db-aeff-7f8c3163cec6。实际 POST /prompt 仅1次，receipt 终态成功，journal released、原 lease lookup null、queue0/0、leases0、unresolved0。原文件 Qwen21T2I_00043_.png，480710 bytes，SHA256 3f87e08e033162a640a7bb2ae214e7ce6cc4016b9594ec6d0bf5e29b79a91c47。
- 初始验收脚本将 Hive CLI 的 acquire/release 错用本进程 HTTP fetch 计数，任务已完成但断言exit1；实际 journal 与租约查询确认 release，不能称首轮脚本全PASS。重新打开同一 workspace 继续，第一次未打开 panel 无法点击插入按钮，第二次双击打开后成功。无新 GPU prompt，未改原生成结果。实际浏览器预览512x512、插入普通图片节点，共2节点，确认宿主存储持久化、页面刷新保留同一素材key，原文件与下载字节SHA相等；续验收脚本5.67s PASS。保留所有原始日志。
- 真实 GPU 生成与素材闭环限定 PASS；未验证图像编辑的真实效果/质量或生产切换。旧 Gateway 保持停止，隔离 host 已关闭。GPU授权延续，不为重复测试重生。
## 下一步
CS5b-2：复用本轮真实图片为 H3 fast-v1 的有序参考图，选低成本4秒级代表视频，保持精确共享定义，验证真实GPU生成、音视频成品、原生播放和素材插入，之后人工体验/正式切换决策。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS5b-1-real-qwen-20261203
- real-browser.mts SHA256 21afe7be8153009b4d124a22c9a700f2e178922d2ff06fbdff7b8f4501ee76bb
- run.log SHA256 88411328a6bfc63dabfc97a968307c59d41306ef4a5ce2c94c230cd4ae012038
- before-submit.png SHA256 022a7f851795b7ca15b008ab81d59fec83d1501d643afbe5bf6094c59f240fc2
- sent-prompt.json SHA256 3aa32bc13980b9c319c55151edc2e29291ee353306b2722c4dddfb2f4f8705bb
- http-trace.json SHA256 048165b14ca2b22a7764eb931db5ce471d8459e42da7296f5970c5ea092e0f62
- finish-browser.mts SHA256 dd3b9719d4b7a69f147e06f0ff44bdad4a95fb672f15243982621d5be39d0b38
- finish-browser.log SHA256 ce8513a5816337e40a5197781c29d1c853f523cfc45d654074a951b430581989
- finish-browser-r2.mts SHA256 ac8b1be7acab4b629aff196da6a6a70ba110e9aa5f4f9eaf2333d06f7080d1b7
- finish-browser-r2.log SHA256 e84a7c3debdb1589b6e61a6c6dd31bdc629f379c7e561172c70fe4537b70ab08
- result.png SHA256 f4e8570de8139e7702e8bde7aa206ccf54807e4c6f4e2a9cd84ecd0d98738287
- result-r2.png SHA256 f4e8570de8139e7702e8bde7aa206ccf54807e4c6f4e2a9cd84ecd0d98738287
- qwen-output.png SHA256 3f87e08e033162a640a7bb2ae214e7ce6cc4016b9594ec6d0bf5e29b79a91c47
- result.json SHA256 c654954b45cd1b230961f26d0d359050c86b76c7d7bf712e219f232f42e5395f
- journal.json SHA256 3e95ba1c6664e625f183ceaa82ef5d922e5dbe5c10c623b0e0a70f31bf4a251a
- history.json SHA256 b425f6aca5abf769cb1af38ad0bb4312f699bd026f42ba18eeb634e48c650685
- task.json SHA256 fd13d1ebd083dff9817a7a0754413cbcfc15ed942a47a1b6766543fa10ae2496
- project.json SHA256 cfa0e643fa8abc77c28ef8edd95fab6d71ea9f94f45a9ffd522fb8190bc781c3
