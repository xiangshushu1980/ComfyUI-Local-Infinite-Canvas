# M2c · 画布复制、导入导出及原生归档 CLI
日期 2026-12-12；WAR-187；M1 已批准的完整 M2。
## 结论
M2c 候选实现与限定隔离验收 PASS，完整 M2a/b/c 已形成独立维护候选；正式部署仍未批准。维护树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212；M2b 9138603 → M2c 04acbeb7cd5cc305f5e4184a807c9e29c9135043；13 文件，本地提交未推送，工作树 clean。提交前 diff --check 通过，禁用 git hooks。
## 实施与决定
- 唯一归档协议仍为 shared work-archive V4，未改变版本或另造 ZIP 格式。CLI archive resources <document.json> / create <document.json> <resources.json> <output.zip> / validate <file.zip> [sha256]，输入原生文档与明确的资源身份→文件路径/MIME/可选 SHA256，缺失/重复/额外资源、哈希不符拒绝；输出不覆盖。CLI create 不携带聊天、偏好、Coordinator 知识；V3 明确拒绝并提示使用原生 CLI，不自动转换。validate 计算实际 SHA，只有提供外部预期 SHA 才能验证整包身份；V4 本身没有内嵌认证哈希。更新 CLI README 与仓库内 Agent Skill（未发布/安装）。
- 普通复制/导入保留节点、连线、素材、普通聊天及历史分支附件和上下文引用。新 project/thread/resource ID，原数据不改。
- 专业画布导出/复制或导入旧 V4 专业内容默认生成标为「审阅快照」的普通画布；保留已呈现节点、连线、资源及详情正文与版本文字；移除原专业投影、版本操作绑定、托管聊天；普通聊天保留。不迁移 Coordinator 知识、私有 run、执行历史，不宣称完整续创副本。直接原生安装拒绝未脱离的专业绑定。不增加 Space 或持久化会话标记；完整专业迁移另议。
- 安装预检项目/会话/资源标识冲突及项目墓碑，不覆盖；资源和会话先写，项目最后发布；服务端写入队列内失败清理本次新增项；纯 Web 尽力回滚。多作品逐个提交，回执/偏好或界面刷新异常时按确认保存数提示并尝试读回，重导入会产生新副本。非跨存储事务，断电/进程强杀/回滚本身异常及纯 Web 多窗口并发不宣称原子保障。
## 验收证据
evidence/m2c-20261212/：
- final-regression.log 34/34 PASS，4.98s（新归档5，既有M2b及专业回归29）。
- CLI 实际原始 WAR-186 V3 zip 拒绝；V4 原转换包 SHA e985378a4691569a94e42f0bddb8f42fae85d757cb558b2affa8189d44bd3d06、22节点/18图片。原 V4 解包输入通过 CLI resources/create/validate 重建，22/22 节点所在完整 document 相同，18/18 图片 SHA 一致；错误哈希、缺映射、输出已存在、预期整包哈希不符负例均拒绝。未修改原包、未重复 GPU。重建临时目录已清理。
- browser-probe-r2.log：候选真实 CLI Web Vite + FsStorage，loopback 随机端口，独立 /tmp 数据和 Chromium profile、无真实模型/GPU。V3 UI 错误无写入，实际 V4 UI 导入22节点/18图片 SHA 一致，刷新可见；UI 导出22/18 SHA 一致，原生 copyCanvasProject 22节点且资源身份独立；UI 新建/重命名/刷新通过。首次探针自身 DNS 隔离规则未排除127.0.0.1，超时；修正测试规则后通过。不是产品缺陷。
- browser-supplement.log：实际浏览器原生复制含托管专业会话及普通分支附件的隔离 fixture；原专业绑定/托管聊天保留，副本脱离、详情保留、普通历史附件新 key 与内容一致。双作品第二个安装 HTTP500 注入，UI 显示确认1/2且实存1个。专业原始生产项目未读写。
- 重新类型检查 server 2、workbench 22 诊断与 M2b 检查点一致；CLI 另有原有 npm-package-arg/fs-native-extensions 声明缺失以及 server 两项诊断；非全量类型通过。未构建正式发行产物。纯 Web 存储 adapter mock 已验，真实 IndexedDB 浏览器、M2b 真实 Coordinator/多窗口、进程崩溃恢复、正式构建及部署前独审未验。
- 证据清单 SHA256SUMS af35b9e23afee9f090a67f9f5530782b0361456758ecfbffd58592d9b4edd4b0；final-regression.log 96259e41ed9a0ed5b26b0f32fa365324114b273c89f5b3c483b473460bfb3274；browser-probe-r2.log 14ccaad96ca8afe9d2822a04b24eee566f21f2d91e6e3f840b66601dab0294f0；browser-supplement.log 4a09e28823fc6bda407b4c7bbb7a0dfe2d099d0a83a88b7b9b48913832f6e089。
## 收口与边界
正式 Web/SIWC PID73366/418 active/NRestarts0，health HTTP200 protocol12（当时无连接客户端）；原开发 HEAD 17871cf 不变；未部署、未重启、未触碰其他任务及正式数据。M2 已结束候选实施，下一 M3 Agent 会话生命周期与异常恢复审核；当前用户仅批准 M2，M3–M6 不自行扩围，正式部署需独立确认。建议同一维护树接续，先核查真实缺口、复用现有保护，不重新设计专业 Agent。
