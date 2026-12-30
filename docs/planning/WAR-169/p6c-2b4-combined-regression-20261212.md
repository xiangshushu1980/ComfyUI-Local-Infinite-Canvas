# WAR-169 · C2b-B4 · 综合回归验收（2026-12-12）
状态：B4 PASS（限定候选、受控回归），下一C2c Astra High独立审核；不代表生产就绪、不合main、不签发激活凭证。
## 基线与执行
C2候选647b2d50200bd9ed78f52b534859339c268adcee；main仍0d7064ab85b449fd67469b034720afe71e950379；两工作树clean。候选累计26文件2571新增34删除，git diff --check通过。本轮未改源码或配置、未commit/merge/push。发现同名B4证据目录已经有一次同候选测试记录，原目录完整保留；不假定其生成来源，独立新证据目录p6c-2b4-verify-20261212-ChJ7X8复跑，不重复计数。第一次命令因目录已存在而停止，未覆盖原文件。
独立测试使用私有临时HOME/TMPDIR/XDG目录、env -i、NODE_ENV=test、有限超时，原C1明确测试命令及R1c资源套件，另增加受影响local workflow suites。未启用真实模型、GPU或生产服务启动入口；真实CPU媒体和回环/进程故障夹具按原测试运行。
## 结果
原正式Server52/52、Director52/52：与C1日志的测试名称及多重计数逐项一致104/104，无遗漏或新增替代。资源Server81/81、Gateway72/72、PI adapter3/3，156/156。核心合计260/260，0失败/跳过。补充local-workflows、real-local-workflows16 pass/17 skip，local-workflow-progress、status2/2；合计35项、18通过17跳过。独立验收总295项=278通过、17预设条件跳过、0失败、0取消。17跳过为原环境条件：10个可选浏览器用例、1个Krea2实际UI源导入素材、6个H3合成视频fixture相关用例；没有设置外部真实资源条件，不计作通过。未声称全仓或真实浏览器/真实GPU全部验收。
TypeScript候选exit2，与C1后续main原3诊断逐字节相同，无新增诊断；本轮不修无关旧错误。固定SHA候选包重新从git archive构建，与R1c包bundle及包checksums逐字节相同，7/7导出、5/5包指纹通过；不安装运行。
## 现场
Web19456/SIWC427/Strata33427/PI33466 active/NRestarts0，检查前后服务状态及旧server/controller/bundle/Hook指纹逐字节一致，health ok/protocolVersion12（本次无连接画布），gpu:0仍strata-caller。未操作实际租约、服务、用户数据或模型配置。R1c 31项旧证据已核验。
## C2c独立审核门
Astra High以只读方式审阅完整26文件delta及R1a-c报告/关键证据，重点确认B1-B3资源所有权、获取意图及失联边界、跨进程锁与TTL、FIFO撤销许可和终态、PI socket正常退出与重启、真实IO和恢复路径、旧writer迁移、未知acquire阻断及正常host重启/重新证明的可用性、图形准入与释放分离、正式Tela及Comfy回执兼容、候选固定SHA构建和默认禁用生产。必须得到实际独立结论并处理阻塞缺陷后才合main；生产native接线/PI切换、真实联合GPU验收及服务重启仍单独授权，C3内存门禁/C4模型路由/C5发行路径另行推进。当前运行契约若缺失，运行中已卸载Strata的图形准入仍保守拒绝，不能直接部署候选；未知获取请求尚无自动解除路径，不把受控回归当实际切换验证。
