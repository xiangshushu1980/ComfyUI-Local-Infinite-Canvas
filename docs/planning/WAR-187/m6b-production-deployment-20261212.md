# M6b · 正式部署及现场验收
2026-12-12 10:24（Eric 本地时间）。用户明确批准 M6b 并确认无活跃任务。
## 发布结果
正式部署通过，停靠实际用户体验确认。维护 HEAD 0d7064ab85b449fd67469b034720afe71e950379（本地提交、未推送、clean）；正式 /home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187。原开发 HEAD 17871cf 不变，无 WAR-174 实验混入。M6a 104/104、Astra 双审证据继续有效。
- 部署前正式候选2058文件指纹一致，5个注册故事的任务/尝试均终态无争议，13专业会话10 completed/3 idle，4媒体任务completed，本地工作流active=false，Web clients0。实际旧版目录和回滚指针匹配。
- 仅停 Web（含 Director）并确认3000/17380已停止监听；SIWC PID427未动。完整实际 RUN_ROOT 停写备份到 ~/.local/share/canvas-lab/maintenance-backups/war187-predeploy-20261212-102416/，417文件、72104956字节逐文件 SHA 与源一致，5个 SQLite quick_check OK；目录权限700，原 drop-in 与 local-workflows.json 私有备份。run-root-manifest.json SHA d4ed7fb759f0c7da99eec3b516ed4f2d9a34fc9305608b7861d79fecd52db9c7，original-dropin.conf SHA 1a9daa087d1845f9f34051f4a89669f138c130131304dfb249aa653dc8ae1665。原 release 保留。
- 仅替换原 Web drop-in 的 WorkingDirectory/ExecStart 指向新 native/launch.sh、daemon-reload、start Web；保留原 SIWC、其他服务、自启、模型与 GPU。新日志写入新发行 runtime-logs，不覆盖旧证据。
- deploy.log 终止标志 DEPLOY_PASS，无回滚执行。DCR 外层进程返回1与完整成功日志不一致；随后独立读取 systemd/HTTP/实际路径/产物，明确确认新 Web PID19456 active/NRestarts0、SIWC427 active/NRestarts0、Director READY、canonical及回环health HTTP200 protocol12。未重复执行部署。
## 正式现场验收
- MCP tools/list 前后13/13 schema完整一致；5个已有 Director binding 的实际 /director/operator/status 成功、无活跃任务；本地工作流status active=false、catalog9/9前后摘要一致；17373/8190不监听。
- 实际 http://canvas.localhost/canvas 返回新版发行 index.html 字节一致，CLI 发行 help 显示 archive 与 mcp --url，原生CLI可直接用。M6a 已通过发行 CLI V4 验包；不重复修改 WAR-186 原始素材。
- 临时 Chromium 独立 profile 使用真实 canonical origin，9张现有画布完整显示，其中4专业标签/5普通，与归档一致；只读列表，不打开、删除、编辑作品，不发起生成或模型调用。浏览器关闭后 health clients0。
- 部署后及浏览器后均对比停写备份：11个项目记录（9 live、2 tombstone）、39个聊天记录（13 live、26 tombstone）内容完全一致。所有2058发行指纹再次通过。
## 限制与收口
生产实测覆盖正式启动、实际 Coordinator 查询、CLI入口、现有画布/聊天保存、真实浏览器只读列表、工具和工作流目录。未实际删除生产项目、测试真实订阅过期、GPU生成、外部 Agent 实际加载、纯Web IndexedDB、跨设备同步或真实回滚；隔离验收见 M6a。既有类型诊断保留。实际 ChatGPT Project Settings v3 尚未应用。用户应刷新旧标签页，避免混合版本，使用 http://canvas.localhost/canvas；由用户实际确认后再进行提交推送/结项。Linear 维持 In Progress，不宣称用户已验收。
回滚：确认需要时先停止写入/Web，恢复备份 original-dropin.conf 至原 ~/.config/systemd/user/canvas-lab-web.service.d/90-d5-release.conf，daemon-reload、启动旧 Web，核查健康；仅确证数据损坏并获得恢复授权时才选择数据备份，不自动覆盖新用户写入。备份和旧发行不删除。
证据 evidence/m6b-20261212/SHA256SUMS SHA 162f66348e9aece2d06dd7c930931cc2dd6fa8a73142ded144aada9089bf5993。
