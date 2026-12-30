# WAR-164 · R2b 原产品专业卡片与 Agent 接线
日期 2026-11-29。R2b 限定 PASS；R2 最小实施收口，R3 发布到独立正式候选及实际 C1 用户验收仍待完成。
## 改动
共5个源码/测试路径。正常产品页专业视图自动读取权威对象，纳入原节点树、小地图和统一选择/定位；N/VW ID 仍分别由整数类型契约管理，VW 删除入口仅隐藏视图并确认，保留业务对象。共享 CanvasNode 增加可选标题拖动回调，仅整数专业卡片启用，不改变其他调用方的默认行为。专业卡片平移模式不触发拖动，resize 选择统一。Agent 控制连接与可选内置模型会话分开显示；未启用会话时提供明确说明，不假装 Codex 已运行。现有候选配置未启用内置 Agent 会话，不修改其配置。
## 实验
独立真实整数 HTTP 产品服务、真实 SQLite/IDB、独立 Chromium profile；复用已存在的产品 Director 测试基础设施，未调用 GPU/H3/真实 Codex，不执行 I4d 正式修订。npm typecheck PASS，独立 build-r2 PASS（1.41s）。最终新定向测试 21/21，12.207s，进程退出0；自动读取已有 VW、树定位、标题拖动、右下角调整持久化、真实 C1/ST1 owner confirmed read、启用会话的隔离服务 Agent list ready 且 Codex home 空、刷新精确恢复、无旧 DB 和页面错误。注意：该 C1 是隔离测试数据，并非用户正式候选的 C1。
早期 typecheck Set 类型错误修复；live-1 标题拖动失败，修复源码；live-2 resize 未通过，live-3 写入完成窗口 owner query 409，测试增加等待可写和重新定位；live-4 Agent 关闭按钮定位失败，最终改为兼容按钮文字空格。保留各轮日志及证据，不冒充首轮通过。
## 边界
未发布到3318、未切默认路由、未触碰正式C1；候选和旧服务仍active，17468健康200。真实 I4d 镜头焦距修订未执行；本轮使用真实普通领域实体专业视图，不宣称已验真实镜头修订及媒体展示。多选、完整 Undo/Redo、自由卡、PoseAtlas、插件、完整素材库等 R2a 遗留不纳入本轮扩展，R3 必须明确判断是否阻塞 I4d；不能宣称与原产品完全等价。R3 先核对候选数据和连接，采用最小隔离发布/可回滚，正常展示入口替换诊断默认入口，保留诊断入口；再实际用户 Chrome 专业卡片、普通操作、短引用和 Agent 控制连接验收。只有通过 R3 才可收口 WAR-164 和恢复 WAR-159 I4d。
证据根 ~/.local/share/canvas-lab-validation/WAR-164/R2b-product-paths/；最终 evidence SHA256 02e14f04ef2c66675d1fe6909f43bfc6700253850262a27eef78b241717620d0; source manifest SHA256 35c7be9aa37186c3454b4e0d075158f7062276e22183cba20ab1072d55a98b74; screenshot SHA256 5ff12346b0ae086ef26c44706776e727cf7e4c13483e8b9cea9fd9b13556801f。截图已保存，未独立视觉审阅。
