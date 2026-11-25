# Canvas Lab Rebuild — 项目知识归属

本项目遵循用户级 `project-docs` 的 Read / Maintain / Audit 规则及 `linear-task-collab` 的任务协作规则。ChatGPT 经 DCR 按需显式读取 Skill；正常利用宿主 Hindsight 自动记忆及综合观点，不可用时降级；记忆操作遵循当前插件说明，不在项目内复制通用操作规则。

## 工具入口

Eric 用户级 Project Docs CLI（`~/.local/bin/pdocs`）按共享 `project-docs` Skill 的工具入口使用；优先当前任务与本项目导航，默认精确检索、按需 QMD，原文仍为权威。安装、依赖与验证以 Linear WAR-154 及独立工具仓库的发布手册为准，不在本项目重复维护。

## 本项目专属边界
- 当前 `/home/sean/projects/canvas-lab/` 的源码、Git 状态和实测记录是实现事实来源；`docs/README.md` 是文档导航。旧路径 `/home/sean/projects/canvas-lab-rebuild/` 仅用于解释历史记录。
- 旧项目资料 `/home/sean/projects/canvas-lab-backup/docs/` 仅作历史参考，迁入前必须保留来源、当时 commit、证据等级；旧里程碑和测试结果不继承。
- 当前正式技术决定、可重复实验与验收证据存入本仓库文档并按 Git 追溯；Linear 管理任务进度，Hindsight 按当前插件机制与适用授权提供项目记忆。
- Linear 项目：[Canvas Lab Rebuild](https://linear.app/xiangshushu/project/canvas-lab-rebuild-2c1209612cd5)；不把旧 Infinite Canvas 项目视为本项目的完成状态。
- 当前部署约束：**纯 WSL**；Windows 发布/启动器只属参考实现，不作为部署目标，详见 [运行边界](runtime-boundary.md)。
