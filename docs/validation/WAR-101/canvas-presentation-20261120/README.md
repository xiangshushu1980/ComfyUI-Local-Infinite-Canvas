# WAR-101｜独立 Canvas Lab 研究画布（2026-11-20）

状态：**PUBLISHED / CLIENT_REENTRY_PERSISTENCE_PASS**。

- 画布所在机器/浏览器：Eric 已连接 Canvas Agent 的网页客户端；通过正式 `POST /api/tools` 操作。
- 独立 Canvas Project ID：`coD6mFizSohl4Bl0sx_mm`。
- 入口：`http://canvas.localhost/canvas/coD6mFizSohl4Bl0sx_mm`。
- 浏览器新建时默认项目标题为“无限画布 3”，画布内部主 Markdown 标题为“WAR-101 · 单图到可编辑 3D 场景”；**未通过任何非正式数据写入改名**。用户可在画布页面点击标题重命名。
- 独立于此前共用画布 `BjDW-xgNb_3E5WpH1QZj3`（此前 189 节点），**未在共用画布做修改**，未重跑 WAR-96/016。
- Web、Canvas Agent、Gateway 三项服务初查均运行、HTTP 健康可达；未重启服务、没有触发任何 GPU、云端媒体生成或新 DA3/CAST 推理。

## 正式接口发布与验证

1. `site_navigate('/canvas?mode=new')` 新建空白项目后，API `canvas_get_state` 校验 0 个节点/0 条连接与唯一 Project ID；搜索 WAR-101 已有项目结果为 0，避免重复建立。
2. `publish.py` 分四批在目标空项目上添加 **2 个 Markdown 主说明 + 9 张证据图片**；均带 `issueId=WAR-101`、阶段、研究性质、原始路径和 SHA-256；各阶段有实际 UTC/接口墙钟记录在 `stage-1..4.json`。正式 API 更新原生文本节点类型为 `markdown:doc` 并回读，合计 **11 个节点/7 条连接**。
3. CPU 深度连续性结果完成后运行 `publish_depth_guided.py`，只向**同一个新 WAR-101 画布**增加 1 张结果图、1 条连接并更新右侧结论 Markdown；回读 **12 个节点/8 条连接**。凭据仅从 Eric 受保护的本机配置读取，未在脚本/日志/Markdown 中明文落盘。
4. 刻意切换浏览器到 `/canvas` 列表，随后通过正式 `site_navigate` 返回新项目。重新读 `canvas_get_state`，确认仍是 **ID `coD6mFizSohl4Bl0sx_mm`、12 个节点、8 条连接**，验证客户端跳转重新进入后的项目数据保持。该检查不是另一设备/新浏览器 Profile 的独立灾备验证；没有导出项目 zip。
5. 画布像素级排版未做浏览器截图独立审阅；Markdown/API 读取对长正文做 **120 字预览压缩**（Canvas Agent 源码 `compactNode`），不能以该接口返回短内容证明浏览器真的丢了正文。对本地原始 Markdown 和发布脚本继续保留全文。

## 节点顺序与含义

| 位置 | 阶段 | 证据 |
| --- | --- | --- |
| 主 Markdown | 引导 | 背景、状态、CAST 未正式运行、审阅顺序 |
| S0 | 冻结输入 | 012 原 Qwen 图、DA3 深度、DA3 置信 |
| S1 | 椅子几何 | 第二轮多部件点云 overlay、第三轮人工 ROI 缩窄 overlay |
| S2 | 几何简模 | A 初始位姿、B 三局部锚点拟合；**A 不是原 Agent** |
| S3 | 失败证据 | 座面水平面混杂、GrabCut 扩张到桌下空隙 |
| S4 | 阶段汇总 | 数据、失败/不确定性、CAST 差异、下一步 |
| S5 | 追加验证 | DA3 3D 邻接约束 + 人工种子，仍误分桌下区域 |

所有结果图片来自已有 Eric 冻结本地实验证据，无新生成。数据层面的权威来源为 `docs/validation/WAR-101/` 各轮报告及 `docs/study/rodin-worldgen-cast-scene-reconstruction.md`；画布是**审阅副本和交互界面**，不替代源文件。

## 下一步

- 后续 WAR-101 只在这张独立画布追加必要实验阶段和结果，避免影响原有 WAR-96/WAR-37 项目。
- 优先验证真正的语义/实例 mask 与 DA3 三维几何融合：当前在 Eric 目标缓存路径未发现即用的 SAM / GroundingDINO / YOLO 分割权重；用户已允许按需安装**普通 Python 库**，但新模型权重/GPU/云端仍需单独授权。
- 在得到可信实例与相机标定前，不声称完整椅子姿态更准、不试图用未公开官方 CAST ObjectGen/AlignGen 直接矫正画面。
