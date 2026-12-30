# WAR-169 · P5b-2d3a 多结果、下游原生素材及配置副本（2026-12-02）

**限定 PASS**。继承 cf42ed013f54ac5d8fc3815f3c086eaccadfc74b；v1 插件提交 a7b4e60eea1b9d58b217fcf6b456c21cb324773c（2文件47增4删）。复用官方 SDK canvasImportMedia 与 transact(add_node)，未改宿主、Gateway 或依赖。最新完成 run 的结果 slot 可选择、持久化并在节点显示；导出前读取宿主附件并核对 bytes/MIME/SHA/owner，调用官方媒体导入形成原生节点与来源连线。新建配置副本仅复制当前参数和素材引用，不复制 run、附件、选中结果。通用 Ctrl+C/V 仍保持原宿主规则及外来任务保护。

## 实验

隔离证据 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2d3a/；命令 ./run-v1-browser-isolated.sh node /tmp/lab/real-workflow-mock/v1-downstream-harness.mjs r1。exit0，13.62s；类型检查/构建/离线打包通过。3生成POST/4 mock prompt/2下游上传/0 browser pageerror/0真实GPU。第二个 mock prompt 预制输出替换成冻结 ref-b.png，以区分两张图，其他使用原 fixture。仅隔离 mock 变更。
- batch 2e96fcf5-620d-4810-b36d-49f5ee1cd83f：Z-Image batch2，两个独立 slot，首图 mock.png SHA ee2623f09ef37c3b6103f5a8a3ac6dc6d210018b2139ca5c6185e671d34b39df；次图 ref-b.png SHA 9c1932bd990bc1b63a88baf19e24857798f84befc5e6b4b95efca49eb9d082ea。实际 UI 选第二张，解码并从 Blob 读回 SHA，转原生图片，来源连线；刷新后选项及显示仍为第二张。
- copy canvas-lab-gateway:workflow-dda13dc7-3670-496d-a5f9-a1399af87743：新建配置副本，配置一致、无 run/attachments/selection，原节点回执未变。
- video-from-image 7deb53ab-950c-4e4e-b98c-8483b3131870：副本改 H3 first，真实原生图片作为首帧；上传 SHA 确认选中第二张图而非第一张。生成模拟 MP4，导出原生视频并建立连线。
- video-from-video 53e712db-74ef-422b-9eb2-db8518ea9aa4：第二配置副本只复制配置与引用，去除旧图引用，使用前述原生视频作 H3 ref；上传 SHA 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e，与原输出一致；图谱 socket 正确。完整快照/图谱/请求/截图归档。
- 包 SHA 60b3d8ed8d4bf5852081cc56cf452f098308f7fd1d92545e637c758979727d38；证据清单 SHA 787867dc6d1e203c07bc87753d648af51a2856196731fc777d16bb330b8b5989。

## 限制与保护

只浏览最新完成 run 的多个结果；旧 run 附件保留但未实现历史浏览。显式转原生素材而非直接 nodeResources 提供附件存储键（宿主 image/media 存储差异），因此需要一次用户动作；没有重复生成，可能新增存储副本。复制配置按钮是独立明确行为，不改通用复制。未证导出过程与删除/重试同时发生的竞态、自由节点独立复制场景及多标签页。预制结果不证明真实推理、转码、音画质量。报告写入前正式根/I4e HEAD/status/diff 不变，三服务不变，原 Gateway 与隔离副本各1655 SHA一致，隔离端口无残留。仅本地提交，无生产切换。
用户授权无实质错误时连续自动推进测试，无需每小步确认；仍在重要错误/决策、资源授权、上下文或正式切换门停靠。下一步 P5b-2d3b 综合回归：使用此最新包运行前置目录、配置、请求映射、图像/视频、生命周期、归属预览、自由及专用模式回归；通过后 P5b-3 资源/维护 mock；禁止真实GPU。
