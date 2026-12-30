# WAR-164 · R3b 实际 C1 接线与日常 Chrome 接续
2026-11-29 Eric。用户确认打开专用 Chrome，并明确：独立 Chrome 仅用于测试，收口需使用日常 Chrome，届时清理临时数据。保留正式对象、回执、素材及必要原始证据，不清除个人 Chrome 的其他站点数据。
## 实际 C1 验收
DCR kshell Eric online；真实 SSE 建立，专用 CDP 9228 可达，唯一目标 3318/C1/ST1，正常界面；IDB canvas-lab-integer v4，namespace ws-5aac21bb-a859-466d-b123-f0861aed6880，epoch1 rev1 非fenced，唯一画布《等一下》，1回执0文件。只读快照 r3b-graph-before.json。
通过真实 UI Director picker 依次建立 SC1/S1/S2/两Keyframe/SEG1/E1/E2/E3 共9个现有对象投影 VW1–VW9，rev10；没有新领域对象。首次 picker 可见性等待失败、未写入；第二次明确打开侧栏完成，日志保留。原计划7视图，实际9项现成目标全部接入，未生成 Take。
通过正式 UI drop handler 接入六个冻结参考媒体，N1–N6、F1–F6，文件SHA和长度逐个与本地输入相等，rev16；历史视频明确命名为R2-Historical-Reference.mp4，不是新Take。刷新 exact graph/receipt count/file count 一致。布局分别安排于专业卡片下方。
真实 C1 S2/VW3 从原节点树定位选中、焦距修改入口可用（未执行），标题拖动及右下角缩放各一次独立CAS提交，rev17/18；历史视频metadata readyState4/8s/1024x576；刷新精确恢复整个Graph，最后聚焦VW3。未人工观看/听音、未测其他三个角；用户视觉及体验确认仍待。截图及脚本日志位于证据根。
后验领域7对象6版本，task/attempt/Gate/lease/选择均0；无GPU/H3/Codex推理、无正式镜头修订。正式C1内容已写入，旧生产未修改。
## 发现与处置
正常产品上旧 CompactAgentStatus 误称 Codex 已连接，实际 agentEnabled=false，仅控制连接。最小修改共享展示层可选label及整数页文案，旧调用方默认不变；TS/build PASS（1.48s）；新静态产物 web-dist-R3b，尚未发布，留与日常Chrome切换合并一次候选重启。源码清单 r3b-status-fix-manifest.json。当前界面仍旧文字，不能以其宣称内置会话已启用。
## 收口门禁
R3b 真实机器自动操作 PASS（限定）；用户视觉确认、正常 Chrome 接续、状态文案发布尚未完成，WAR-164不能Done。日常 Chrome User Data 根存在，Default profile下未发现3318对应IndexedDB目录（仅检查目标站点），实际常用profile仍需确认。现有专用Chrome 3318 origin同时有 .indexeddb.leveldb 与 .indexeddb.blob；不得仅复制Graph或仅拷贝leveldb。正常Chrome切换应先验证源快照和备份，关闭两个相关Chrome实例，停止候选控制写入；在明确目标profile、目标origin无冲突且可回滚前提下验证完整站点IDB的转移（不可同时打开两份可写副本），保持原namespace/registry/C1/epoch/receipts/files，候选config仅调整profile绑定，发布修正文案。若原样转移无法可靠验证，保留原profile并另行制定受控恢复方案，不启用initialize-empty、不直接写业务IDB、不重建C1。必须在正常Chrome回读真实Graph/回执/6媒体SHA、连接及刷新通过再退出并清理专用测试数据，保留必要证据与回滚；不清理日常Chrome旧站点及原生产数据。之后恢复WAR-159 I4d。
## 证据
根 ~/.local/share/canvas-lab-validation/WAR-164/R3-release/。r3b-interaction-graph.json SHA256 2bb823d4193dd9fcaa97fe726a96f6f3a6cd5e48f44ccebc2d88a94f1e4c9cba; r3b-media-evidence.json SHA256 849e86e53dbd94c0df4281fb4f86c2aa0a55849b571f9b6289af25efad64508a; r3b-s2.png SHA256 dcd1f979eaed14cd57b63e06818fd595966f6b64cbbb3850fd0e710e2a779a4c; status-fix-manifest SHA256 ddc9083c9e13b486974e8eead9be12d7b3544eb258cd7461729e9530e46f3c04.
