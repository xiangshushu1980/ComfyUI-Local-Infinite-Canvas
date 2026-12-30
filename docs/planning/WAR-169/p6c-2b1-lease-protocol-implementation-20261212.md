# WAR-169 · C2b-B1 · 共享租约协议实施及受控验收（2026-12-12）
状态：B1 PASS（独立候选基础协议与fixture），用户明确批准统一Lifecycle源方向；尚未完成B2生命周期接线、B3图形准入、B4回归或C2c独审合并，不得启用实际Strata/替换PI。
## 本次代码
隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-169-p6-c2-20261212，分支同名，commit bf620570fafe60caa6b3a59283651a5b9a4f3e2c，3个新文件/418行。main仍0d7064ab85b449fd67469b034720afe71e950379，双方clean。仅一次本地候选提交，禁用commit hooks避免未知执行副作用，无push/merge。
- packages/server/src/models/strata-lease-protocol.ts：显式注入IO/leaseFile/caller，无默认生产路径或真实HTTP。严格验证UUID、owner、单gpu:0、到期时间、caller/serviceId/PID/bootId/pidStartTime，读实时Hive占用，核对排他与完整身份。以已有DirectorLoopLock的继承fd flock模式实现稳定锁inode，非阻塞尝试/有限等待/取消；父fd持锁，进程退出自动释放。拒绝符号链接、非私有权限、多硬链接、锁inode替换。不删除稳定锁。文件原子写/同步，保留Hook v1指针；按租约ID保留独立恢复记录held/release-intent/released。publish/renew/release在共同writer锁内核对。DELETE未确认保留记录、指针，可核实有效后续租重试；丢ACK仅以Hive确证原ID消失收口；不删除新所有者指针。旧租约过期不能发DELETE。终态证明由Lifecycle提供，B1不操作模型、不实现ownerAlive/真实获取/真实执行。
- scripts/strata-before-load.mjs：从WAR-179恢复为原样tracked源，SHA fbe0a9dfcf84098c494645fd935fda53098b9f26be3f75f61f9d467d47832d2b 与现场Hook完全相同，未替换安装文件。
- strata-lease-protocol.test.ts：纯fake Hive与临时私有目录；真实两个进程flock竞争/SIGKILL释放与inode不变；取消等待；身份不匹配、外部同前缀/PID复用、无元数据、过期、多GPU租约、错误renew ID；DELETE失败/ACK丢失、终态不明、旧owner清理、新owner并发publish；原版Hook独立子进程连接仅随机回环端口模拟Hive，验证Canvas/PI两种caller v1凭据可用、竞争和过期遗留指针拒绝。13/13 PASS（0 fail/skip）。初版12项日志、原Hook兼容后13项、最终13项均保留。
## 验收边界
本次不声称现有旧PI writer已获得共同锁。真实启用必须先确保两个writer升级同一协议，受控并发中验证共享锁与Hook；单边升级不安全。当前Hook仅证明租约匹配/独占，不能代替调用者权限或模型真实终态检查。B2必须接入进程身份实际探测、acquire intent与丢ACK恢复（publish仅用于已确认acquire）、持租约后重读health、操作前复核、续租生命周期及清理终态，不能将B1文件记录当真实GPU授权；proveTerminal须仅验证终态，不承担卸载副作用。暂不修改外部caller、Hook部署、600s策略、模型配置/Hive，不增加Controller。B3须保持图形行为及安全释放与计算准入分离。B4/C2c运行原104项、扩展故障回归及独立代码复审；B1本轮未重跑整套104项，不宣称新代码通过完整验收。
## 类型诊断
首次tsc出现新模块Stats重载类型错误10项，修正明确Stats类型后再次tsc，候选与main输出逐字节一致（两者exit2）。基线当前3个现存诊断：professional-usage.ts、server/models.ts、server/storage.ts；无新增诊断，未修无关旧问题。保留首次/最终日志。
## 正式状态及下一步
Web19456、SIWC427、Strata33427 active/NRestarts0；health正常；当前gpu:0仍归strata-caller。原PI bundle 2641ecf0c30d4c30407e4e28be370cdf449c1d1267a18b142eae68af0b98ab06 和Hook SHA未变；未实际运行模型/GPU、未修改外部配置、生产数据、部署、租约。下一C2b-B2在该commit基础上选择性吸收并修复Lifecycle，使用B1协议和fake IO，仍不接入生产启动器。若涉及真实外部切换、Hook部署、资源策略或GPU测试，另行停靠用户确认。
