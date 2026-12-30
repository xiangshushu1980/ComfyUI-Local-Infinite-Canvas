# WAR-169 · C2c-R4a · 最终定向整改及验收（2026-12-12）
状态：候选技术 ACCEPT（受控回归及独立增量审核）；待用户确认 main 整合。生产部署、激活、PI 迁移和真实 GPU 联合验收仍须单独批准。
## 冻结及复现
输入 R4 edb62a109b1d6c3f14302e2eeeebd85ef72d4380；候选 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5；main 0d7064ab85b449fd67469b034720afe71e950379；两树 clean。7 文件138新增11删除，未合 main。R4 59 份证据先校验。旧代码新增故障注入5项全部按预期失败：Comfy intent rename前/后2项、Strata definitive pre-dispatch/409恢复写失败2项、Tela key读取期间替换导致一次HTTP请求1项。
## 修复
- Comfy 初始 intent persist 纳入已有确定未发送 settlement try，send 保持在该 try 外；失败移除当前 attempt、保留旧终态 receipt，持久化成功才正常清理；settlement失败仍保守保留 custody。真实 rename 前后、首次/已有前序 receipt 四种组合验证零新增发送和后续准入。
- Strata 在共同锁及 durable blocked handoff 下，仅可信 definitive nonacceptance 先 clearIntent（unlink+目录fsync），再次核锁后恢复旧 proof。clear失败不恢复，清后恢复失败保守 blocked，可授权离线封存；unknown POST 仍不重发不清理。两个确定拒绝分支均测试恢复 rename 故障、在线拒绝、授权离线恢复及随后另一调用方准入；另测 intent unlink失败仍禁止封存。未真实杀死生产进程，故障注入模拟中断状态。
- Tela health 可选 beforeRequest 透传 json，ready 提供 assertListener，确保 API key 读后和 HTTP 前再校验 invocation，保留返回后检查；替换注入零 HTTP，拒绝外部 stop。OS检查到实际连接间非原子窗口仍为既有约束。
- PI 意外 deactivation 测试重新构造 protocol 并要求持久 recovery 记录存在、身份校验及明确未决 phase；不再允许 undefined 假通过。
## 回归与复审
定向83/83。完整7套原命令：Server基线52、Director基线52、Server资源111、Gateway资源79、PI3，全通过，核心297/297、资源193/193（R4旧185全部保留、8新增）。附加35项18通过17原条件跳过，总332项315通过17跳过0失败/取消；通过名称逐项对照无遗漏。tsc exit2，原三诊断逐字节一致。完整SHA两次候选包逐文件一致，7/7导出及5/5包hash校验，未安装。
Codex 0.177.1 / gpt-6.3-astra Medium，独立新会话只读ephemeral，真实exit0/turn.completed，27s，无工具调用。结论 ACCEPT：三项R4缺陷全部关闭，PI断言满足，无新P0/P1/P2；无需追加 corrective delta 或 Controller。独审仅静态增量，完整回归为随后独立实测。
## 边界与下一步
检查后生产服务PID/NRestarts及外部PI/Hook指纹见证据；未执行真实GPU、Hive写入、服务停止或重启、外部PI修改、部署、激活。候选技术审查通过不等于生产验收。建议下一检查点为main整合计划及用户确认：核对冻结差异、分支/工作树及回滚点，批准后才合main；另行制定协调迁移、可信激活及初始handoff、真实资源验收。证据 evidence/p6c-2c-r4a-20261212-0Ui9Kk/SHA256SUMS。
