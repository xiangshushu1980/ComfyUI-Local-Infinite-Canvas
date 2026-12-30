# WAR-164 · R3a 正常产品界面隔离发布
2026-11-29，Eric。R3a 发布与现场后验 PASS；R3b 真实 C1 用户 Chrome 待连接，WAR-164 未 Done，WAR-159 I4d 暂停。
## 前置
kshell Eric Online。R2a/b 12/12 合并源清单匹配。旧 Web3000/Agent17373/Gateway8190 健康200，候选17468健康200，3318入口200（3318/health 404为静态入口无该路由）。候选 registry C1/ST1 ready、创建命令6 published、canvas_allocations 0；Windows专用profile已有3318 IndexedDB目录。无建立中的17468 TCP连接、9228本地CDP不可达、无待写入marker。不能据此宣称实际Graph读回；用户报告已初始化C1与registry一致。未建立第二profile。
## 发布
只改 web/src/integer-main.tsx 正式 ProductEditor 默认 normalPresentation 为 ui!=diagnostic；测试宿主默认保持。源 SHA256 5ae96549caf900293b2d40ae9dc35a6e30dd83f9059495c6278d78787ecbc2f2。TS PASS，build PASS 1.66s（已有chunk/dynamic import提示）。新HTML SHA256 361255b2ff12694af35c3164f58471be4c7302b80d84d5d341f776adaf26e355。
同一候选根同一端口/profile/token。保留原 web-dist 到 release/web-dist-before-R3，新构建暂存并切换；只停止/启动 canvas-lab-p05.service，unit移除 --initialize-empty，不更改其他配置、enable或生产服务。原unit、新unit及36文件新旧清单保存在证据根。发布后36/36新文件、6个实际HTTP入口资源SHA匹配，HTML initializeEmpty=false；17468 ready、externalDispatch=false；旧三项服务仍200。原产物36/36回滚清单匹配。
后验registry仍1 C、1 ST、1 published、0 canvas allocation；领域7对象6版本、task/attempt/Gate decision/workflow grant/resource grant/take choice全0；未执行GPU/H3/Codex或镜头修订。候选unit active/disabled，PID40530。无正式画布写入。postflight.json SHA256 9fd365e7aa5e535fdc65b836c810bce2cba7ec43a8858e85ffcb440df7d34c7f。
## R3b
用户在Eric双击既有 I:\CanvasLab-P05\Open-CanvasLab-P05.cmd（同一专用Chrome profile），打开 http://127.0.0.1:3318/integer-canvas.html?canvas=C1&story=ST1 。诊断入口追加 &ui=diagnostic。先回读真实Graph及目标连接；若空画布，仅复用已有正式对象和6历史媒体按来源标识建立专业视图，不重建C1/故事、不生成新Take。实际短引用、焦点/标题拖动/调整大小/刷新重开/Agent控制连接及真实专业内容验收；内置Agent会话配置仍未启用。R2外围差距明确判断，不扩大测试矩阵。用户确认后才收口WAR-164并解除WAR-159。
回滚：仅停止候选unit，保留当前新版dist另名，恢复 release/web-dist-before-R3 至 release/web-dist；保留同一数据/profile，不再初始化，采用已移除initialize-empty的unit；daemon-reload按需，启动候选并检查健康。旧unit备份仅作证据，不能盲目恢复初始化flag。证据 ~/.local/share/canvas-lab-validation/WAR-164/R3-release/。截图与正式浏览器读回尚未取得。
