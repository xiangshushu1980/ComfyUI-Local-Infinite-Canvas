# WAR-164 · N4a-4b — 正式 Director 专业 facade 与 CPU / SceneMap 验收

2026-11-28 · N4a-4b1 scoped PASS；N4a-4b 剩余限定 N4a-4b2。Eric DCR kshell，隔离工作树 war-164-p05-20261128，ChatGPT 直接实施。未提交、合并、部署或修改生产。

## 实现
新增显式 operation allowlist 的正式专业 HTTP facade，复用现有 Runtime、域存储、Gate、资源与冻结证据，不重写底层。严格 ST/C 当前浏览器可信读回，owner、operator、reviewer token 分开，reviewer 通过显式配置启用且凭据不同。Plan/Revision reserve/edit/choice、Process 准备、workflow/batch、simulated lease、camera/offline 本地执行、Gate review/decision、Blocking/CameraPair、Attempt/Artifact、Take view/media/technical/director review/choice/history 均接入原方法。保留显式 reserve→CMD/decision→commit 及已有 replay 契约；拒绝非白名单操作、字符串业务ID、真实资源 lease、外部 H3/Codex dispatch。Native 仅准备，真实发送不开放。Take media 单独二进制返回，不塞入默认文本。SceneMap 使用可信配置源 project key、当前 SC/V 与 assetRevision，复用冻结只读 resolver，结果仍为候选而非认证目标。既有公开8 MCP工具不变，新专业 facade 尚未注册 MCP。

## 实际验收
- 首轮正式 Chrome/HTTP 30/30；最终版37/37，28693ms：fresh Workspace、实际operator provision、Story bootstrap、SC/V预留及Plan提交、S5/S9投影、父版拒绝、同CMD重放、Gate A/B受控隔离审批、reviewer/owner隔离、Process与workflow显式CMD重放、未审批CPU阻塞、冻结manifest typed refs、真实CPU PAN 97帧（未渲染，无真实GPU）、Attempt成功与Artifact适用性、SceneMap石桥真实查询和错误asset/Plan版本拒绝、无真实外发与真实lease入口、专业视图及重启一致。所有审批均为隔离样本，不代表用户对真实创作的审批。
- 既有正式HTTP/SSE/stdio MCP协议78/78，Agent build PASS，两个新副本SQLite 10/10 完整性/FK。Web源码未改，复用N4a-4a构建证据。
- 首轮接口成功后改为显式命令预留/重放并加入SceneMap，最终版重跑实际正式路径；未重复旧底层实验。4151前序累计源码中4149未改路径、2改动前版SHA匹配、2新增，4路径增量重建/反向检查通过。原I4c4045/4045、前序稳定证据4369/4369；已知历史空WAL缺失仍单列，无新增差异。
- 限定：实际正向验收集中在Plan/Gate/Workflow/CPU Camera/SceneMap。已接的offline compiler、Native prepare/batch/simulated lease、Take媒体/审片/选择、revision choice、Blocking/CameraPair 尚未完成正向正式transport验证，不能以本轮PASS替代；不额外发起真实H3/Codex/渲染。未重跑全Agent/所有旧浏览器回归。MCP工具注册与短上下文仍待N4a-5/N4b。没有生产修改。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4a-4b/
- N4a-4b-source.patch SHA256 39eec3fa6996ac1b7e00fe156a5f8ab7d4567bf40bde3ca0d1fdcc370e988b58
- source-manifest.json SHA256 f09287ac61c77f1bd6b750d5541fb977bf882c3d49139cf302c77c0dcafcfc00
- evidence-manifest.json 29文件 SHA256 d9b10a349f03de91843a19a29db3ad1d4b0527ce63d2443ada77e6182066c48f
- live-r1/evidence.json、live-r2/evidence.json、editor.png、protocol.json、sqlite-check.json、protection-recheck.json。

## 下一步
N4a-4b2：一次限定剩余能力正式接口验收，优先复用N2c冻结CPU/compiler及受控Take历史副本，不重复CPU PAN/Gate/SceneMap、不做新真实外部生成或商业级恢复。核对固定来源、批次/模拟资源、Take媒体/审片/选择及必要命令重放，实际阻塞才最小整改；不把不可迁移绝对路径证据伪装为有效。验收后收口N4a-4、进入N4a-5 Agent。WAR-164 In Progress、WAR-159 暂停。
