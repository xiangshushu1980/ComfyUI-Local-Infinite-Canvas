# WAR-164 路线调整前 Linear 快照

{
  "id": "WAR-164",
  "uuid": "68fe3349-38e9-401f-8b71-d4a03ad150c4",
  "title": "Canvas Lab · P05 身份体系简化｜整数 ID、短引用与 Agent 上下文",
  "description": "## 目标\n\n在现有 Infinite Canvas 编辑器及 Canvas Agent 中完成整数身份、短引用和 Agent 上下文的产品接入，保持原有创作功能与交互，降低业务身份及上下文复杂度。验收通过后收口 <issue id=\"68fe3349-38e9-401f-8b71-d4a03ad150c4\" label=\"WAR-164\" href=\"https://linear.app/xiangshushu/issue/WAR-164/canvas-lab-p05-身份体系简化整数-id短引用与-agent-上下文\" />，恢复 <issue id=\"04ccc78c-c65a-48cb-acbb-3ac0ea9d7850\" label=\"WAR-159\" href=\"https://linear.app/xiangshushu/issue/WAR-159/canvas-lab-i4-用户验收与收口单镜修订候选比较与恢复\" /> I4d 视频创作主线。\n\n## 当前成果\n\n* 整数身份底层、Director 专业对象和执行链已完成分阶段验证（N0–N6）。\n* 原编辑器整数接线及专项回归已完成（R4b）。\n* R5c-Fresh 在全新 Workspace 的原编辑器 Story C1/ST1 上完成 N1/N2/L1、刷新/重开及真实 @N1 Agent + Director 上下文验收；两轮共 11 次 MCP 调用全部只读，旧 R5b 线程仍可读取。headless Playwright 技术验收 PASS；正常 Chrome 用户验收、原有功能保留范围及正式切换仍待完成。\n\n## 产品原则\n\n* 以原 I4c 编辑器及 R4b 实施成果为产品基线，复用现有卡片、连线、拖动、插件、Director 视图、Agent 聊天与配置。界面及交互变化由用户确认。\n* Workspace 内按对象类型独立递增正 32 位整数为权威业务身份，短引用由主键生成；沿用已确定的身份、版本、执行及证据契约，保留必要的技术身份和完整性约束。\n* 当前创作数据均为可重建测试数据，验收使用新建数据即可，素材按需复用；历史数据兼容不属于验收目标。\n* 复用已有 Codex 认证及 Canvas Agent 内置聊天通路。专业 Agent 使用独立会话；确需测试隔离时复用固定的已认证环境。\n\n## 下一步与验收\n\n1. R5c-Fresh 已完成：全新 Story/Canvas 的整数身份、短引用、卡片/连线、Director Plan/Shot、刷新/重开及真实 Agent @N1/Director 只读验收（详见 R5c-Fresh 报告）。\n2. 处理产品保留门禁：核查/恢复撤销重做、项目重命名/删除/导入、Asset/Free Card、PoseAtlas/外观、插件管理/非生成 host 操作与插件生成、基础生成的恢复或延后范围；不得静默删减原有功能。\n3. 准备正常 Chrome first-use Workspace/profile，让正常 Chrome 成为首次创建回执的浏览器，完成入口、图结构、刷新/重开、Agent 连接和 @ 引用验收。\n4. 功能范围与正常 Chrome 验收通过后，经用户确认执行正式切换和健康检查；再关闭 <issue id=\"68fe3349-38e9-401f-8b71-d4a03ad150c4\" label=\"WAR-164\" href=\"https://linear.app/xiangshushu/issue/WAR-164/canvas-lab-p05-%E8%BA%AB%E4%BB%BD%E4%BD%93%E7%B3%BB%E7%AE%80%E5%8C%96%E6%95%B4%E6%95%B0-id%E7%9F%AD%E5%BC%95%E7%94%A8%E4%B8%8E-agent-%E4%B8%8A%E4%B8%8B%E6%96%87\" /> 并恢复 <issue id=\"04ccc78c-c65a-48cb-acbb-3ac0ea9d7850\" label=\"WAR-159\" href=\"https://linear.app/xiangshushu/issue/WAR-159/canvas-lab-i4-%E7%94%A8%E6%88%B7%E9%AA%8C%E6%94%B6%E4%B8%8E%E6%94%B6%E5%8F%A3%E5%8D%95%E9%95%9C%E4%BF%AE%E8%AE%A2%E5%80%99%E9%80%89%E6%AF%94%E8%BE%83%E4%B8%8E%E6%81%A2%E5%A4%8D\" /> I4d。\n\n本轮以最小产品闭环为范围；真实生成留给创作主线，模型推理、正式切换及资源操作按当轮授权执行。\n\n## 资料入口\n\nEric 仓库：`/home/sean/projects/canvas-lab`。\n当前实施工作树：`/home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129`。\n\n* `docs/planning/WAR-164/D2-integer-identity-contract-and-plan-20261128.md`：身份技术契约。\n* `docs/validation/WAR-164/R4b-minimum-product-closure-20261130.md`：原编辑器接线成果。\n* `docs/validation/WAR-164/R5b-real-agent-readonly-20261130.md`：Agent 实际验收证据。\n* `docs/validation/WAR-164/R5c-fresh-story-agent-acceptance-20261130.md`：R5c-Fresh 新 Story、原编辑器刷新/重开及真实 Agent @N1/Director 验收。\n\n历史说明：此前替代编辑器及 R5c 旧数据复用实验路线已结束，历史资料保存在 `docs/planning/WAR-164/linear-description-archive-20261130-093901Z.md`（旧正文及元数据完整归档），仅供追溯；本正文为当前接续依据。",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/xiangshushu/issue/WAR-164/canvas-lab-p05-身份体系简化整数-id短引用与-agent-上下文",
  "gitBranchName": "xiangshushu/war-164-canvas-lab-p05-身份体系简化｜整数-id、短引用与-agent",
  "createdAt": "2026-11-27T16:02:45.301Z",
  "updatedAt": "2026-11-30T10:52:26.576Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": "2026-11-27T16:40:22.467Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "In Progress",
  "statusType": "started",
  "labels": [],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "00ecf41c-afe0-4bf0-87bd-4aad57b5fba3",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-27T16:02:45.301Z",
      "endedAt": "2026-11-27T16:40:22.488Z"
    },
    {
      "state": {
        "id": "74f0d674-ff58-4a2f-924f-6933280a3ee9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-27T16:40:22.488Z",
      "endedAt": null
    }
  ],
  "createdBy": "xiang shushu",
  "createdById": "143302bb-09e8-4eb9-a3b7-5b2a1e64479f",
  "project": "Canvas Lab · AI Video Director",
  "projectId": "972a148b-7f59-4054-b7d0-2f2de562d013",
  "team": "Synapse Flux",
  "teamId": "952de0c6-ca2c-43ca-afb7-cc6b85250093"
}
