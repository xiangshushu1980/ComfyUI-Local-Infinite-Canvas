# WAR-170 · R4 标题与状态栏精简
用户反馈：标题不要作为普通正文，节点类型/标题应明显区分且节省空间；顶部连接、队列、显存用 SVG、染色、简化。
- 专业 Markdown 卡片使用一个常显顶栏：类型 SVG、业务标题、短引用。匹配的重复 Markdown 首行标题仅在呈现时省略，不修改权威内容、原文或节点存储。完整详情复用同一标题/只读 Markdown 渲染。普通节点保持原生名称编辑和渲染。业务卡片隐藏外部重复标题，类型名称/完整标题可通过 tooltip 查看。标题来源优先确定的业务节点 title，按类型去除重复 ref 和版本后缀，不猜测其他标题。
- 现有 SDK appearance 增加可选 titlePresentation: content，兼容缺省的原生标题显示；业务投影卡由插件内标题负责，不增加节点类型。
- 顶部工作流状态：连接 SVG 颜色区分已连接/未连接/读取中；队列 SVG + 运行/等待两个数字；GPU SVG + 实际已用/总量 GiB（显示 G），显存分级色。失效/过期使用灰色，保留 "~" 标识；不可用用 —，不能显示虚假 0。悬停完整数据/时间/分配器。复用现有 ComfyUI 状态接口及五秒轮询；不扩展 Tela 或改采样。无模型调用。

## R4 实施结果
- HEAD 4f4f8b5bb783783219e47098434a3111386dcd81；仅提交本轮标题与状态栏文件，未纳入并行 WAR-171 后端变更。
- SDK 13/13、Workbench 227/227、渲染插件 typecheck/build、CLI build PASS；Chromium R4 全回归 PASS（标题迁移、原 Markdown 存储不变、SVG 连接/队列/显存及正常/高占用/过期/不可用状态、R2/R3、回收/历史/刷新），0 模型调用、0 页面异常。既有 NG5 本地生成浏览器模拟回归 PASS（图片/视频关闭面板后回填、进度、断连过期、输入校验）；其旧 mock 最初不识别 NPC 状态轮询，补齐空 Agent 列表后通过。纯 Web 独立用例未启用。
- 部署前检测到并行 WAR-171 正在修改 tasks.ts/tela-tasks.ts/tela-lifecycle.ts，避免重启载入未提交后端，暂不复制正式插件、不重启服务。本轮构建完成，尚未全量部署。待 WAR-171 本轮提交与部署窗口明确后合并更新。
- 证据 evidence/script-feedback-r4-20261205/。

## 正式部署及推送
用户要求完整部署并 Git 提交推送。WAR-171 E2 已提交后，在无活动任务、工作树干净时，以 9a1faa6d0ba94166ed0df58fc696c0c2cdc6212a 部署 R4（含提交 4f4f8b5），更新正式 multi-format-renderer 插件、CLI UI，重启成功。实际 Chromium 检查标题与状态栏：7 个当前可见业务/原文标题均独立顶栏、正文无重复 H1；三 SVG，真实连接状态和队列 0/0、显存 0.4/24G；节点内容与版本 N@6 保持不变，0 页面异常。两库 quick_check OK。生产仍使用既有 ComfyUI，未启用 Tela 执行入口。
Git 已向自有公开仓库 xiangshushu1980/ComfyUI-Local-Infinite-Canvas 新建同名开发分支 war-159-i4e-v1-20261204，非强制推送部署 SHA 9a1faa6；ls-remote 核对一致，不修改 main 或官方 upstream。未纳入后续并行 WAR-171 E3 未提交文件，也未提交原始文档仓库其他修改。证据 deployed-smoke.json、push.log、remote-branch-after.txt。
