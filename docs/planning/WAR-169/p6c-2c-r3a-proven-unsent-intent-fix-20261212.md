# WAR-169 · C2c-R3a · 确定未发送及明确拒绝的意图修复（2026-12-12）
状态：R3a限定PASS，下一R3b（Tela实例归属及占用校验）；C2c仍TARGETED-REVISION，不合main、不部署。R2四项P1中的三项已实现定向修复，待R4独审及完整回归，剩余Tela P1及P2仍待处理。
## 冻结版本与故障复现
R2冻结39308f7e1f8a23e528d12e38085be30f838562d4；在该旧代码上仅增加故障注入测试，Strata第二次身份核验失败（零POST）、Hive明确409后占用查询失败、ComfyUI最终verify在实际send前失败均2+1/3按预期失败：实际pending acquire仍存在或unresolved prompt仍存在。日志strata/comfy-reproduction，exit均1。未对实际GPU/Hive发写入。
## 修复
候选提交370f2b1615bb134bf7d5f86db4a2073adac4756d，main0d7064a不变，两树clean。
- strata-real-io.ts：保留持锁意图后的最终contract.identity核验；仅这段pre-transport失败标记definitelyNotAcquired=true（cause保留），不将运输阶段的普通异常、超时或取消当成未发送。原精确HTTP409+RESOURCE_BUSY分类保留。
- strata-lease-protocol.ts：可信适配器明确未发送/未接受证据优先于可能失败的findAcquired；持共同锁先恢复原handoff，再清理本次intent。恢复期间intent仍阻断两个caller和图形准入，若恢复写入失败保留意图。其他失败仍需精确对账，不因空占用判断未发送、不重发。信任边界是内部适配器的明确分类，不扩大到未知HTTP响应。
- hive-execution-gate.js：持久intent后独立final verify/payload准备的catch，只移除确知尚未调用send的最后attempt，并持久保存后进入普通twoIdle/verify/cleanup；不抹除前面已终态receipt。持久化settlement失败则恢复内存attempt并标reconcile，保留租约、禁止新计算；真正调用send后的异常仍进入原unknown/receipt recovery。崩溃发生在未持久化settlement前仍保守，不声称自动解决所有未确认意图。
## 验收
3/3原故障复现修复后通过，另增前一terminal receipt不丢失、settlement持久写失败保持custody两项。完整受控资源回归Server91/91、Gateway75/75、PI3/3，共169/169，0 fail/skip/cancel；tsc与main原3诊断逐字节一致，两者exit2。测试使用独立HOME/TMPDIR、fake fetch/provider/loopback，不操作真实资源。R1最新164项基础新增5项；原104基线及附加回归不重复统计，R4重跑。未执行独审delta或最终候选包重建，留R4。
## 现场和下一步
实际服务身份与占用见只读证据；原PI/Hook指纹与R2一致。未签发激活凭证、未重启服务、未更改生产配置或资源租约、未合main。下一R3b优先复现Tela启动前失败/外部同名单元、启动ACK丢失、运行实例替换等，唯一每run身份与实际InvocationID必须在render/stop副作用前核验，不能仅依靠GPU租约；保留原固定端口/Tela API、取消进度、正确失败后恢复路径。处理严格占用map key/id与字符串resources校验。之后R3c离线临时证据/固定SHA/PI停机顺序及兼容性，再R4完整回归和独立增量审查。真实部署和联合GPU测试仍需用户另批。建议新对话接续R3b，以Linear和本报告为准。
