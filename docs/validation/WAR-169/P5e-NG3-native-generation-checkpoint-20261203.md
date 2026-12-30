# WAR-169 · P5e-NG3 原生生成接线检查点（未验收）

2026-12-03 18:16 CST。状态：implementation checkpoint / browser gate FAIL；不得进入 NG4。

## 权威输入与边界

- D1、D3、NG1、NG2 权威文档的 SHA 见 `controller-preflight.log`，与冻结值一致。NG1、NG2 的限定 PASS 不变。
- 工作树 `/home/sean/projects/canvas-lab-worktrees/war-169-native-generation-20261203`，同名 branch；起点 `01f52d278e63b1859fe342dacdc8b7dc5301d692`；未验收检查点 `080776092f67c96e35460408735b003fd86d065c`（27 files，1021 insertions，125 deletions）。未合并、未部署。唯一剩余 untracked 为原有插件 node_modules 符号链接，未纳入提交。
- 主控 ChatGPT 经 Eric DCR（kshell）；复杂实现使用 Eric 本地 Codex Sol Medium，thread `01a23b5a-4061-71a3-9ec6-a28909c762e8`，受限于隔离工作树，禁真实模型/云请求/GPU/lease/正式服务改动。18:01 启动，18:15 停止本轮实施及其 mock 残留子进程；未完成独立最终总结，不将 agent 自述当验收证据。

## 已接线但尚未最终认证的内容

原生图片/视频节点 model picker 与注册驱动参数设置、独立本地选择及参数快照；本地/线上分支、真实 image slot / video whole-node target；任务准备/提交/错误状态/原任务恢复与 waiting-only 停止；共用结果验证、素材回填和媒体元数据；Qwen 与 H3 的输入/提示词校验。具体范围以 checkpoint diff 为准，未声称全部 D3 P0 契约通过。

## 实际验证

- `checkpoint-regression.log`：在最终 SHA 复跑，235 PASS / 17 opt-in skip / 0 fail，21990 ms；覆盖 server local workflows、native workflow values、call scripts、plugin commands/plugins。命令：`TSX_TSCONFIG_PATH=packages/workbench/tsconfig.json node_modules/.bin/tsx --test --test-skip-pattern='构建后的插件共享宿主' packages/server/src/models/local-workflows.test.ts packages/workbench/tests/{native-workflow-values,call-scripts,plugin-commands,plugins}.test.ts`。
- 中间版本 Workbench 全量单元 223/223 PASS；`controller-workbench-regression.log`。中间综合回归 r2 因 tsconfig 路径解析失败 2 项，r3 修正入口后 235 PASS、0 fail。CLI Vite build r3 PASS（12.93s），之后存在小幅源码修改，最终 SHA 的完整构建与类型检查尚待复核。server/workbench tsc 仍非零，未完成基线错误差异确认，不将其记为 PASS。
- 浏览器 r3 真实隔离 CLI 宿主 + mock model HTTP，真实画布保存和素材库；`browser-r3.log` 1 test FAIL，16.18s。已跑过模型选择、注册驱动参数、非法参数拒绝，以及先保存 binding 再 POST 和 admitted:false 清除任务的断言。随后 mock 丢回执路径 `native-generation.browser.test.ts:285` 的错误状态等待未收敛（`fixture condition did not settle`）；原因仍需定位，不能认定只是测试断言问题。后续原任务恢复、长等待、云路径兼容、回填和其余 D3 P0 的浏览器验收尚未走完。r1/r2 有测试清理挂起，r3 修正清理；已终止本轮残留 fixture 进程。
- 未做 NG4/NG5，未发真实生成请求或获取 GPU lease，未重启/修改现行服务。退出时 canonical HTTP 200，生产 PID 保持；`controller-preflight.log` 记录 ComfyUI 队列 0/0、Hive eligible（仅当时快照，不代表后续租约）。生产 native PID 19627 fd32 持有 `~/.local/state/canvas-lab/gateway-hive-execution/standalone.lock`，当前执行器生命周期独占。NG4 必须先完成 NG3 P0，之后单独决定如何切换执行权，不能并行启动第二个真实 owner 或绕开锁。用户要求不影响当前画布，未擅自切换。

## 续接顺序

1. 以本 checkpoint 为起点，优先定位 browser-r3 丢回执错误状态等待：检查真实保存的 metadata/binding、错误映射与 mock 断连；保留未知回执任务，不得补发。修复后完整复跑浏览器，不放宽 D3。
2. 复核 D3 全部 P0：原 ID 查询/恢复、长任务、停止等待、删除 slot/换项目、同 key 素材回填、完整元数据、在线路径隔离与缺 key 禁止提交等；重新做最终 SHA 构建、类型差异及必要回归。保存浏览器原始日志与验收矩阵。
3. 只有 P0 全通过才宣告 NG3 PASS。NG4 前复核实际独占锁、Hive lease 和正式执行权切换决策；Qwen 一次生图→同图 H3 一次视频，不盲重试。NG5 人工体验与正式部署停靠。

## 证据

`/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG3-20261203/`：controller-preflight.log、controller-gate.md、implementation-prompt.md、events.jsonl、protocol-regression-r*.log、checkpoint-regression.log、cli-vite-build-r*.log、server-tsc.log、workbench-tsc-r*.log、browser-r*.log、checkpoint-sha.txt、checkpoint-status.txt、checkpoint-diff-stat.txt。原始证据不覆盖。
