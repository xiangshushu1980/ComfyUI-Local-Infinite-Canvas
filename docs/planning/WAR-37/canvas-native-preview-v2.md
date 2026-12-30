# WAR-37｜Canvas 原生交互优先：v2 纠偏与可运行插件预览

日期：2026-11-17 · Eric。用户指出独立 HTML 不符合目标：交互必须进入 Canvas，必要时补充 Agent 内的跳转操作。**从此独立 HTML 仅是信息架构参考，不再作为默认体验验收入口。**

## 设计修正

- **D1 保留**：横向 Shot 专业节点、选中后的详情、轻量 Story Basis。现有 Canvas Plugin API 提供 Content 与 Panel，可全在画布运行，但 **Panel 是节点附属面板，不是固定右侧 Sidebar**；这属于 WAR-42 的正式布局集成缺口。
- **D2 保留**：Beat/Shot 顺序、Action 与状态连续性仅作语义展示，不产生 CanvasConnection，不触发生成输入。
- **D3 保留**：候选、actual Diff、专业 Check、正式 Gate 和 No-change 不造版本都由 WAR-35/42 负责。插件仅只读显示，不伪造审批。
- 不修改现有 Web、Canvas Agent、Director 生产源文件、WAR-35 Schema、R2 文本、用户真实 Canvas；新增 WAR-37 测试插件和一个未在插件自动清单中的开发资源入口。

## Canvas 插件组成

| 节点类型 | 展示和交互 | 证据与限制 |
| --- | --- | --- |
| war37-director-preview:beat | Beat A（Shot01–02）、Beat B（Shot03）、Beat C（Shot04）的总览和选镜；一个明确按钮创建四个 Shot 和 Story Basis | 仅 UI 演示 Beat 分组；R2 没有正式 typed beatRefs |
| war37-director-preview:shot | 真正 Canvas 节点 ×4；Why、观众证据、Camera、接缝；上一镜、下一镜和专业详情按钮 | 文字与摘要来自 WAR-90 Pilot R2，完整 R2 原文在 Canvas Plugin Panel，非正式审批 |
| war37-director-preview:context | 林、周、唯一银钥匙 K、蓝夹、办公室及文本约束 | 只读引用，不建立实体数据库/Canvas Asset |

插件资源通过 Python 生成器 build_canvas_plugin.py 从已验证的 prototype-data.js 导出；模板 war37-canvas-plugin-template.js；产物 war37-canvas-plugin-preview.js。没有模型或媒体调用，节点声明 hasSourceHandle=false、resource=null；叙事顺序不会被 Canvas 当作生成功能的引用线。

## Agent 原生交互：已验证与未验证

**已验证**：在独立私有 Chromium 的规范 Canvas Origin 内真实加载插件，Canvas Agent 创建一个 bootstrap 节点后切换为已注册 Beat 类型；用户式点击创建四个 Shot + Story Basis；Agent 回读 6 个原生节点，保留稳定 shotId / pilotRevision / sourceSha，connections 为空；Canvas Agent 使用 canvas_select_nodes 真正选中 Shot02、Shot03，canvas_get_selection 回读一致；节点专业详情 Panel 在实际 Canvas DOM 中渲染成功。

**尚未验证**：Agent 自然语言消息中的 Shot 超链接直接完成 fit/select、正式项目与来源的结构化跨进程校验、用户现有浏览器的审美评审与长期恢复。源码中 AgentCanvasMention 目前主要是预览型引用，不是可直接操作画布的 Shot 定位卡；正式一键定位与固定右侧导演详情应留 WAR-42。

**17/17 PASS**：verify_canvas_native_preview.py；结果 canvas-native-preview-smoke.report.json。测试前验证 Agent clients=0，无其他已连接浏览器；仅对临时私有项目写入，测试后销毁临时 Chrome profile。没有运行 H3/白模或动用户正式画布。没有付费模型调用。

## Eric 规范画布中的实际查看步骤（手动启用）

1. Windows 浏览器打开 http://canvas.localhost/canvas；**新建单独临时测试画布**，不要把原有四镜正式审阅画布直接改成实验台。
2. Canvas 的插件管理 → 通过 URL 安装，输入 http://canvas.localhost/plugins/war37-director-preview.js 。此预览插件未列入 plugins/index.json，因此 **不会自动装入用户浏览器**。
3. 在创建节点菜单中添加“导演 · Beat 总览”，点击其中“在此测试画布创建四个 Shot 卡和 Story Basis”。
4. 在画布中点击镜头、上一镜/下一镜、“专业详情 / Review”，即可直接看真实 Canvas 节点；无需离开画布去 standalone HTML。
5. Agent 对话若要聚焦镜头，应先用 canvas_get_state 检查实际 projectId 和节点 metadata 的 shotId/sourceSha/pilotRevision，再用 canvas_select_nodes 选择解析得到的真实 nodeId。**禁止只根据 Shot02 文本猜选**。

以上用户浏览器的逐步手工安装流程仍须用户操作与审阅；Chrome 端到端自动化在私有隔离 profile 已证实插件与原生 Agent 工具互通。

## 下一步范围

WAR-37 以 Canvas 插件原型和真实 Agent 选择能力接受用户可用性审阅；不再把独立 HTML 作为主要交付。WAR-42 负责产品级固定右侧详情、聊天→Shot 直接定位、候选/差异/Gate、持久化恢复、异常处理与回滚；WAR-35 的正式契约仍是前置。

目前服务经本轮启动为 active（Canvas Web、Agent、Gateway），没有改 systemd 自启动和服务代码。插件资源仅供手动按 URL 安装，不影响现有 Canvas 节点类型的默认行为。Git 快照与 SHA 另在本目录 README 和 Linear WAR-37 索引记录。
