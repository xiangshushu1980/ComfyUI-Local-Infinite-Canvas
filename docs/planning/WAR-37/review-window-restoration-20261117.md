# WAR-37 · “刚才有新节点，现在看不到”排查与恢复

日期：2026-11-17 · Eric（Windows Chrome + WSL Canvas）

## 现场与根因范围

- 用户反馈：刚才在 Canvas 看到新节点，后来无法看见。
- 检查 Eric 时仅检测到普通 Chrome 窗口；此前用于 WAR-37 的专用 Windows Chrome（带隔离的用户数据目录）**已经不在运行**，其 19937 CDP 端口不可访问。具体由用户操作、浏览器退出还是系统回收导致关闭，**未证实**。
- 前次部署把本次 Canvas 项目存储在独立 Windows Chrome profile 的 IndexedDB。普通 Chrome profile **无法自动读取此项目数据**；因此“窗口关闭/切回普通 Chrome 后看不到项目”与当前架构相符。不能因此推断节点本身被删。

## 只读检查及恢复

1. Eric 本地确认专用浏览器 profile 路径和对应 `Default/IndexedDB/http_canvas.localhost_0.indexeddb.leveldb` 目录仍存在。
2. 使用同一 Chrome profile（未重建、未清空）重新打开原项目：
   `http://canvas.localhost/canvas/_dGusCaX_2zwHK0GxVquG`。
3. 直接查询**该浏览器**运行中的 Canvas Zustand store、插件 store 和节点 registry：
   - 项目 title = `WAR-37 · Director × Canvas · 专业镜头审阅`。
   - 项目仍有 **6 nodes、0 connections**，节点类型 Beat ×1 / Shot ×4 / Story Basis ×1；原 viewport 仍为 `x=75, y=260, k=0.69`。
   - `war37-director-preview` 插件 `enabled=true`；三个节点类型均在 registry 已注册。
   - Canvas DOM 实际显示专业 Shot ×4、Beat ×1、Story Basis ×1。
4. 使用 Windows AppActivate 将专用 Chrome 审阅窗口激活到前台（返回 true）。
5. Canvas 服务均 active，插件 URL HTTP 200。Agent /health 最初显示 clients=2，不能在未核对目标的情况下使用 Agent 写入，因此**本次未调用 Agent 节点创建、修改或重置**。

## 结论与后续

**数据未丢；恢复可见。** 本次根因只确认了专用审阅窗口已关闭，而非关闭原因。优先直接使用前台的 WAR-37 专用 Chrome 窗口；在普通 Chrome 输入相同 project ID，不保证可用，因为其 IndexedDB 不共享。

如需摆脱此问题，后续需评估把专用测试项目通过 Canvas 官方导出/导入转移到常用 Chrome profile（用户明确许可并核对目标），或者建立跨浏览器一致的权威项目存储/绑定。这是结构性产品工作，不属于本次只读排障，也不应对现有四镜审阅画布做盲写。
