# 已停用 mem0 本地数据（2026-11-20 清理）

- 原路径：`/home/sean/.local/share/mem0`。
- 移至系统回收站：2026-10-11 02:06:44；回收站位置：`/home/sean/.local/share/Trash/files/mem0`。
- 内容包括 Git 历史（约 1.6 GiB）、Qdrant memory/entity collection（约 86 MiB）、`history.db`（约 1.9 MiB）和 fastembed 缓存。
- 清理前无 mem0/Qdrant 运行进程；旧 mem0 已被替代/停止使用。
- 根据用户明确要求，留下此结构说明后永久删除回收站旧数据。注意：本记录不备份旧记忆数据；旧记录和 Git 对象不再可恢复。
- 独立的 `/home/sean/.mem0` 小配置目录未被清理；Hindsight、Codex、Canvas Lab 资料未受影响。
