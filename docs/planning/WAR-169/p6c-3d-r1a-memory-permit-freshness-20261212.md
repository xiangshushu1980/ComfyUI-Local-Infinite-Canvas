# WAR-169 · P6c-C3d-R1a · 内存许可派发时有效性（2026-12-12）
状态：R1a 定向 PASS；C3d 独审整改未全部完成，禁止合main/部署。下一 R1b 原生Comfy未发送取消，R1c pause原因保留及其他故障补测，然后固定SHA完整回归与Astra复审。

## 基线、复现与最小实现
输入 b387148472e0c2106696bb0ee0a1317367596c97，候选 9d8158646ee05d15a839e67b50d2a84884f56eeb；main 75300398d02c1ee1dfb4eace9eca22d85a8bd9d5 未改变，两树clean。17文件206新增66删除。先加6项反例，旧代码Server 0/5、Gateway 0/1（符合预期失败），其中3项原逻辑缺少许可对象，3项实际派发/执行拒绝缺失。
- Hive单模块返回进程内同步 MemoryPermit 闭包，10s采样有效期减已有样本年龄，以单调时钟限制剩余时长，并核对当前wall age；未来2s容忍不延长到10s以上，回拨不延长、前跳过期拒绝；达到到期边界即fail-closed MODEL_TASK_PAUSED。保留20s等待、2s轮询和Hive阈值，不自动重试或监控已派发工作。
- Comfy gate 在原C2 post-wait校验之后、持久intent最终verify内同步检查permit；过期走proven-unsent settlement，不清除已发送/未知/前序终态receipt。发现strict preview ensure原在send内异步等待，将preview及body序列化提前到最终GPU/lease检查及intent前，真正send前不再await preview。保留原preview绑定及测试，旧未配置gate仍不激活。
- Comfy冷启动：所有原检查后、started标记与systemctl前检查permit。Tela：startup在driver及真实systemd-run前检查，Render在driver及协议POST完成auth/ownership/body准备后检查；poll、download、DELETE、stop不检查。
- Strata冷load：gate及真实adapter完成runtime identity后、HTTP POST前检查；每次新run（含resident）在最终lease/health/GPU/idle后、execute callback入口检查；不作为推理过程中watchdog。移除仓库候选PI server中重复的旧20s冷load wrapper，防止丢弃新增permit并重复等待；只改候选脚本、未改~/.pi/worker安装或运行。真实调用者execute边界之后的外部Worker内部准备/每次token请求不在本轮许可范围；C4路由及PI切换另行验收。
- 剩余采样至实际OS/API操作的不可避免非原子窗口保持明确。没有新Controller、内存策略/WSL/Swap/model配置变更。

## 验收
最终Server136/136、Gateway79/79（包含preview suite）、真实原生host定向2/2、PI adapter3/3，合计220/220，0 fail/skip/cancel。新增R1a 13项，通过名称保存；6项原复现反例全部闭合。覆盖采样剩余寿命/未来偏差/时钟跳变、Comfy最终intent与strict preview及旧receipt保留、冷Comfy启动、Tela启动与第二次render及实际POST前过期/已发送后清理、Strata冷load与resident run及真实adapter最终检查。初轮131+72也通过；最终tsc exit2，与C2原3诊断逐字节一致。固定完整SHA独立双构建逐文件一致，7/7 exports、5/5包指纹。真实资源未调用。尚未进行C3d-R1累计完整488+新测试回归和独立Astra复审，不能据此将P1整个C3裁定为已接受。R1b/R1c仍为阻塞项，另外第二次Tela/resident Strata实例/租约/GPU变更补测待累计验收。

## 现场及证据
四正式服务PID/NRestarts、外部PI server/bundle SHA前后一致，main及候选clean，无真实GPU、Hive写入、生产配置/数据、PI安装、服务重启、部署、合main或push。证据 evidence/p6c-3d-r1a-20261212-yFcyD9/SHA256SUMS，保留失败复现、最终日志、命令、源码diff、提交与双包。
