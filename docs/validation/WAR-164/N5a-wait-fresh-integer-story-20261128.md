# WAR-164 · N5a — 《等一下》新整数 Workspace 重建

2026-11-28 · scoped PASS / Ready for N5b。Eric DCR kshell，隔离树 war-164-p05-20261128，当前ChatGPT直接执行。未改产品源码、未提交、部署、切换生产，不调用真实GPU/H3/Codex推理。

## 新建数据与来源
- 通过正式编译 CLI init/launch、构建版 Chrome、正式 owner HTTP/stdio MCP、operator story-create 由空根新建 ST1/C1。新 workspace namespace ws-4252a25c-f1ca-4b9e-a86d-45d4356a72de，根 ~/.local/share/canvas-lab-validation/WAR-164/N5a/workspace-r2/，同 profile/origin 重启使用 product.json，勿再次 init 或带 initialize-empty。私有角色凭据留在隔离根供后续继续，未进入冻结清单。服务和浏览器已停止。
- 源为 WAR-159/I4c/story 真实原Plan d8b8159b212f39d7bbcbe7c37cb18492923f625202eecb81f3923051eb134698，与原Blocking bundle中的director-package一致。只重写Plan/Scene/Revision及两Shot身份，逆置这些字段后完整JSON与原内容相同；原sourceSnapshots保留历史来源而非新执行证明，叙事说明中S01/S02为历史原标签。实体新建 E1/V1 女、E2/V2 男、E3/V3 庭院；SC1/V4，S1/V5，S2/V6，SEG1无版本，未创建TAKE。实体为按原subject创作描述的新文本对象，参考槽位通过来源清单与画布媒体核对，不宣称新实体-文件关系已实现独立领域绑定。3实体、1场景、2镜头、1段，6新版本。
- 原I4c seed与media只读：F1/F2/F3为原女/男/庭院，F4/F5为历史GPU静帧，F6为旧R2视频（原SHA 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb）；6媒体共5288231字节，真实Chrome上传、媒体内容摘要与原字节匹配，N/M/IT/F整数关系经正式MCP读回。历史静帧/视频仅普通参考媒体，标签区分，不创建新Take或旧成功回执。五张图片真实解码，视频DOM出现，未实际播放/听审。MCP创建文字说明，排布7普通节点及7专业视图；Rev0→10，重启读回相同图。
- 无旧DB导入。新持久状态 processes/tasks/attempts/plan_reviews/plan_decisions/risks/workflow_grants/generation_batches/resource_grants/take_choices/attempt_external_ids 等均0；Gate未批准，SEG1无生成版本。无真实provider启动。r1前11项通过后空SEG current返回null与测试假设不符，修正测试判定并新建r2，不改产品；r2 28/28、17899ms，正式构建版运行、MCP提交、新Scope、创作等价、媒体、视图、重启、无旧IDB/页面异常。SQLite8/8含两隔离根，累计4169源码逐项保持不变，原I4c4045/4045、前序4806/4806稳定证据，历史空WAL例外不变。

## 冻结及接续
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N5a/
- source-selection.json SHA256 2a96defb56c7ada48dfcc31f000340fcf3622d98917c182f4ee56ab569991dce
- workspace-r2/reconstruction.json SHA256 128cbb49196ff7df3e18992af9897e29954142d5245a9021c33fcb5dda9b7cd2
- 39文件 evidence-manifest.json SHA256 934964fd776b4851a6d90752f7d26ed537a40a9781505e3942f1e96c73a3e475
- rebuild-wait.mjs、workspace-r2/evidence.json、editor.png、domain-counts.json、product.json（无凭据）、frozen-authority/及frozen-idb/（停机复制），保留r1失败记录。不把后续可写的workspace数据库或profile放进冻结manifest；后续必须继续workspace-r2原根，保持已冻结副本不变。

N5b：先核查新SC1/V4、S1/V5、S2/V6、SEG1与源Blocking/参考图/handoff的实际专业契约适配。当前product.json使用既有只读源及旧compiler pins/handoffRoot，仅完成启动与内容重建，不能假定原冻结handoff可直接作为新执行输入；明确新scope所需来源与新冻结参数，绝不复制旧成功Attempt或授权。开展必要CPU/离线编译与受控执行验证，真实模型/GPU/H3另行授权，专业审批与模拟授权遵循用户边界，不伪造正式创作选择。N5c同范围量化及用户验收，N6独立复核与用户批准切换。WAR-164 In Progress，WAR-159暂停。
