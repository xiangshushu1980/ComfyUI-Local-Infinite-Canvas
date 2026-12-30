# WAR-169 · P5e-NG3-R2 长等待与视频面板检查点（NG3 P0 尚未全部验收）

2026-12-03，Eric / kshell DCR。依据 D1、D3 及 NG3-R1 权威验收。
隔离工作树 war-169-native-generation-20261203；输入 ba5b384b861860bec0b42217028943042ac3b561，提交 4c1e05c7c4f29fafa2a580f3741c62e925a0e101；未合并、部署。预存插件 node_modules symlink 未纳入提交。

## 根因及整改
- 视频回填后重开：repro.log 证实视频节点已选中、工具栏存在但生成面板缺失；MediaPlayer 阻止 mousedown 冒泡，原面板逻辑依赖 finishNodeDrag。捕获阶段仅对单选、显式本地工作流 video、媒体交互区域且非面板自身打开面板，不拖动、不自动聚焦、不改播放器或线上行为。
- 测试夹具 2x2 PNG 回填导致节点缩到 2x2，点击命中缩放手柄；改为 256x256 合成 PNG 并验证实际宽高。未修改正式节点尺寸逻辑。云视频 options.seconds 使用官方原有字符串 "6"；修正测试断言，不改变产品请求契约。
- 扩展真实隔离宿主 Chromium mock：执行不可用和目录离线仍保留本地选择，不回退线上；跨项目同 node ID 不串任务；停止等待后删除原槽，完成旧任务并刷新也不复活。
- 固定 H3 HTTP 测试补充 raw/delivery 两个不同 key、原始字节及交付字节在重启前后可读取的断言。

## 验收
| 项目 | 结论 |
|---|---|
| R1 已通过项及保存先于提交、明确拒绝/未知回执、同 ID 恢复、重跑与新生成、动态参数/非法参数、错误素材恢复 | 复跑 PASS |
| H3 whole-node、单张有序输入、六段 prompt、停止等待不 cancel、原任务恢复 | PASS |
| 超过 60 秒等待、视频重开、尺寸/时长/字节、素材唯一 key、无重复写入 | PASS；r9 63044ms，完整用例 79915ms（进程 80165ms） |
| 线上图/视频 mock 请求与回填、无 key 拒绝、SIWC fixture 不变 | PASS |
| 本地不可用/目录离线不回退线上、跨项目隔离、删除原任务槽不复活 | PASS |
| 本地 mock 提交共8次（含明确拒绝），云2次、cancel 0、channels PUT 0、测试收集错误0 | PASS |
| H3 raw/delivery 双 key、重启后同字节及一次 mock prompt/acquire/release | PASS；h3-raw-delivery.log，22190 bytes |
| CLI UI / pure Web 构建 | PASS，build-r1.exit / web-build.exit 均0 |
| 关键协议/工作台回归 | PASS，235 pass / 17 opt-in skip / 0 fail；regression-r2.log |
| TypeScript | 既有诊断未清零：Workbench 23、Server 1；非 clean typecheck |
| pure Web 运行时拒绝、创建页、Agent/plugin、编辑入口独立运行测试、result.applied 实际事件验收 | 尚缺独立运行证据；静态代码与通用回归不能替代 D3 验收 |
| NG3 全部 P0 | 尚未全部签收；不得进入 NG4 真实执行 |

浏览器测试 r8 短等待和 r9 长等待均 exit 0。早期失败日志保留，不覆盖。模型 HTTP 全拦截、隔离 FsStorage、禁用 executor，真实外部网络请求阻断。固定 H3 HTTP 使用合成媒体及 mock Comfy/Hive，非真实模型。构建使用隔离 /tmp 产物，最终代码与构建运行时源一致；新增 raw/delivery 断言仅测试源码变更。

## 复现与证据
证据：war-169-v1-isolation-20261202/evidence/P5e-NG3-R2-20261203/；SHA256SUMS SHA256 de7a566b56292b26bb7d0fe28274631db0513759cdfd93b9a0abd3dfe4563ad9。已检查 manifest。R1 原始证据保留。
主要日志 browser-expanded-long-r9.log、browser-expanded-r8.log、h3-raw-delivery.log、regression-r2.log、build-r1.log、web-build.log、production-readonly-final.log。浏览器 fixture 已保存在 browser-fixture.mp4，H3 原始合成夹具来源 evidence/P5e-CS5a-2-fixed-workflow-20261203/，复制后专项运行。
复现：沿用 R1 的 CLI 构建、回归和 Chromium 环境变量，WAR169_NG3_LONG=1，WAR169_NG3_VIDEO 指向 browser-fixture.mp4。另用 apps/web/node_modules/.bin/vite build --config apps/web/vite.config.ts --outDir 隔离目录；WAR169_H3_FIXTURE 指向复制的三份合成媒体，node_modules/.bin/tsx --test --test-name-pattern='fixed H3 SaveVideo native HTTP delivery and restart' packages/server/src/models/local-workflows.test.ts。

## 生产边界与下一步
22:10:07 +08:00，正式 canvas-lab-web.service MainPID=0、activating/auto-restart、NRestarts=576，3000/17373/8190 无监听；agent/gateway inactive；lslocks 未见 standalone.lock。启动失败根因未确认，先前 journal owner 不可沿用，未见锁不代表获得执行权。本轮未改/重启正式服务、未操作生产画布或 journal、未领真实 Hive lease、未执行真实模型或 GPU 推理。
下一轮从 4c1e05c 仅补齐剩余入口/事件 P0，避免重复已通过长等待；若代码变化再跑必要回归。NG4 准备条件：NG3 P0 全通过、正式服务故障与 journal 执行权归属经核查、用户确认生产执行权切换方案、Hive 规则和租约正常。不能绕过 Hive，也不能借生产异常自行接管。
