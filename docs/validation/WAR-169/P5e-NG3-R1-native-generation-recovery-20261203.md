# WAR-169 · P5e-NG3-R1 恢复语义修复检查点（NG3 尚未通过）

2026-12-03，Eric / kshell DCR；隔离工作树 war-169-native-generation-20261203。
输入 HEAD 080776092f67c96e35460408735b003fd86d065c；检查点 ba5b384b861860bec0b42217028943042ac3b561。
依据 D1/D3 及 P5e-NG3-native-generation-checkpoint-20261203.md；未合并、未部署。

## 实际修复
- 提交 Promise 已登记但回执不确定（非明确 LocalWorkflowNotAdmitted）：持久化“提交回执未知，任务可能已接纳。请查询原任务，不要重新生成。”，保留原 binding；明确拒绝仍清除 binding。不盲重试。
- 本地图片原槽恢复成功时提升为主图，避免失败回退旧主图后恢复成品仍未显示。
- Chromium contenteditable DIV/P 多行边界保留，H3 六段式输入原文与提交 prompt 一致；未放宽 H3 校验。
- 浏览器 mock 加强错误原槽、禁止重复生成、素材读取失败、原 ID 恢复、H3 完整文本断言；实际 alertdialog 定位和 fixture 退出清理。
- r6 全节点左上偏移点击实验导致初始选中失败；已撤回，不视为产品故障。保留 reopen diagnostics。预先存在的插件 node_modules symlink 未提交。

## 验收证据与余项
| 项目 | 状态 | 证据 |
|---|---|---|
| 保存回执先于 POST、明确拒绝、丢回执原 binding、禁止重复生成、刷新原 ID 恢复、图片原 key 与尺寸/字节 | PASS | browser-r1 至 r5 |
| 动态 schema、本地/线上设置保留、非法参数、malformed result 和素材读取失败恢复、原参数重跑 vs 当前参数新生成 | PASS | browser-r2 至 r5 |
| H3 六段 prompt、单个有序输入、whole-video 目标、停止等待不 cancel、原任务查询、媒体结果尺寸/时长/字节 | 子断言通过 | r5 走到后续视频重开 open，尚非整段 PASS |
| H3 重开 UI、素材库唯一记录、无重复写入 | 未完整验收 | r5 等待重开视频节点生成按钮超时，根因待定位 |
| 超过60秒、项目切换、删除槽、result.applied、H3 raw/delivery、本地不可用及纯 Web/create/Agent/plugin/编辑入口隔离 | 未完整验收 | r6 未进入长等待 |
| 线上图片/视频真实宿主 mock、缺 key、SIWC 不变、无 channels PUT | 未完整验收 | r5 前面失败导致最后整段未执行 |
| CLI Vite UI 最终构建 | PASS | cli-build-final.exit=0，12.64s，chunk size warning |
| 关键协议、工作台回归 | PASS | regression-r1.log，235 pass / 17 skip / 0 fail / 252 total；23.37s。运行时产品源码与 ba5b384 一致 |
| TypeScript | 基线遗留未清零 | 01f52d2 与候选：Workbench 23→23，Server 1→1；诊断位置与代码完全相同，一处 schema 字段计数导致诊断文字变化 |
| 全部浏览器 gate | FAIL / 未验收 | r5、r6 fail，不进入 NG4 |

## 生产边界
本轮开始前 Eric 已重启。21:49:42 +08:00 canvas-lab-web.service MainPID=0、activating/auto-restart、Result=exit-code、NRestarts=249，3000 无监听，lslocks 未见 standalone.lock。上轮 PID19627 独占锁状态已不能沿用；当前未见锁不是执行权授权。启动脚本日志出现 kill: No such process，根因待查。未修改/重启生产服务或配置、未使用生产 journal、未领取 Hive lease、未执行真实模型或 GPU 生成。
NG4 必须等待 NG3 全部 P0 通过，并经用户确认执行权切换方案；先复核正式服务健康、实际 journal owner 和 Hive。

## 复现与证据
证据目录：war-169-v1-isolation-20261202/evidence/P5e-NG3-R1-20261203/
manifest SHA256: bb7e2a6354e300682b9a7f0532ef3bbb1d71664af19b0d3ade841dc4ed5059b8
浏览器使用隔离临时 FsStorage、禁用 executor、拦截 model HTTP 和外部流量；合成 64x48 1秒视频。
命令（A 见 artifact-dir.txt）：
```sh
TSX_TSCONFIG_PATH=packages/workbench/tsconfig.json node_modules/.bin/tsx --test --test-skip-pattern='构建后的插件共享宿主' packages/server/src/models/local-workflows.test.ts packages/workbench/tests/{native-workflow-values,call-scripts,plugin-commands,plugins}.test.ts
apps/cli/node_modules/.bin/vite build --config apps/cli/ui/vite.config.ts --outDir "$A/cli-final"
apps/web/node_modules/.bin/tsc -p packages/workbench --incremental false
apps/cli/node_modules/.bin/tsc -p packages/server
WAR169_PLAYWRIGHT=/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright WAR169_CHROMIUM=/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome WAR169_UI_DIR="$A/cli-final" WAR169_NG3_VIDEO="$A/video.mp4" WAR169_NG3_LONG=1 node_modules/.bin/tsx --test packages/server/src/models/native-generation.browser.test.ts
```
r5、r6 使用 cli-r4，最终构建的运行时产品源码相同；r6 点击实验已撤销。最终构建不代表完整浏览器 PASS。原始 NG3 证据未覆盖。

下一步：从 ba5b384 继续 NG3，先定位视频有素材后的重开选择/面板状态，保持严格原 ID/目标语义；复跑完整长等待浏览器，补齐 D3 P0 余项。所有门通过再准备 NG4。生产异常单独报告，不在本轮自动修复。
