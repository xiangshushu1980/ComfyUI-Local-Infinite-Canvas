# WAR-170 · E0c-R2 receipt 收口与 E1 owner 停靠（2026-12-04）

## 状态与范围
E0c-R2 receipt/N 一致性限定 PASS；E1 已完成真实开发环境、原生作品和授权入口准备，尚未实际执行 Script Process。E0 总体及 E1 均未 PASS，不进入 E2/E3。无 GPU、无新隔离环境、无权限绕过。基线 220af6db3007b72a709e7ece2bba2ecc85bf91ec；主线 war-159-i4e-v1-20261204；本次代码提交 fb91b43b93d16bc89b83167ba5ced1b4d36825cf，工作树干净。P1–P5 冻结 SHA 与 Linear 核对一致，原 R2/E1 文档不覆盖。

## 回执事务与状态
DomainStore 的候选持久化拆为事务内 helper 和公开事务入口；TaskStore 在既有 receipt/task SQLite 事务内触发 afterReceiptSettled；ServiceStore 仅对适用的 script receipt 验证源 S@1/预期 N 父版本并落 N 候选。候选写入异常回滚整个 receipt/task/N 事务，避免任务成功而知识缺失。无效 JSON 归 invalid_script_candidate；已确认的 native failed/interrupted 记录对应明确失败，未知传输回执仍未知，不盲目重发。UI 展示 reason。真实失败线程恢复/重试未证。
定向测试 1/1 PASS：成功候选、无效 JSON 无新 N、明确失败无新 N、模拟 SQL trigger abort 回滚且无成功回执/新 N。由于公共 receipt 路径修改，进行实际 Director 回归 119/119 PASS，34.745s；CLI build PASS（Vite 16.52s，存在 chunk size 警告）；插件 typecheck/build PASS。既有 server models.ts:153 HeadersInit 类型问题未重新处理。测试为受控证据，不是真实模型任务。

## 实际部署与新作品
Eric 的 kshell DCR 在线；Hotmail 无设备。仅使用现有开发服务、workspace/StoryRegistry、Web 3000 和 Director 17380。新作品采用既有产品 per-story 数据目录约定，非另建隔离环境。新画布 war170-e1-last-letter，故事 war170-e1-story，scope SC-SCRIPT。原生文本节点 war170-original；源内容为冻结示例两章四场正文原样截取，无注入 P2 冻结答案，UTF-8 655 bytes，SHA256 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465。源节点保存并回读相同，尚未 owner 导入 S@1。
现有本地部署 composition ~/.config/canvas-lab/native/director.mts 增加普通作品 runtime（RUN_ROOT/stories/war170-e1-story），同一 registry、同一 lookup 和授权边界，shutdown 停止两个 runtime；旧 war169-isolated-story binding 不变。无凭据内容读取或改写；此本地配置改动未纳入产品代码 Git。确认旧任务 active/waiting=0、clients=0 后仅重启既有 canvas-lab-web.service；MainPID 481261，health ok/protocolVersion 12，17380 listener。两作品 SQLite schema12，任务均0。原 Web 插件经标准 inspect/package 更新启用；generation 6fba2e8f303bbcd2ba934777e776312e；包 SHA d20e1366161a17799c75a880a5f97bd50e738e4ff0e8f925ece23c70f1181969；dist/client.js SHA 59ea085f4564508bd130ee94fd8c26a0b9b5b2222824f4bd97935e0dbda7a4ae。

## 真实浏览器证据与阻塞
访问 http://canvas.localhost/canvas/war170-e1-last-letter 。Playwright 实际打开新画布、AI Director→读取业务状态→剧本分析 E1（开发入口），刷新、读取到 ChatGPT Plan · gpt-6.1-terra / gpt-6-luna。浏览器关闭并重开，1→1 原生源节点位置、尺寸、内容不变。真实 owner 未输入，导入选中原文 S@1 与 Process · 剧本分析按钮禁用；无真实模型调用、无 S@1/N 入库、无 Process/Task/Attempt/专业产出。此前 disallowed 特权验证脚本不重复执行。原文重开 PASS；N 投影、章场收合/原文定位/@、真实成果布局重开均未证。截图仅为入口与源节点重开，非真实分析结果。

## 接续操作（正常 owner UI）
在 Eric 浏览器打开上述 URL，选中原文节点；AI Director→读取业务状态→剧本分析 E1（开发入口），在本地 Owner token 字段完成现有授权（不要向聊天传送凭据），导入选中原文 S@1，读取模型并选择 gpt-6-luna，点击 Process · 剧本分析。随后以实际 Process/Task/Attempt、归档、Skill、S@1/N 版本、token/耗时、真实投影与布局重开证据继续验收；不提前进入 E2/E3。无需重建作品或重复已完成回归。真实产出达到人工体验标准才停靠。

## 证据
相对目录 evidence/e0c-r2-e1-receipt-20261204/；SHA256SUMS 记录原始文件哈希。e1-entry-awaiting-owner.png：f4cc1344e4f633c74c04a5c929251b7b97bf6f140e8a9773c3623be2cace860f；e1-source-reopened.png：c2c566317526ee6e5817cfc20c168f3b90803c3433c6cc868d9c65842b6c9202。browser-entry-result.json 为实际入口/重开读回；realCoordinatorSubmitted=false。冻结依据继续使用 e0c-r2-e1-implementation-checkpoint-20261204.md 和 e1-first-acceptance-outputs-20261204.md。
