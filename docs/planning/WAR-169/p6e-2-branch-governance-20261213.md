# WAR-169 · P6e-2 本地分支与引用治理记录

日期：2026-12-13

## 结论

完成本地分支、远端跟踪引用、tag、工作树绑定、合并关系、独有提交和 detached/unreachable commit 审计。清理前 15 个本地分支；清理后保留 8 个本地分支，并将 WAR-172 原始提交移入独立 archive ref。没有删除未审计提交，没有运行 git gc / prune，没有向 upstream push。

## 审计基线

- 仓库：/home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212
- main：f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，工作区 clean。
- 远端：仅 upstream，fetch/push URL 均为 git@github.com:basketikun/infinite-canvas.git。
- upstream/main：a848b4694c81409992bff6950a188a8c97ec6e1b。
- main 相对 upstream/main：ahead 179、behind 0；本轮未 fetch、未 push、未改 remote-tracking ref。
- 审计前 refs/heads：15 个；merged into main 11 个，not merged 4 个。
- Git worktree：6 个；待清理分支均未被任何 worktree checkout。

## 未合并分支与独有成果

| 分支 | 相对 main 独有提交 | 工作区情况 | 结论 |
|---|---:|---|---|
| war-159-i4e-v1-20261204 | 56 | 112 个未跟踪研究/实验文件 | 保留 |
| war-169-p6-c4-20261212 | 10 | 10 个 tracked 修改 | 保留 |
| war-179-r1-r2-20261208 | 81 | 4 个 tracked 修改、16 个 untracked | 保留 |
| war-172-message-edit-20261206 | 1 | 无工作树 | 补丁已等价进入 main，归档原提交后清理分支 |

WAR-172 详细核验：
- Linear WAR-172 状态 Done；任务正文明确记录 9076cfe 已 cherry-pick 到主线，集成 HEAD 为 4179264。
- git cherry -v main war-172-message-edit-20261206 对 9076cfe 标记为 patch-equivalent。
- patch-id：9076cfe 与 main 的 4179264 完全一致。
- 原始提交 9076cfe 的 9 文件/297 insertions/44 deletions 已由 4179264 的等价补丁保留在 main。
- 创建 refs/archive/war-172-message-edit-20261206 指向 9076cfe，再删除旧分支；原始 commit 对象与元数据仍可通过 archive ref 访问。

WAR-187 特别核验：
- Linear WAR-187 仍为 In Progress，但最新 M6b 评论记录正式部署 PASS，当前只待用户体验确认与结项；没有待提交代码工作。
- 本地 war-187-maintenance-20261212 指向 0d7064a，已是 main 祖先，并与 backup/war-169-pre-c2-20261212 指向完全相同的 commit。
- 该本地分支不对应 Linear gitBranchName（Linear 字段是独立的远端 slug）；其历史路径仍在任务文档中，但提交由 main 和 backup ref 保留。
- 因无独有提交、无工作树、无配置/运行依赖，删除重复分支引用；不改变 WAR-187 任务状态或其正式部署。

## 已合并的临时分支清理

以下分支均已确认其 tip 是 main 祖先、没有独有提交、没有 checkout 工作树；使用 git branch -d 删除：

| 删除分支 | 原 tip | 保留依据 |
|---|---|---|
| war-169-p6-c2-20261212 | 7530039 | main 历史及 backup/war-169-pre-c3 保留 |
| war-169-p6-c3-20261212 | d721385 | main 历史保留 |
| war-169-p6-c4-core-20261213 | aaec126 | main 历史保留 |
| war-169-p6-c5a-20261213 | 02cf47c | main 历史保留 |
| war-169-p6-c6-20261213 | f10f254 | 与 main 指向同一 commit |
| war-187-maintenance-20261212 | 0d7064a | main 历史及 backup/war-169-pre-c2 保留 |

WAR-172：
- 先建立 archive ref，再使用 git branch -D 删除非祖先但补丁等价的已完成任务分支。
- 不删除原始 commit 对象；archive ref 为长期保留入口。

## 保留的 8 个本地分支

| 分支 | tip | 保留原因 |
|---|---|---|
| main | f10f254 | 唯一正式开发主线 |
| backup/war-169-pre-c2-20261212 | 0d7064a | 正式发行回滚候选，待 P6e-3 发行审计 |
| backup/war-169-pre-c3-20261212 | 7530039 | 历史回滚/恢复锚点，待 P6e-3 发行审计 |
| war-159-i4e-v1-20261204 | 17871cf | 独有研究成果与未跟踪实验资料 |
| war-169-native-generation-20261203 | 54585ec | 用户要求保留；有未跟踪目录 |
| war-169-p6-c4-20261212 | e018f71 | 独有提交与10个未提交修改 |
| war-169-v1-integration-20261202 | 8c7e107 | 公共仓库工作树；跟踪 upstream/main，ahead 33 |
| war-179-r1-r2-20261208 | b8379da | 独有提交、WIP 与实验日志 |

## Archive、tag 与不可达提交

- tag：0 个。
- archive ref：refs/archive/war-172-message-edit-20261206 -> 9076cfe。
- 只读 fsck 在清理前发现 3 个不可达 commit：
  - dea3e2ad8eac7f559d4a94bfba187a9ed2bf0bb8：WAR-179 Tela shared GPU admission 的早期 amend 版本；后续 3f3934b 同样修改核心代码，差异仅为一个技术检查点文档的 1 行调整。保留对象，不 prune。
  - 1bdfe9241e92782293e034d090cf3259049d343b：上游赞助商域名更新，P6d 按固定 SHA 研究获取。
  - 63f6c597911a18954ea7ae26aa0b56dea27fbfce：上游赞助商文案更新，P6d 按固定 SHA 研究获取。
- 以上对象均未删除；本轮没有 gc、prune、repack 或 reflog expire。

## 删除后验收

- refs/heads 从 15 降至 8。
- main 仍为 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，工作区 clean。
- 6 个工作树保持不变；无工作树指向已删除分支。
- 两个 backup refs 保留；WAR-172 原始提交由 archive ref 保留。
- upstream/main 未改变；main ahead 179、behind 0。
- 无 tag；无 push。
- 正式 Web/SIWC、runtime、发行目录均未修改。

## 下一步

P6e-2 分支治理完成。进入 P6e-3：
1. 枚举约 18 个发行目录及精确版本/文件清单。
2. 确认当前正式发行、上一版回滚发行和停写备份。
3. 检查 systemd、启动器、脚本、配置及服务进程对每个发行目录的引用。
4. 对其他历史发行比较独有文件、配置、插件和恢复能力。
5. 仅清理经过验证的冗余发行；保留可恢复的必要版本，不修改正式服务或 runtime。
