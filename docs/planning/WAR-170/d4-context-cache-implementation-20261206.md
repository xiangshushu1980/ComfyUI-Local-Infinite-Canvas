# WAR-170 D4 · Agent Context 与 Cache 实施及真实验收（2026-12-06）

## 正式部署
- 主线 war-159-i4e-v1-20261204；HEAD 2ab5908b4f8c1f931f2e44c8e191e1683fb533f1；远端推送已核对。
- 重启恢复：两个前次启动残留的零字节 director-loop.lock；已停止服务、核实旧进程/文件占用及数据库 quick_check，隔离残留锁，服务恢复。未改变运行时锁策略。
- 正式部署前后 catalog 完全相同：S@1、N@5、N@6，无 CD；两个 SQLite quick_check ok。Web 与 SIWC 服务 active。

## 实施
- 固定角色 AGENTS.md + SKILL.md 直接注入指令；显式查阅工具保留兼容，正式 Process 的 staged/source 回执契约不变。
- 同角色交互主会话/Side Talk 注册相同工具定义，授权由 mainWrite/workWrite 约束；Side Talk 模式标记仅追加在继承前缀之后。正式 Process 单独模式保留。
- 聊天统计最近完成轮累计输入/输出、原生 cached_tokens、最后请求 input+output 作为 context；缓存缺失保持未知。逐 step 原生用量持久归档，最近运行含请求摘要哈希（无正文/凭据）。旧错误 context 数据不显示为新统计。

## 真实 Luna 验收（隔离作品，最终无固定路由键版本）
| 轮次 | 请求次数 | 累计输入 | 缓存命中 | 命中率 | 最近请求上下文 |
|---|---:|---:|---:|---:|---:|
| main-read | 5 | 37,635 | 18,432 | 49.0% | 8,257 |
| main-follow | 1 | 8,291 | 6,144 | 74.1% | 8,360 |
| side-follow | 1 | 8,436 | 7,936 | 94.1% | 8,473 |
| side-continue | 1 | 8,504 | 0 | 0.0% | 8,546 |
| main-again | 1 | 8,388 | 6,144 | 73.2% | 8,451 |

- 请求前缀哈希：主→主 11/11，主→Side Talk 13/13，工具定义一致；真实缓存 Side Talk 94.1%，但后续一轮 0%，服务端命中非保证。warm 轮主会话 96.1%；显式路由键实验没有稳定收益，未保留。
- 所有最终真实轮未调用 script_skill；浏览器缓存和上下文 tooltip 与原生数据一致。真实测试前后 S/N 保持不变，无 CD，未运行 GPU。

## 回归
- Host 10/10、Workbench 236/236、Director 126/126，前端 Vite build PASS；正式部署 HTTP 200。
- 全项目 TypeScript 检查存在未触及文件的诊断（server models.ts、workbench 若干其他文件），本次不扩大修复。
- Message Edit 仍单独 WAR-172 Backlog；尚未实现自动处理异常重启后的残留独占锁。

证据：/home/sean/projects/canvas-lab/docs/planning/WAR-170/evidence/d4-context-cache-20261206
