# WAR-169 P6e · 正式部署验收
用户明确批准正式迁移和部署。固定候选 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，旧main d721385 已在验收后 fast-forward；现行正式发行 unified-f10f254-war169，main与发行一致，无push。
- 初次实时local-workflow/status查询5s超时，延长后确认idle/active=false。22文本记录（6 failed/13 completed/3 idle），4生成任务completed，5 Story无活动任务，Web clients=0。停服后再次核对记录/锁/监听。
- 第一次停服后无超时socket探测阻塞，中止探测、恢复原服务，未迁移。第二次完成467普通文件完整备份及字节/权限校验，但SQLite普通只读连接产生WAL/SHM，严格源一致性断言停靠并恢复原服务。第三次重新确认空闲并停写，原根与已验证备份完全一致，无侧车；使用immutable只读核验，原根不改。
- 备份 /home/sean/.local/share/canvas-lab/maintenance-backups/war169-p6e-20261213-iOHalI（0700；原运行目录/原units/drop-ins/工作流设置及私有source-manifest）；迁移仅明确运行数据，5库V19 quick_check、外键、项目绑定、逻辑dump SHA完全一致；仅5 scope文件及registry文件重定位（10个路径），其他字节/权限一致。新根 ~/.local/share/canvas-lab/runtime，原根原样保留。独立工作流设置local-workflows-war169.json。
- Web/SIWC基础unit与覆盖文件4个精确修改，消除旧worktree引用；保留端口及SIWC依赖/WS/affinity/UMask/state。新Web PID361969、SIWC PID362119 active，Caller PID318914未变；Web health ok/protocol12，五个Story只读状态initialized且绑定完整，原workspace项目/聊天/媒体等非private文件逐字节核对通过；SIWC实时phase ready，9模型可用，未重新授权。正式资源状态idle/active=false，未执行真实推理/GPU。
- 发行392文件sha复核通过；未实际在浏览器编辑/生成，未跑真实模型，未清理历史或修改外部资源服务/调用方。main只做ff-only，不改历史。旧正式发行与原数据完整保留；如新根发生用户写入不可直接回滚旧数据。旧Director冻结。
- 下一P6e历史清理审计：明确唯一开发根及历史refs/独有未跟踪资料保护；C4 R5b与WAR-179 WIP、旧仓库、研究资料及回滚材料绝不盲删。清理另行批准。P6f最终收口。私有remote未指定，官方upstream禁止写入。
证据：evidence/p6e-deploy-20261213-2KwkWf/SHA256SUMS SHA256 c1a620cca6c9496572a4dfd5aafecdcbb476fa4282508390c3599d4107f689c7。
