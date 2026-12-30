# WAR-156 · G1b 标题树与章节差异

状态：G1b 本机实现、定向测试、完整回归及真实文档只读验证通过。G1c 和整体独立复核未完成。

依据：[G0d 最小开发计划](G0d-minimum-development-and-acceptance-20261125.md)、[G1a](G1a-file-changes-20261125.md)。Eric / DCR Hotmail，ChatGPT 直接实施。独立 worktree /home/sean/projects/project-docs-cli-worktrees/war-156-governance，分支 war-156/governance，G1a 基线 2af18abccfdf14cc90440fd1652c0606918325b4，G1b 冻结提交 140c60f06af7f17db733cf2ddb7c6078d2e4ac95。

## 接口及实现

    python3 pdocs.py --root ROOT outline --path docs/guide.md
    python3 pdocs.py --root ROOT outline --path docs/guide.md --baseline ACCEPTED_COMMIT

复用 read --section 的 ATX 标题及围栏识别；按原始 UTF-8 字节计算标题、直接正文与完整子树 SHA，返回标题路径、父标题行、层级及包含首尾的行范围；非空前言单独列出，空正文范围 null。支持明确的 tree、scope、当前 SHA。旧原文可从 Git commit 指定旧路径读取，或 --old-file 加必需 --old-sha256；只有旧 SHA 或旧原文缺失时不虚构差异，INCOMPLETE。错误 SHA 为 STALE。匹配唯一标题路径及剩余唯一精确子树，区分直接修改、仅后代变化、增加、删除、移动候选、重复标题歧义 unknown；普通行号偏移不作为移动。沿用 8 KiB 分页；不消费检索快照，不自动写入或修改源文档。

## 验证

- 六项新增 fixture 测试 6/6 PASS（0.837 s）：UTF-8/CRLF 原字节指纹、父子层级、代码围栏及重复标题、空正文、增加删除移动及插入偏移、跨文件原样区段、旧原文缺失/错误哈希、指定 tree/scope、分页。
- 完整回归 50/50 PASS（32.955 s），py_compile 和 git diff --check PASS。日志 SHA256 f52d08eac1acef69e3b7c63dfc315be88b7e5cd9be6ee1d7c2cf05b5ee3f4567。
- System Monitor 真实文档 knowledge/terry-eric-egress.md 只读验证：14/14 章节的直接正文和子树 SHA 与原始行范围重新计算完全一致，两页均确认同一文件 SHA bb9bbf467f16d984fe893c6f329354f4ad55b4842f29172f4ecd2c2ff4277eb0，源文件字节未变。此项不等同 G5 三项目真实治理验收。

## 限制与下一步

仅 ATX 标题和围栏，不是完整 Markdown 解析器（不含 Setext）；不自动推断语义、跨文档移动或重复标题身份，不把候选当事实。跨文档比较须指定旧路径/旧证据；整文件消失由 changes 报告。分页独立扫描，检查两侧 SHA 并保持输入稳定。G1c 才实现独立维护检查点及局部确认；整体 Astra/Sol 复核随后进行。无生产安装、Skill 修改、合并、推送或 Ledger 删除。

G1a 报告回读发现其命令示例被未引用 heredoc 错误展开，已仅修复示例并保留原报告字节作为 txt 证据；原 SHA ff629ca6cd9f6c094fca38eb0ea0c3b4a91b9fb06f1ed69cb076699183ad6251，修正后 SHA 09e2ae2efcb5a0cf782d2f54b9d77c13f2aa27ea979d72de8c7361ee6bda879c。原代码、测试及结论未变。
