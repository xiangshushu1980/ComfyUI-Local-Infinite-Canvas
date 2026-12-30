# WAR-164 · N7a 正式隔离发布与领域故事建立

2026-11-29，Eric。用户批准N7正式隔离切换。直接ChatGPT执行；N6-R2 Ready/P1=0/P2=0/P3=2。N7a PASS，N7b等待实际用户Chrome首次初始化与画布绑定；尚不宣称完整人工切换或WAR-164 Done。WAR-159仍暂停至N7b完成。没有真实GPU/H3、Codex推理、测试审批或生产Gateway改动。

## 正式入口和产物
- 工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 加累计冻结未提交内容。4169路径与N6-R2确认的实际清单一致，重新构建Agent和独立Web成功；不擅自提交/合并。Agent实际dist仍在该固定工作树，Web在新正式根release/web-dist，保留相对编译器/worker/schema依赖；250构建产物摘要，SHA256 627a2c7a5e440fe5aaaf94eb04a96e514cea9f24f6c21e39c429c13564b3b732。源码清单 ec468382e8a92fb3cc66935bf118adfb308ba696d726d56172696bd1a9b50372。
- 正式新根 /home/sean/.local/share/canvas-lab-product-p05-20261129。新ws/backend/home，私有product.json，四类新token 0600（未输出/冻结凭据）。真实新scope ws-5aac21bb-a859-466d-b123-f0861aed6880/ST1/C1。无模拟或真实native配置、默认禁外发，agentEnabled=false，reviewerEnabled=true；首轮由角色HTTP/MCP接续，不冒称UI内Codex Agent已上线。
- 新独立systemd user unit canvas-lab-p05.service，active；未enable自启动，不改旧三个unit。独立HOME、固定node24及原Python PATH，实际Gate已工作。Web http://127.0.0.1:3318/integer-canvas.html，API http://127.0.0.1:17468，实际健康ready且externalDispatch=false。旧Web3000、Agent17373、Gateway8190仍active，未替换canvas.localhost或原生产。初次启动 --initialize-empty，用户实际初始化后必须移除该flag并以同一profile/port重启验证。
- 专用Windows Chrome profile C:\Users\xiang\AppData\Local\CanvasLab-P05-Chrome。用户双击 I:\CanvasLab-P05\Open-CanvasLab-P05.cmd，启动独立Chrome并打开初次入口（loopback CDP9228，仅该专用profile，供后续受控自动化；实际可达性尚待验证）。不在临时Linux headless profile建立正式IDB，不复制或清空旧Chrome存储。DCR调用Windows PowerShell绝对路径被工具安全解析拒绝，因此未尝试绕过；需用户打开专用浏览器。旧日常Chrome origin不能直接承接新authority。切换后以此独立浏览器为实际工作入口。

## 正式领域故事
使用实际runtime owner、CAS创建新独立业务对象，不复制数据库；SC1 V4、S1 V5、S2 V6（仍48mm）、SEG1未生成、E1/2/3 V1/2/3。原Plan逐字段精确复用（仅业务身份变更），新Plan hash 6519fc768e9a966a072affbf3510b20e829bf08035c68878936177dffff96059；pinned旧I4c Blocking preview验证通过。只从既有验证成功的基准创作材料复制7文件Handoff至新故事实际根，原始基准handoff SHA f17322c3d06da14fe9fa04d1f52661d6759ea1cd195d32e29b5e89104c47e5b4，核对真实新Plan完整字节，未继承旧审批或执行结果。7对象6版本，task/attempt/Gate decision/workflow grant/batch/resource grant/take choice全部0。正式Plan和Handoff准备11/11实际核查。6个原媒体精确SHA核对后复制至 I:\CanvasLab-P05\media，标明历史视频非新Take；尚未导入新浏览器画布。新C1已分配但浏览器Graph未初始化/无连接，不能声称已有完整可见新画布。

## 回滚与接续
停止新独立unit: systemctl --user stop canvas-lab-p05.service；保留新根/profile/分配器及所有证据，旧canvas.localhost/旧I4c原入口和数据不被覆盖；旧源树未修改。不要将新的短ID解释到旧Workspace。I4c隔离旧端口3317/17467当前未监听；如需原I4c，按旧I4c1权威报告恢复其独立入口，不冒称当前旧验收服务运行。正式P05入口是3318，不切换主Gateway。新旧数据与实验根均保留。
N7b：用户双击专用Chrome入口并报告打开；检查实际browser connection，建立C1图、导入3原实体参考+2历史静帧+1历史视频、布局及7专业视图，校验source/hash及重启同profile真实恢复，撤去initialize-empty；不复制测试IDB。若CDP未通，通过实际UI和MCP按需操作，不新建另一profile、不重复分配。验收后WAR-164收口，恢复WAR-159 I4d，在正式Story真实CPU基线后由用户确认并亲自修订S2，保留新Gate待用户决定，真实首次H3另授权。不重新跑自动矩阵。
证据 ~/.local/share/canvas-lab-validation/WAR-164/N7/；29文件N7a-evidence-manifest SHA256 076a9a907c522073d08aeeccc8600f04c03ca962efa54793546ece43461ceaed；N6-R1a/b/R2 53+23+6全匹配，四个SQLite在线只读backup integrity/FK通过。保留启动服务，等待实际用户浏览器接入。
