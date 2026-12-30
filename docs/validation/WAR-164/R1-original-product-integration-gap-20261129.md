# WAR-164 · R1 原产品最小接入差异核查
日期：2026-11-29。用户明确修正方向：短ID升级原无限画布，不另造产品。R1 静态差异核查完成；R2 待实施，R3 待实际验收。N0–N6冻结成果复用，N7简化页降级为诊断入口；旧N7b直接收口计划被替代。

## 现场与证据
Eric kshell Online；主仓库 /home/sean/projects/canvas-lab，实施树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067（累计未提交）。读取 D2、N6-R2、N7a 原文、两Skill和远程控制约定。N6-R2 Ready/P1=0/P2=0/P3=2，4169路径为前序冻结证据，本次不重验全量。Linear WAR-164 In Progress，blocks WAR-159（I4c PASS/I4d暂停），164近期评论查询空。
旧Web3000/Agent17373/Gateway8190健康200，独立unit canvas-lab-p05.service active；3318/integer-canvas.html 200，17468/health ready、externalDispatch=false、browserRead=true/browserWrite=true。browserStorage=false是协议常量，不表示Chrome未初始化。配置agentEnabled=false/reviewerEnabled=true。用户已报告初始化C1；本轮ss查询17468无ESTABLISHED，9228本地CDP不可达，owner API查询被工具拦截，未独立核实当前浏览器绑定或Graph内容；不重建C1、不启动/重启服务。原根/profile/媒体和实验根保持。
核心源码SHA256（本轮实读）：
- web/src/pages/canvas/project.tsx 466c793c15cfb50afa8ecff996eb9154a4374607c735f7f6f3a99ab272ff1093
- web/src/pages/canvas/integer-project.tsx 32685be141ee25b6b052f9f56d1e590db39090582fb8ccb039455511ac0344b4
- web/src/stores/canvas/use-integer-canvas-store.ts 6d479594a2e5ec4276436b16b48181e418956bc16ce8a70d0cbefa5cfb5391a4
- web/src/integer-main.tsx a600129b0b11cffd76d166b25abb461eb252883cd1f9cb43fd7a64a478a99034

## 直接差异
原 router.tsx /canvas/:id -> project.tsx 4424行（原产品页面）；integer-main.tsx -> IntegerCanvasProject 193行（诊断/候选页）。原 project.tsx 170–260 使用旧useCanvasStore、local state、旧Agent store；574–623恢复旧snapshot，688整图updateProject、701 viewport旧存储；808及后续大量nanoid创建；996/1017旧Agent Bridge/PluginHost；4027–4424原侧栏、顶栏、工具栏、缩放、节点操作、DirectorLayer。不可直接切换原router或只换store：会恢复旧writer、随机ID、同步创建和旧协议。
整数页复用 InfiniteCanvas、CanvasNode、ConnectionPath、NodeCreateMenu、CanvasProjectCardSurface，具备短引用展示和整数拖拽/resize CAS。127–163顶层Revision、重读、保存标题、添加节点、复制/删除、媒体/聊天/Director controls为诊断式布局；165–185单选、禁用context menu、onContentChange=noop、无原侧栏/工具栏/缩放布局。viewport为局部state，刷新重置，需按原语义独立保存UI偏好；不能将布局索引变成业务ID。
新Store/Port（221行）read/create/edit、Graph/records、writeBlocked、apply/applyAgent、媒体/复制/ZIP、专业targets/version/activity/reviseLens已具备；integer-main ProductEditor持有可信reader、graph_changed reload、连接生命周期。保留这些权威，不引入第二writer；已有nref/edgeView是确定性展示投影，不是双身份映射。
原CanvasTopBar/CanvasToolbar/CanvasZoomControls/Minimap/CanvasSelectionToolbar/CanvasNodeContextMenu/CanvasNodeHoverToolbar以props为主可复用，但需确认具体回调和间接依赖；CanvasSidePanel直接使用旧AssetStore/uploadMediaFile/uploadImage等，需针对素材与节点树区分写入，不能原样挂旧writer。原DirectorLayer依赖旧pluginHost和旧snapshot；保留原专业卡片位置、交互和展示组件，接IntegerDirectorViews/Controls的typed target/version/activity，必要时复用原展示子组件而非旧HTTP。Agent原useAgentBridge不可直接复用旧transport，复用integer-product-read ProductReader及IntegerAgentPort/IntegerAgentPanel，接原入口、状态、定位；当前agentEnabled=false仅意味着内置会话未启用，连接验收与真实模型调用分离。

## R2 最小实现与明确缺口
1. 保留integer-main可信连接及store，分出正常产品呈现入口（旧布局/主题/组件、原有项目导航语义），诊断页原样留作验证。无需复制4424行旧页面；复用原UI和已有整数事件；技术状态移至按需诊断。不切换旧生产Gateway。
2. 原顶栏标题交互、左侧树、底部工具栏、缩放/小地图、节点双击创建/编辑、焦点/多选/连线/拖动/四角、媒体导入、复制删除等接整数apply/typed drafts/批量CAS，UI临时状态与业务状态分离；按实际I4c功能核对而非全项目审计。旧画布快照式Undo/Redo、多选、free-card/plugin、素材库、旧生成/媒体变换并非已有整数等价（现有undo_delete仅最新删除，generation受控）。不得用空回调、静默禁用或旧writer伪装等价；本轮先列为真实差距，优先I4d所需与普通基础操作，其余确需额外底座时明确剩余限制和是否阻塞，不借机重建整个产品。原生产入口保留其完整旧功能但不能宣称新入口已具备。
3. Director专业卡片接同一Graph/VW及ST scoped targets，保留I4c标题拖动、焦点、四角、引用和版本内容；原媒体按来源显示，旧Take不能当新Take。Agent沿正式整数协议，验证实际连接/选中定位/读回及短ref；不为测试调用模型。
4. R3仅补测此次接线：原布局/交互真实Chrome，C1当前状态先读，必要时导入已校验媒体和专业视图，刷新/重开同profile、短ref、Agent基本连接、无旧writer/随机ID新增；定向TS/build及影响路径回归。原I4c五项体验为基准。旧环境保留、可停独立unit回滚。若实际功能回退仍存在，不能宣称全部产品接入PASS；不重复N0–N6全矩阵、无GPU/H3/租约/真实Codex推理、无I4d正式修订。R3通过后才收口164并解除159阻塞，I4d CPU基线和用户S2修订属于后续主线。

## 结论
R1 scoped PASS（源码差异与实施边界清晰，不代表产品运行验收）。下一步R2原UI接线。仅本报告及Linear接续更新，无业务源码、服务、画布数据变更。原冻结证据不覆盖。
