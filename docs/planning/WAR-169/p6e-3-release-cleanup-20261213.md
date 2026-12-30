# WAR-169 · P6e-3 发行版本清理执行记录

日期：2026-12-13

## 结论

发行目录从 18 个清理至 2 个。保留当前正式发行和上一版回滚发行；其余 16 个历史发行目录均已核实可从 main 历史与对应 lockfile 重建，且没有服务、配置、脚本或活跃进程依赖。六个未纳入 Git 的 WAR-173 H3 参考素材已独立归档后，才删除旧发行目录。

本批实际增加可用空间 16,683,728,896 bytes（约 15.54 GiB）。未修改正式服务配置、runtime、停写备份或 Strata Caller。

## 保留的发行

### 当前正式版

路径：
/home/sean/.local/share/canvas-lab/releases/unified-f10f254-war169

- commit：f10f254fdf2aaaf5f379237e3fc47300edc6ffc1
- RELEASE-MANIFEST 指向该 commit。
- RELEASE-SHA256SUMS 共 392 项，清理后再次验证通过。
- Web 与 SIWC systemd 服务直接指向该版本。
- 当前正式运行入口保持不变。

### 上一版回滚版

路径：
/home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187

- commit：0d7064a（完整 SHA 可由 main 中该 commit 前缀解析）。
- package.json、pnpm-lock.yaml、hive-execution-gate.js、server index 等关键源码与 Git commit 对应文件 SHA 一致。
- 作为完整独立发行快照保留。
- 相关停写备份另行保留在 maintenance-backups/war169-p6e-20261213-iOHalI。

## 删除前核验

- 18 个发行目录的 commit 前缀全部解析成功，且均为 main 祖先。
- 18 个发行目录中的 package.json 与 pnpm-lock.yaml 均与对应 Git commit 完全一致。
- 当前正式发行的 392 项 checksum 验证通过。
- 旧发行与当前版比较（排除 node_modules、dist、cache）后，发现的旧版独有文件只有 H3 示例媒体及 multi-format-renderer 的 GUIDE/icon。
- multi-format-renderer 的 GUIDE.md、icon.svg 与当前源码逐字节一致，可重新生成。
- 旧版 runtime-logs 没有独有文件；当前版与回滚版的两份日志内容一致。
- 对 systemd、用户配置、启动器、项目部署脚本进行精确名称搜索，没有发现待删除发行目录的活动引用。
- 对 /proc 的 cwd/root/exe/open-fd 进行检查：没有进程使用待删除的16个目录。Web/SIWC 使用当前正式版；另有一个旧 DCR 只读会话 PID 266899 位于保留的回滚发行目录，没有终止。
- 当前服务定义没有改动；Web、SIWC 均 active，health 为 ok=true、protocolVersion=12。

## 已删除的16个历史发行目录

| 发行目录 | Git commit 前缀 |
|---|---|
| chat-refs-2964b16 | 2964b16 |
| d5-667230d | 667230d |
| d5-667230d-elevenlabs-0871885 | 0871885 |
| d5-667230d-elevenlabs-a57b496 | a57b496 |
| unified-35337aa-d7 | 35337aa |
| unified-88126db-d6-novel | 88126db |
| unified-90ae2b8-war174-i7r1 | 90ae2b8 |
| unified-99d35ae-d6-recovery | 99d35ae |
| unified-a57b496-reference | a57b496 |
| unified-a691e86-war175 | a691e86 |
| unified-a8e80cf-d7 | a8e80cf |
| unified-acaeb9a-canvas-init | acaeb9a |
| unified-bb294dc-d6-identity | bb294dc |
| unified-d307882-war174-node-context | d307882 |
| unified-de6ba96-d7 | de6ba96 |
| unified-eb3c1fd-reference | eb3c1fd |

删除采用逐目录 rm -r，路径为明确列举的16个候选目录；未使用全局通配清理、git clean、git gc 或 prune。

## 唯一素材保护

六个 H3 示例媒体文件没有纳入 Git 跟踪，当前正式发行也不包含它们。它们在多个旧发行目录中的 SHA-256 完全一致。

已归档至：
/home/sean/.local/share/canvas-lab/archives/war-173-h3-examples-20261213/

归档包含：
- staff-ref-1.png
- staff.mp4
- wait-ref-1.png
- wait-ref-2.png
- wait-ref-3.png
- wait.mp4
- README.md
- SHA256SUMS

六个媒体文件合计 6,745,018 bytes；归档后逐文件执行 SHA-256 和 cmp，均通过。未来如需使用，只需复制回候选工作树的 packages/workbench/public/h3-examples/，不需要恢复旧发行目录。

## 删除后验收

- releases 根目录只剩 unified-f10f254-war169 与 unified-0d7064a-war187。
- 发行目录实际占用约 2.2 GiB。
- 本批释放 16,683,728,896 bytes（约 15.54 GiB）。
- runtime 保持约 139 MB。
- maintenance-backups/war169-p6e-20261213-iOHalI 保持约 139 MB。
- H3 素材归档约 6.5 MB，SHA256 校验通过。
- 当前正式发行 392 项 SHA256 校验通过。
- Web、SIWC active，health 正常。
- 未修改正式服务、配置、创作数据、Strata Caller、当前正式发行或回滚发行。

## 恢复方式

- 当前正式版：继续使用 unified-f10f254-war169。
- 回滚版：使用 unified-0d7064a-war187，并结合 maintenance-backups/war169-p6e-20261213-iOHalI 中保存的服务配置/原始数据快照恢复。
- 其他历史发行：从表格中的 Git commit checkout 对应源码，使用该 commit 的 package.json 与 pnpm-lock.yaml 重新构建；WAR-173 H3 媒体从独立 archives 目录恢复。
- 不应将 runtime 与 release 混合恢复；创作数据始终独立。

## 下一步

P6e-3 发行清理完成。进入 P6f：
1. 固化唯一正式开发主线和候选工作树规则。
2. 固化当前正式发行入口、上一版回滚版与独立 runtime 的边界。
3. 固化分支归档、H3 参考素材归档、发行保留/清理规则。
4. 建立项目任务索引与运行时 releases README。
5. 最终核对六个工作树、八个本地分支、archive ref、两个发行目录、runtime、backup 和正式服务状态。
