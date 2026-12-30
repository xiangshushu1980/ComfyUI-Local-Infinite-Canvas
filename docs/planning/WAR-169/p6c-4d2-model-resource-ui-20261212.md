# WAR-169 · P6c-C4d-2 · 模型选择及资源状态界面（2026-12-12）
状态：C4d-2 PASS（组件/模拟HTTP浏览器限定验收、构建通过）。C4d完成，下一C4e联合全量与Astra Medium独审，未经批准不合main。

## 固定输入及实施
输入fc01376354a716b7f40917fe3e7958e3c33935dd；候选727b0a2c31f06108bc066165bbbe5602d400670b，tree89f4b6a6635b555d5f86ad89a7ea79da2726d266；main d7213856e2c629769d042c7d01cc6cd39e2137f4不变，两树clean。13文件253新增37删除；C4d1原23/23证据复核。只改Workbench/Director插件UI及相关测试，未修改host/资源gate/业务协议/依赖/模型参数。
- 主会话首建委托服务端默认ChatGPT；管理入口在现有专业聊天标题区使用服务端候选模型，显式确认replace(selection)，使用原expectedRunId；保留历史与作品知识。绑定hash不匹配显示待核对，不自动重绑；本地未启用/忙/未知/配置错误不可选。Side/Node/归档只读模型身份，创建Side/Node不再携全局textModel，交服务端继承或默认；原Node面板因切换失去active对话时提供显式创建。当前主选择不是全局普通聊天默认。
- 正式Process/D7及operator读取purpose=coordinator的远程候选，保留现有正式任务选择和执行约束；已绑定本地或失配的剧本主会话明确要求先显式切换ChatGPT，不暗中替换、不送Strata；没有可用远程候选则不提交。角色变化清理operator旧候选。
- 顶部复用紧凑状态区域，Strata仅显示当前Canvas自有busy/resident/faulted；无状态/idle/disabled隐藏，不增加全局GPU数字、不声称idle代表GPU空闲。已知自有leaseId且canRelease、状态非过期，显式确认后POST exact expectedLeaseId；发送中锁定，冲突/失败显示受控提示并刷新，不自动重试；确认idle无lease才视为完成。
- 错误映射本地401/暂停/协议/资源终态不明，不触发订阅登录；完整回答资源警告明确不需要重跑。保留普通Agent、正式任务与原订阅恢复。
## 验收
Workbench首次256/256；最终261/261，原256逐名保留及新5。Director插件12/12（含2新增），服务器定向226/226逐名保留；均0fail/skip/cancel。Workbench原类型诊断54行、server原3诊断逐字节相同；插件tsc exit0。实际Web生产构建成功（17.15s，chunk size warning保留）；插件build.mjs exit0并保存dist哈希清单。构建来自与提交一致的staged tree，非正式部署。
实际Playwright Chromium headless shell隔离组件测试16/16：默认/未启用/忙、取消/确认切换、Side/Node/history只读、忙/失败保持绑定、身份漂移、busy不可释放、取消释放、过期状态、冲突不重试、精确当前lease成功/隐藏、faulted可见及本地认证/完整回答警告。首次fixture未初始化storage，启动报错，保留失败；补startBrowser后PASS，无pageerror、无其他origin请求。测试渲染实际组件，切换回调/API采用模拟，未证明完整生产画布和真实资源释放；服务端真实HTTP+gate模拟已在C4d1覆盖。复现脚本、截图及日志保留。
## 下一C4e
固定候选，对比C3 510pass+17skip全量逐名、覆盖C4各专项、Workbench/插件、正式stage宿主与浏览器组合、构建及Astra 6.3 Medium独立审核；重点会话身份/正式Process边界/资源释放及故障、旧会话兼容、UI与服务端安全组合。若修订再回归，用户批准后才合main。C5运行路径/C6联合发布、生产activation/PI迁移/真实GPU尚未证明或实施。无真实模型/GPU/Hive写入/服务启停/部署/push/合main。五服务状态及外部PI指纹见前后证据。证据 evidence/p6c-4d2-20261212-M0IgVU/SHA256SUMS。
