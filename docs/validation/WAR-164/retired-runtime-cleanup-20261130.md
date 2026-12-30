# WAR-164 废弃运行环境清理（2026-11-30）

历史执行记录，非后续验收前置。用户授权清理已确认废弃的运行环境与入口；保留现行 R4b 及未提交开发成果。

## 已执行并验证
- 删除已 inactive/disabled 且无依赖的用户级 canvas-lab-p05.service 配置，执行 daemon-reload；LoadState=not-found。未重启服务。
- 删除 /home/sean/.local/share/canvas-lab-product-p05-20261129（约 24 MiB，废弃候选运行数据及构建产物）。
- 删除 /home/sean/.local/share/canvas-lab-validation/WAR-164/R5c-disposable-20261130（原约 160 MiB，临时失败试验环境），其 8 份报告及日志先逐份校验后保存至同级 R5c-retired-evidence-20261130，权限 0700/0600。原 copy-report.json SHA256=5d48e9837bf53332a00da7c1e8ffaa233a419172701599b2f7b8c043482ed77b；relocation-report.json SHA256=7fbcafb36d09c2cf9c156e6447ac0a4a921dab752b48c10c758090a3749e10bb，清理前后一致。临时认证目录未保留，未读取或复制凭据。
- 删除 /mnt/i/CanvasLab-P05/Open-CanvasLab-P05.cmd；保留该目录下 media（素材来源尚未单独核对）。

## 保留及现场校验
- 正式 Web/Agent/Gateway 3000、17373、8190 全部 HTTP 200，systemd active，原监听进程不变。
- R4b 原编辑器预览 3318、17475 均 HTTP 200，原进程、当前测试认证环境保留。
- 两个 WAR-164 工作树及未提交改动、其他实验记录与历史报告原样保留。源码归并和进一步清理留待产品验收后的适当时机。
- 现行 Linear WAR-164 正文已按新产品目标重写；本次没有改变任务范围或验收条件，无需追加清理流水账。
