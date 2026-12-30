# WAR-164 · R3c 用户验收未通过与范围偏移
2026-11-29。用户实际日常Chrome反馈：整体与原画布不同、卡片无连接、拖放松手后刷新等待、右侧Agent未连接。R3c 不通过；禁止按此前限定自动验收收口或清理回滚数据；WAR-159 I4d保持阻塞。
## 现场核查
- Eric kshell在线。17468真实TCP连接且health ready，配置agentEnabled=false、reviewerEnabled=true；因此控制服务在线不代表内置Agent在线。未修改配置、未启用推理。
- 迁移源rev18完整Graph包含9 view、6 node、6 asset、6 mediaFile、6 contentItem、1 canvas，无connection；仅普通节点资产/内容关联。此为接续前冻结证据，非用户操作后的实时Graph读回。
- P05 web/src/pages/canvas/integer-project.tsx 343行 vs 原project.tsx 4424行。新独立编辑器接入部分共享原UI；普通边绘制仅查nodes，connect解析node类型，directorNodes只并入树/小地图/选择，不能据此认定专业卡片连线恢复。
- 普通节点onDragStart/up、resize end与integer-director-views.tsx的up/resize end均在提交前清除preview，随后异步port_write，等待confirmedGraph/revision。存在松手回跳/等待的明确代码机制；未计量用户实际延迟。
- 内置agent未启用时仅说明Modal；实际IntegerAgentPanel要求agent port。原项目使用AgentPanel/LocalAgentPanel。显示状态修正不等于恢复Agent功能。
- R1/R2已记录多选、完整Undo/Redo、资产、插件等剩余缺口。此前定向PASS仅证明限定路径，不能替代原产品用户验收。
## 处理建议（未实施）
原需求为业务身份简化，不是重建产品。冻结当前候选，不删证据或专用profile，不继续扩展替代编辑器。优先重新审查原编辑器/原交互/Agent接线复用方案，将整数ID和权威存储能力作为底层适配；明确每项迁移阻塞与最小修复策略，必要时比较原编辑器增量改造和当前候选，避免重复投入。此前已验证整数域/分配器/短引用成果保留，不盲目整体撤销。以原I4c真实体验及原产品为对照，实际连线、拖放反馈、Agent、专业视图、日常Chrome恢复须用户验收；通过再决定收口。未改源码、服务、用户数据；本轮仅审计与记录。
