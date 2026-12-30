# WAR-169 · C2c-R3c · 离线恢复、固定 SHA 构建及 PI 迁移边界（2026-12-12）
状态：R3c 限定 PASS，R3 定向修复完成，下一 R4。C2c 仍不得合 main 或部署。
## 输入及旧版复现
R3b 7adab9eccd0488283538a513a08bb5be8e67a0ea，main 0d7064ab85b449fd67469b034720afe71e950379。依据 R2 A/C/S 原始审阅及 R3b 检查点。
- 中断 journal 写入模拟：在线拒绝，旧 offline archive 尝试解析不完整 JSON，测试失败（exit1）。
- 原 build-gate.sh 接受 HEAD，实际隔离打包成功（exit0，7/7 exports、5/5 package hashes），证实 SHA 正则在 && 左侧不强制退出。
- PI idle 空字段漏报未在现场证实为缺陷，按 R2 裁定防御性兼容。服务 deactivating 或 socket stopped 下身份拒绝是原有安全边界，不放宽。
## 修复
- offline archive 在共同锁下仅识别 privateWrite 已知 journal 目标（lease UUID、两个 caller acquire、handoff、offline-recovery）加 UUID.tmp 后缀；要求同 UID、私有 regular file、单硬链接，保留原始字节而不解析，不作为已提交证据。在线 handoff 继续拒绝临时残留。已提交 acquire intent 一律禁止封存；未知名字、链接、目录、开放权限拒绝。仅修 R2 的 journal 残留，不扩展为通用清理器。
- build SHA 格式与精确 commit 存在性分开强制检查，先于输出目录创建。拒绝 HEAD、短 SHA、branch、不存在完整 SHA，均 exit2 且无输出目录。有效完整 SHA 两次隔离构建逐文件一致。保留原依赖固定、源清单和包校验。
- systemctl PI 字段查询显式 --all，并拒绝重复/缺失字段，保留严格触发关系与状态；fixture 走实际 piLaunch 解析路径，idle→running→idle 及错误 trigger、缺字段、重复字段、socket stopped、deactivating 均覆盖。现场只读 active PI/socket，不停真实服务。
- README 修正切换/回滚：先在 submitter 侧停止新任务，确认无在途工作，仍有效的 PI service/socket/activation 下完成自有卸载及权威释放、空 GPU/Hive 核实；然后停 socket 再停 service，禁止双 writer。意外 SIGTERM 不等同可确认释放，维持严格身份/持久证据；不增加 Controller 或 ingress gate。真实 quiescence 的实施与核实仍是部署前提。
## 验收
候选 edb62a109b1d6c3f14302e2eeeebd85ef72d4380，6 文件 138 新增 16 删除，main 不变，两树 clean。定向 47/47，资源 Server107/107 + Gateway75/75 + PI3/3 = 185/185，旧179项测试名称全部保留、6新增、0 fail/skip/cancel。tsc exit2，与 R3b/main 原三诊断逐字节一致。完整 SHA 候选包两次 diff -r 无差异，7/7 导出、5/5 包 hash 校验，保存在 evidence/p6c-2c-r3c-20261212-pQ7DkG/candidate-package/，未安装。测试使用独立 HOME/TMPDIR、mock HTTP/systemd、CPU fixture；未执行真实 GPU、真实 Hive 写入、正式服务停止/重启、部署、激活或修改外部 PI。服务 PID/NRestarts 及旧 PI/Hook 指纹与 R3b 一致，GPU 仍 strata-caller。
限制：意外 shutdown 验证的是模拟身份拒绝与 gate 持久 custody，未真实发 SIGTERM 给运行服务；没有自动保证所有外部提交者静默的机制，需部署前核验。R3b 的固定端口/单元非原子窗口及未知启动恢复继续留 R4 独审。R4 须复跑原104基线、全量185资源及附加回归，固定最终 SHA 候选包及 Astra 6.3 Medium 增量独审，依据结果决定是否进入 main 整合；真实部署另批。
证据 evidence/p6c-2c-r3c-20261212-pQ7DkG/SHA256SUMS。
