# WAR-169 · P6e-1 第一批工作树清理执行记录

日期：2026-12-13

## 结论

第一批三个已合并工作树已完成非强制移除。正式开发主线、正式发行、运行数据和服务未修改；所有 Git 分支引用及提交历史均保留。实际可用空间增加 **2,323,763,200 bytes（约 2.16 GiB）**。

## 执行基线与授权

- 正式开发仓库：`/home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212`
- 正式开发分支：`main`
- 执行前 HEAD：`f10f254fdf2aaaf5f379237e3fc47300edc6ffc1`
- 执行前工作区：clean
- 用户在本轮明确要求从第一批三个候选开始；按最新只读审计边界，仅移除工作树目录，不删分支/ref/提交。
- 正式发行仍为 `~/.local/share/canvas-lab/releases/unified-f10f254-war169`；运行数据仍为 `~/.local/share/canvas-lab/runtime`。

## 删除前复核

| 工作树 | HEAD | Git 关系 | tracked / staged / untracked |
|---|---|---|---|
| `war-169-p6-c2-20261212` | `75300398d02c1ee1dfb4eace9eca22d85a8bd9d5` | main 祖先；原分支保留 | 0 / 0 / 0 |
| `war-172-message-edit-20261206` | `4179264629b841a1c65bcfea6d534a24318c2789` | detached；提交为 main 祖先 | 0 / 0 / 0 |
| `war-187-maintenance-20261212` | `0d7064ab85b449fd67469b034720afe71e950379` | main 祖先；原分支保留 | 0 / 0 / 0 |

- Ignored 项仅为依赖目录和可生成构建产物：`node_modules`、`dist`、插件构建输出；没有未跟踪研究文档或实验资料。
- 对 Eric 的进程列表及 `/proc` cwd/root/exe/open-fd 做路径核查，没有发现使用这些工作树的进程或打开文件。
- 对 systemd、用户配置、项目控制脚本进行精确路径搜索，没有发现引用。
- 执行前 `canvas-lab-web.service` 与 `canvas-lab-siwc.service` 均 active；Web `/health` 返回 `ok=true`、protocolVersion 12。

## 实际操作

依次执行 Git 原生非强制命令：

```bash
git worktree remove /home/sean/projects/canvas-lab-worktrees/war-169-p6-c2-20261212
git worktree remove /home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206
git worktree remove /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212
```

三项均成功；没有使用 `--force`、`git clean` 或文件系统全局删除。

## 删除后验收

- Git worktree 数量由 11 降至 8。
- main 仍为 `f10f254fdf2aaaf5f379237e3fc47300edc6ffc1`，工作区 clean。
- `refs/heads/war-169-p6-c2-20261212` 仍指向 `7530039`。
- `refs/heads/war-187-maintenance-20261212` 仍指向 `0d7064a`。
- WAR-172 detached commit `4179264` 仍可读取，且验证为 main 祖先。
- Web、SIWC 服务均 active；Web health 仍返回 `ok=true`。
- 可用空间由 693,099,286,528 bytes 增至 695,423,049,728 bytes，净增加 2,323,763,200 bytes（约 2.16 GiB）。

### 保留的 8 个工作树

- `war-169-p6-main-20261212`：唯一正式开发主线。
- `war-169-p6-c3-20261212`：待确认长时诊断进程后再评估。
- `war-169-p6-c4-20261212`：有未提交修改及独有提交，保留。
- `war-169-p6-c4-core-20261213`：待确认长时诊断进程后再评估。
- `war-179-r1-r2-20261208`：有 WIP、未跟踪实验资料和独有提交，保留。
- `war-159-i4e-v1-20261204`：有独立研究文档、实验资料和独有提交，保留。
- `war-169-v1-integration-20261202`：Git 公共仓库所在目录，保留。
- `war-169-native-generation-20261203`：有未跟踪文件，保留。

## 恢复依据

工作树目录可从保留的分支或提交重新创建；已删除的 ignored 依赖/构建缓存可按项目流程重新生成。

```bash
MAIN=/home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212

git -C "$MAIN" worktree add \
  /home/sean/projects/canvas-lab-worktrees/war-169-p6-c2-20261212 \
  war-169-p6-c2-20261212

git -C "$MAIN" worktree add --detach \
  /home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206 \
  4179264629b841a1c65bcfea6d534a24318c2789

git -C "$MAIN" worktree add \
  /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212 \
  war-187-maintenance-20261212
```

以上命令仅为恢复指引，本轮未执行。

## 下一步

1. P6e-1 第二批：重新核查 C3 与 C4-Core 长时 bash/rg/head/cut 进程的会话、父子关系、当前工作和输出；不擅自终止，不因进程存在就删除目录。
2. P6e-2：独立盘点本地分支、未合并提交、detached commit、refs 及其他任务依赖；本轮未删除任何分支。
3. P6e-3：逐项审计 18 个发行目录及回滚/引用关系；本轮未删除任何发行。
4. P6f：形成单一开发主线、候选工作树规则、固定发行入口、独立运行数据及回滚机制。

本轮没有修改正式创作业务、旧 Director、正式发行、runtime 数据、GPU/Hive、外部 Caller 或官方 upstream。
