# R5c-2d · 版本来源纠偏与后续核查入口
2026-12-10，Chat只读核查。旧研究目录 /home/sean/projects/canvas-lab HEAD 7f949537，独立.git，旧 infinite-canvas 架构，git status porcelain 530条；不得作为当前V1运行源码。V1开发工作树 /home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204 HEAD 0ce98ac，git common dir /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202/.git，status 31条。systemd canvas-lab-web.service active，实际发布目录 /home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1，发布提交90ae2b8可在V1 Git解析，是0ce98ac祖先，相差53提交。逐字节git show 90ae2b8与发布目录比较四个核心文件均一致：packages/server/src/models/director-text.ts、professional-skill-files.ts、professional-work-context.ts、packages/ai-director/src/director-service/personal-local.mts。开发HEAD中前两个文件与发布不同；models及director源码范围29文件变更、5731增/158减。抽查不等于完整发布完整性验收，不自动部署最新开发代码。
当前业务数据workspace（native/host.mts:5–6）：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202/workspace，目录存在，虽然其上层名称像历史worktree，不得误清理。其他历史发布/备份未建立引用图，不判定可删。
## E2及后续强制preflight
1. 从systemd ExecStart/WorkingDirectory、进程及当前配置定位实际服务、代码和数据入口；固定当次发布版本与开发版本；变化则记录。
2. 先查当前发布实现及真实调用链，再定点比对V1开发HEAD和关联历史验证；分别标记已部署、仅开发、历史、未知，不互相替代。旧研究仓库仅作WAR-184文档及明确历史证据来源。
3. Worker必须明确只读目标绝对路径、版本、有限文件列表和输出限制；Chat直接执行简单检索。真实资产及用户数据只读最小必要元数据，不触发写入、生成、迁移。
4. 目录治理建议独立处理：稳定开发/部署/数据/研究入口及来源登记先行，随后核查Git状态、回滚保留、服务/任务/数据引用、备份后再决定归档或删除。不在WAR-184核查中擅自清理、迁移、重新部署或冻结架构。
E1审核原“发布Git provenance未核”由本记录补充为已核四个核心文件与提交一致；仍无完整发布比对或实际Agent turn验收。E2未启动。
