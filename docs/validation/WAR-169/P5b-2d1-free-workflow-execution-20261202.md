# WAR-169 · P5b-2d1 自由工作流实际画布执行（2026-12-02）

**限定 PASS**：API/UI JSON 导入、双图和单图绑定、H3首尾帧视频执行、来源变更前置拒绝、同步重新绑定、宿主附件离线重开。专用 Qwen/H3 多媒体 UI 及下游消费尚未验收。

## 实现与证据

继承 7e2a965c76bde242ee6892a719e15dc94d5938b4，隔离 v1 提交 cea675d98c335c9cfa4e642b99e6139a2f52f40a（2文件5增4删）。GatewayClient 目录查询明确 no-store；自由卡片将归档及非 image/video 输出显示为禁用执行，与 mapper 校验一致。未改宿主和 Gateway，未安装依赖。归档禁用代码已类型检查，未做单独归档 UI 实测。

证据目录 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2d1/。
命令 ./run-v1-browser-isolated.sh node /tmp/lab/real-workflow-mock/v1-free-harness.mjs r3；exit0、13.77s；3自由工作流提交、3 mock prompt、5次图片上传、0浏览器运行错误、0真实推理/GPU。typecheck/build/离线打包通过。
- 真实浏览器侧栏导入 free-dual-image（原 Qwen inpaint API graph）、free-ui（最小 LoadImage→SaveImage UI JSON）、free-h3-frames（P5b-2a r3已验证 H3 首尾帧图谱，替换模拟输入文件名）。来源快照与最终 graph 均归档。
- 双图素材 A/B 通过宿主上传按钮进入画布。未绑定素材执行时被拒，POST=0；外部追加源文件字节后不刷新面板直接提交，最新 catalog 检查拒绝，POST=0。刷新后执行按钮禁用；侧栏同步后旧 revision 仍禁用，重新绑定后提交。
- free-dual-image：runId 4f17b027-e8ca-4345-9bd0-b763ee235f48，文本 node7:prompt 写入；node1/2 分别引用 A/B 实际上传名，原 negative_prompt 保持原值；1901字节 PNG。
- free-ui-image：runId 71b1882c-a03c-46c0-89cb-222baf8f6118，UI 转 API graph，LoadImage A→SaveImage，1901字节 PNG。
- free-video：runId 1585dc69-23d3-4169-9c0a-f258800722d3，task_2cec01ca-c217-42ba-9567-e26c5d2e868f；H3 FL2VA，node9101/9102 按反向选择 B/A 绑定，node76 prompt 与 node78 seed123 确认；2483字节 MP4，通过原 /v1/videos/:id 查询及 content 下载。
- 同一个自由节点反复绑定三种工作流，保留3个结果附件；最后拦截全部 Gateway 请求重开，视频浏览器解码成功，生成 POST 总数仍3。项目 RkfVef6lLF9Zrjd2n7ERq，节点 canvas-lab-gateway:free-workflow-1796210347738-lxgb8。
- 上传 SHA 次序 A/B/A/B/A（A b00e99d72db618cb54b36bff8c37ec6b5ee9755066a0fc1b0ad68b7f06d51006；B 9c1932bd990bc1b63a88baf19e24857798f84befc5e6b4b95efca49eb9d082ea）。输出预制 PNG ee2623f09ef37c3b6103f5a8a3ac6dc6d210018b2139ca5c6185e671d34b39df；MP4 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e。
- r1 脚本错误假定自由扫描会暴露 negative_prompt；实际仅识别 prompt，r1 未生成。r2 最新来源检查通过，但 locator 错选隐藏 option 未同步，未生成。两轮日志、脚本、源图和请求原证据保留。r3 校正测试契约/定位后通过；非修改 Gateway。包 SHA 2de3d4a17a661496d2c4b514f01bfa5fc05f5054c7cbbbd042b9fc85525cceed；证据清单 SHA 19e3182d12f9790f659305317bc1bcb233f98eee0f641ff8b797322cc29948d2。

## 限制

自由工作流绑定范围由现有 Gateway 扫描契约决定：当前图像输入是可达 LoadImage，视频/音频输入不在自由 mapper 支持范围；Qwen negative_prompt 未暴露，保留原值。两个图片为合成 fixture，不证明遮罩语义或真实生成质量；专用模式需另验。来源状态原服务用 mtime+size，不是完整内容哈希；客户端最新 catalog/revision 检查已证，但读取到POST之间来源再次变化/服务并发同步非原子，不能声称端到端强版本冻结。WebSocket/ffprobe 在本轮快速 mock 环境仍未连接/未安装（此前 P5b-2c2 WS 已单独限定验证）。自由视频重开已完成结果，不证明运行中恢复独立专项。旧结果仅留附件，尚无多结果浏览和下游节点消费。保持未知提交锁、真实取消和资源租约限制。

## 保护与接续

报告写入前正式根/I4e HEAD/status/diff 一致、三正式服务状态/PID/启动时间不变，Gateway 原件与隔离副本各1655/1655 SHA通过，隔离端口无残留。仅本地提交、不 push、不切换生产。
下一停靠点 **P5b-2d2 专用 Qwen/H3 多模式与多媒体画布执行**：优先实际 UI 的 Qwen t2i/edit/inpaint/outpaint，H3首尾帧及参考图/视频/音频按类别与选择顺序绑定，参数与图谱比对、拒绝错误输入，随后 P5b-2d3 下游素材、多结果/复制配置与综合回归。P5b-3 资源租约另验，禁止真实模型/GPU，正式切换另授权。
