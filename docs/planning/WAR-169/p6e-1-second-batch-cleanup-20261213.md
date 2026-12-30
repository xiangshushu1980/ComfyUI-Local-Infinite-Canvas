# WAR-169 · P6e-1 第二批工作树清理执行记录

日期：2026-12-13

## 结论

第二批 C3 与 C4-Core（C6 分支）工作树已完成非强制移除。移除前已查明相关长期运行进程归属和阻塞原因；只终止确认属于这两个候选目录的旧 Desktop Commander 只读诊断会话。C4 原工作树及其进程未纳入清理。

本批实际释放 2,222,551,040 bytes（约 2.07 GiB）；P6e-1 两批累计释放 4,546,314,240 bytes（约 4.23 GiB）。

## 进程调查与处理

| 会话 PID | 工作树 | 调查结果 | 处理 |
|---|---|---|---|
| 161910 | C3 | Shell 等待 rg；rg 标准输入继承 socket，未读取仓库文件 | 结束旧 DCR 会话 |
| 182700 | C3 | Shell 等待 rg/head 管道；rg 标准输入继承 socket，未读取仓库文件 | 结束旧 DCR 会话 |
| 341445 | C4-Core | Shell 等待 rg/cut/head 管道；rg 标准输入继承 socket，未读取仓库文件 | 结束旧 DCR 会话 |
| 303587 | 原 C4 | 同类只读诊断会话，但 C4 有 WIP 与独有提交 | 保留，不终止 |

调查依据：
- 相关 Shell 均由 Desktop Commander remote 服务 PID 743 启动，Linux 用户为 sean。
- 子进程 rg 的 stdin 指向 socket，累计读取字符仅为启动阶段的 932 bytes，read_bytes=0；无实际仓库文件读取。
- Shell 处于 do_wait，rg 处于 unix_stream_read_generic，head/cut 等等待匿名管道。
- 命令内容均为 git status、sed、rg、head、cut、cat、ls 等只读检查，没有构建、测试、写入或部署动作。
- 通过 Desktop Commander 会话终止接口结束 C3 两个会话及 C4-Core 一个会话；复核后这些 PID 及子进程已从进程列表消失。
- 未终止 C4 PID 303587，也未触碰 C4 工作树或 WIP。

## 删除前复核

| 工作树 | HEAD | Git 关系 | tracked / staged / untracked |
|---|---|---|---|
| war-169-p6-c3-20261212 | d7213856e2c629769d042c7d01cc6cd39e2137f4 | main 祖先 | 0 / 0 / 0 |
| war-169-p6-c4-core-20261213 | f10f254fdf2aaaf5f379237e3fc47300edc6ffc1 | 与 main 相同 | 0 / 0 / 0 |

- C3 ignored 项为依赖目录 node_modules。
- C4-Core ignored 项为 node_modules、dist、apps/docs/.source 等生成文件。
- 对 C4-Core 的 apps/docs/.source 额外检查：仅 4 个生成文件，合计约 24 KB；apps/docs/package.json 的 postinstall 执行 fumadocs-mdx，source.config.ts 为生成输入；.source 由 Fumadocs MDX 生成，不是独有研究资料。
- 对进程 cwd/root/exe/open-fd 进行复核，没有其他进程引用这两个工作树。
- 对 systemd、用户配置、项目控制脚本进行精确路径搜索，没有发现引用。
- Web、SIWC 均 active，Web health 返回 ok=true、protocolVersion 12。

## 实际操作

依次执行 Git 原生非强制命令：

    git worktree remove /home/sean/projects/canvas-lab-worktrees/war-169-p6-c3-20261212
    git worktree remove /home/sean/projects/canvas-lab-worktrees/war-169-p6-c4-core-20261213

两项均成功；未使用 --force、git clean 或文件系统全局删除。

## 删除后验收

- Git worktree 数量由 8 降至 6。
- main 仍为 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，工作区 clean。
- refs/heads/war-169-p6-c3-20261212 仍指向 d721385。
- refs/heads/war-169-p6-c6-20261213 仍指向 f10f254。
- 正式 Web、SIWC 服务仍 active；Web health 返回 ok=true。
- 可用空间由 695,423,049,728 bytes 增至 697,645,600,768 bytes，净增加 2,222,551,040 bytes（约 2.07 GiB）。
- P6e-1 两批合计可用空间增加 4,546,314,240 bytes（约 4.23 GiB）。

## 当前保留的 6 个工作树

- war-169-p6-main-20261212：唯一正式开发主线。
- war-169-p6-c4-20261212：10 个 tracked WIP、10 个独有提交；保留。
- war-179-r1-r2-20261208：4 个 tracked WIP、16 个 untracked、81 个独有提交及实验日志；保留。
- war-159-i4e-v1-20261204：56 个独有提交、112 个未跟踪 docs 及实验资料；保留。
- war-169-v1-integration-20261202：Git 公共仓库所在目录；保留。
- war-169-native-generation-20261203：有未跟踪文件；保留。

## 恢复依据

两个工作树均可由保留的分支重新创建：

    MAIN=/home/sean/projects/canvas-lab-worktrees/war-169-p6-main-20261212

    git -C "$MAIN" worktree add \
      /home/sean/projects/canvas-lab-worktrees/war-169-p6-c3-20261212 \
      war-169-p6-c3-20261212

    git -C "$MAIN" worktree add \
      /home/sean/projects/canvas-lab-worktrees/war-169-p6-c4-core-20261213 \
      war-169-p6-c6-20261213

以上仅为恢复指引，本轮未执行。ignored 依赖与构建产物可重新生成。

## 下一步

P6e-1 工作树清理完成。进入 P6e-2：
1. 系统盘点全部本地分支和 refs。
2. 区分已合并、未合并、独有提交及 detached commit。
3. 核对各任务、工作树、公共仓库和实验成果的引用关系。
4. 对已无价值的临时分支提出精确清单；未审计提交不删除。
5. 不向官方 upstream push。

之后进入 P6e-3 发行版本逐项审计，再完成 P6f。
