# WAR-156 · G4c C3 重复维护

C3 PASS。沿用 C2 两臂和 C0 clean-control，冻结候选 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef，实验基线 a09429bf77dc3accae6ad6045273cf7f0f9df496。无新输入。ChatGPT 直接按候选 Skill 判断：已处理内容不重复阅读，未证冲突和无关 OpenRGB 保留 pending。

A-manual：Git status 5 项；实际复用 C2 审核记录（648 bytes），通过一次 sha256sum 核对五个当前文件，3 项已确认与旧 SHA 一致、2 项未决。仓库命令 2，输出 1281 bytes（另有上轮记录），进程 wall time 0.00518s。不新增 ledger。
B-pdocs：changes --checkpoint 一次，COMPLETE，46 unchanged、2 pending（1 added/1 modified），已确认三项不重现，revision 与 C2 后一致，输出 1880 bytes，0.14355s。筛选无需另读上轮审核记录；判断未决原因仍可利用已知任务上下文。
clean-control：同命令一次，45 unchanged、0 pending，输出 1116 bytes，0.13943s，revision 与 C1 相同。
三副本全文件 SHA、HEAD、Git index、cache/checkpoint 前后完全一致；均无正文重新阅读、修改、refresh、confirm。实验验证的全量 SHA 校验不算 Agent 阅读。真实 System Monitor 51 份源文件 SHA、HEAD、状态不变。

成本解释：小语料 Git+SHA 更快，B 的持久接受状态免去外部审核记录及人工筛选。5 个变化中排除 3 个（60%）不是实际 token 节省；同一 Agent 顺序实验共享上下文，非新会话盲测。两臂本轮都零正文重读，不声称新版更快或更省 token。进程时间不含 DCR/对话/完整实验校验。跨会话可靠性是机制推论，未做独立新会话实测。

下一步 C4：只在隔离 B 副本注入明确可验收变化与 SHA/revision 漂移、不完整范围，先冻结预期；验证失败前后检查点原字节一致，恢复后只确认已验收项，保留 C2 两个未决。不得修改真实项目或生产，Astra 0 次。

## 证据
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-repeat-probe.py SHA256 d71166567f073db6a1c3ecd59d74b18bb69e2a87214fdbd630ec9f5837773ca8
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-summary.json SHA256 8b3c062d3e483260a5c080395d4971830d403f44adc88b547a5cccc428c8cdd5
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-A-status.out SHA256 6d851663417757cbba6929aa6e3deb3d0280d304074e1b1a9ce36db3ea574a98
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-A-hashes.out SHA256 fb2fded9d42e94df6f50f9a6a760e15ae2f86244ce6c68c85c926fc34688e628
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-B-pdocs.json SHA256 bb122572e1daca2be8bb8d75e164e213b5dfe461a61e65e36c951b2cc62caed8
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c3-clean-control.json SHA256 a4855f3e67ba2b44e33a8cbe34850b4bdbeaeed769036fa0be986254ba9955fb
