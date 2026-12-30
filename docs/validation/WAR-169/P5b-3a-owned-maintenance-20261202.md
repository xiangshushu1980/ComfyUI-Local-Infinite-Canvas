# WAR-169 · P5b-3a 自主维护整改（2026-12-02）

**限定 PASS：独立维护运行路径与通用 API 门通过；不是完整资源安装或生产可用 PASS。** 原 P5b-3a 前置报告、P4b 方案 SHA 已回读匹配。独立 v1 分支提交 5f4b307ba5737f5582d790efe26dcb58ef903a24（父 a7b4e60eea1b9d58b217fcf6b456c21cb324773c），141 文件，仅 comfyui-gateway/，无依赖、数据、完整资源包进入 Git。原始 MIT LICENSE、prompt skill 的许可和文件相对路径保留。根目录而非 services/ 是为避免 appRoot/旧相对依赖移动。代码导入来源为 P5b-0 冻结副本，1655 文件 SHA 匹配；资源目录 866 文件清单、15 个 LICENSE 路径清单及 index 本地引用可用性在 candidate resources/payload*.{sha256,txt}；5 个原资源引用在冻结来源已缺失（3 H3 VAE ONNX、2 LoRA），不得把索引存在当成本地资源已安装。未复制大型资源入 Git，隔离运行副本使用原冻结 payload 和依赖，没有安装/下载。后续 P5e 前完成独立部署资源物化/许可与缺件核对。

## 实施与证据

- loadConfig 强制 independentMaintenance=true、updateEnabled=false、所有旧 updater/index URL 清空，不受历史 override/env 反向开启。recoverWorkflowBackups、restoreInterruptedUpdate、applyUpdate、checkForUpdate 增加独立门；状态 GET 保留本地只读，实际 restore/apply HTTP409。历史 updater 函数和直接 fixture 保留，不等同运行入口可开启。启动自动节点 bootstrap 在独立模式禁止；未修改原服务或启动器。显式资源安装接口及下载源保留，未实际执行。
- 本地 index 唯一权威；refresh/missing/corrupt 不从远端或缓存回退；loopback remote 计数 0，旧缓存字节不变。合成 LIVE/OLD/PENDING 三文件及备份恢复 marker 检查通过。
- 隔离候选测试：maintenance 2/2；定向 43/43；gateway HTTP 14/14（原13+新1）；原 request mapping probe 12正例/11拒绝、13 mock prompt/13 uploads，产物及输入 SHA 原断言保持，非 GPU。mapping fixture preview WS 警告仍存在，不等同真实预览验收。
- 额外 updater/resources/resource-index-compat 58 例，候选和旧副本均 56/58；同两失败：resources.test.js:819 期望73实际76；:1454 prompt-local 的 image_pe_node 违反旧“pack 不列 node”断言，当前该节点 autoInstall=true、bundleDir 指向原本地 Qwen enhancer、无 SHA 字段。此为迁移前已存在的目录/测试契约差异，不改测试、不删节点、不扩大安装行为；生产前需确定本地节点许可、锁定来源及显式安装政策。未证明全套测试无失败。
- 原 Gateway 与只读隔离副本各 1655/1655 SHA 最终通过；正式根、I4e HEAD/status/tracked diff 在保存本报告之前不变；正式三个 service PID 432/430/431 与前置一致，active，未启停。隔离端口无宿主监听残留。候选旧未跟踪 plugin/node_modules 保留。首次 hash 核查命令 cwd 错误，保留失败日志，修正目录后实际全匹配。
- 原始证据：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/，manifest SHA 6e37968fc66ba511fb56d467d4ff123f175a4f1ca0b59ae0c00193a0d3a1176a；新增候选 runtime 仅在 bwrap 网络/PID/设备隔离运行。无真实 Hive lease、GPU、模型、正式切换、推送。

## P5b-3b 前置调查与重要决定

现有 Hive 真实权威 CLI 支持 inspect、occupancy、lease acquire/heartbeat/release。DCR 原生 helper 仅转发，不负责 submit；Codex/Pi prepare 依赖真实会话身份。浏览器 Gateway 本身没有 Codex/Pi 会话，旧 comfy-client 可直接 submit/cancel/interrupt/freeMemory，runner 自动 OOM free+重试，optimizer 有三个 submit 入口及空队列 free，interpolation 独立 submit，tasks.cancel 调用同 client；还存在自动发现后端的路径。当前候选没有共享门，不可生产连接 ComfyUI。

需要确定人工画布执行的租约所有权（重要技术决策）：建议 Gateway 作为实际调用方，按一次用户明确发起的生成 run 通过现有 Hive 直接 lease acquire，以真实服务/run owner 持有/核验/续租，记录 one-shot intent、promptId、终态；不假冒 Agent thread。Agent Native H3 仍走自己的真实会话租约，不重复申请或移交。共享门位于 comfy-client 的实际副作用入口，必须锁定真实 backend，拦截缺失/过期/错 owner/错实例/未授权次数，未知提交锁定不补发；取消只限已绑定 prompt，free/OOM 需单独许可且队列空闲复核，不把默认重试当额外授权。另选外部预先获取 lease 作为调用凭证会增加手动步骤和生命周期协调复杂度。决定后先 fake provider + loopback 验证，仍禁止真实租约、GPU/模型、正式切换。P5b-3b 尚未实现，P5c 未开始。
