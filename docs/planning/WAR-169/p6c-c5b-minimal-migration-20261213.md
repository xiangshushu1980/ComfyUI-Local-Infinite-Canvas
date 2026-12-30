# WAR-169 P6c C5b · 最小迁移方案收口
2026-12-13 用户确认进一步压缩维护范围：C5b 收口方案，不追加旧 Director 内部研究；取消 C5c 主动拆分、重构与清理，冻结现有兼容代码。直接进入 C6 现行基础设施验收，P6d 只吸收明确有价值的上游改进，P6e–f 统一版本及路径。未来 Agent/创作工作流/画布另行设计。

## 已核查现场（非迁移验收）
- 候选 02cf47c895ad38762e6a3fbdea66c87b79b91d20，main d721385。正式发行 unified-0d7064a-war187；真实 RUN_ROOT 位于 war-169-v1-isolation-20261202/human-acceptance-20261202，约139 MiB，477个普通文件，未发现符号链接或特殊文件。根内混有历史探针、日志、截图、临时文件和私有资料，不盲搬整个实验树。
- 工作数据保留 workspace（含 assets/chats/projects/private/plugins/library/scripts）、registry、story、stories、deny-runner.py；根内其他资料原地保留并列入备份/归档清单，待停写时核对，不直接删除。生产 Host/Director 打开上述 workspace、story/stories；HOME 为 /home/sean。
- Registry 5条绑定全部在旧 RUN_ROOT 内。5个 director-scope.json 的 workflowRunner.script 指向旧根 deny-runner.py，hash 与原文件一致。5个 SQLite V19 只读事务 quick_check 通过、外键错误0、project/canvas绑定一致，文本列未发现历史worktree路径；5库均有侧车，不能用运行中裸拷贝视为一致快照。JSON 结构检查仅发现上述10个精确引用，private/plugins/scripts未发现worktree字符串；不声称二进制或全部历史内容已证明无引用。
- local-workflows.json 只需更新 workspace 和 workflowDirectory；固定工作流旧 WAR-159 路径与候选目录 diff -qr 无差异；sourceDirectory 保留 ComfyUI 外部来源，instance/receiptRunId 不变。
- SIWC 10个tracked文件与正式工作树逐字节相同；保留现有17390/17392/17393、现有 SIWC_DEPENDENCY_ROOT、WS/affinity配置、~/.local/state/canvas-lab/siwc 的DPAPI和登录状态，不读取或复制凭据。现有 siwc-ws-v2 无外部/破损symlink。有效unit使用 WAR-159 代码；基础unit还引用早期实验keyring启动器，正式切换时一并消除旧路径。
- 此阶段只读审计与方案完成，不进行独立迁移模拟、不声称迁移PASS；未修改应用或服务。旧C4/R5b保留。

## 正式切换最小顺序（合并、停服、迁移、切换需另行批准）
1. C6基于02cf47c及后续批准提交构建固定SHA完整发行；检验现行画布、存储、媒体、资源准入与释放、SIWC模拟传输和启动器。不要重测旧D7业务体系，不新增迁移框架。
2. 在明确授权的维护窗口，确认任务/资源终态；停Web（含Director）和SIWC，确认停止与锁已释放，禁止自动终止无关资源作业。停写后记录源文件清单、SHA、权限、DB完整性与逻辑快照，备份旧根及旧配置/units；保留原根和旧发行。
3. 目标建议 ~/.local/share/canvas-lab/runtime（审计时不存在），使用独立空目标及0700根；将明确的运行数据复制并验证源/副本逐文件hash；不复制登录凭据到新位置，不覆盖已存在目标。确保SQLite停写后完整复制DB及必要侧车，核对库逻辑和绑定。禁止对原数据做全局字符串替换。
4. 仅在新副本重定位5个registry authorityRoot与5个scope workflowRunner.script，保持scope JSON紧凑序列化及字段顺序、其他字段和runner hash完全一致；核对新路径均位于新根，所有身份/序号/历史原样。准备独立的新local-workflows.json，改workspace和指向新发行的workflowDirectory；不改原配置。确认私有目录与文件权限。测试源与目标不会同时开写。
5. Web unit使用固定发行native/launch.sh及明确环境；SIWC unit使用同发行scripts/canvas-siwc/login.mjs，清除覆盖后的旧依赖路径，保留所有有效原配置与state；不重建WS依赖，不改变OAuth身份/端口。按原顺序启动Web与SIWC。只验证现有行为、数据读取和绑定、登录状态、资源状态，不实际推理/GPU测试，除非另行授权。
6. 若验证失败，停止新服务，恢复原unit/config/旧发行和旧根；若新根已发生真实用户写入，不盲回滚至旧数据，先停写保全并确认处理。验证通过后才允许逐批历史清理，保留原始证据、独有成果及回滚材料。

## 下一检查点
C6 单一精简底座验收，复用 C2/C3/C4-Core/C5a 已有证据，补必要的SIWC模拟及发行完整性验证；不继续拆旧Director。P6d选择性上游审计，P6e正式统一及授权清理，P6f收口。
