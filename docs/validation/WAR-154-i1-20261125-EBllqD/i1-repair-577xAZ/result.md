完成 I1 修复，变更仅在指定 repair worktree：`pdocs.py`、`tests/test_pdocs.py`、`README.md` 和 `VALIDATION.md`。

- 修复了冷态 locate、SHA 与 worktree 校验、scope 联集、`rg` 精确搜索、长行和分页、section 行号，以及 refresh 失败时的原子状态与旧来源保留。
- 8 项回归测试通过；语法检查和 `git diff --check` 通过。
- Canvas Lab 只读刷新耗时 3.011 秒；R3 的 SHA 校验读取返回原文第 10–17 行，精确搜索命中第 4 行。冷态跨 worktree locate 因有一个 prunable worktree 返回 `INCOMPLETE`，并附带已找到的来源与 SHA。
- Astra 报告审阅的是冻结基线并判为 NOT READY；其中功能性 P1/P2 已纳入修复和回归。**本次修复没有独立 Astra 复审，也没有多 Agent 并发验收。**
- 未创建提交：当前 sandbox 不允许写入 `.git`。详细覆盖范围、依赖和限制见 [VALIDATION.md](/home/sean/projects/project-docs-cli-worktrees/war-154-i1-repair/VALIDATION.md)。