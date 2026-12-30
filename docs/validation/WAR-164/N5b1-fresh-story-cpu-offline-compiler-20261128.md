# WAR-164 · N5b1 — 新故事专业输入、CPU CameraPair 与实际离线编译

2026-11-28 · scoped PASS / Ready for N5b2。Eric DCR kshell，隔离工作树 war-164-p05-20261128。当前ChatGPT直接实施。未改源码、未提交、部署或切换生产。无真实GPU/H3/Codex推理。

## 工作根与输入
继续N5a原 workspace-r2（ST1/C1、SC1/V4、S1/V5、S2/V6、SEG1），不复制旧数据库、旧Attempt/授权。正式构建版CLI launch、Chrome、实际bound stdio MCP、角色HTTP。新私有配置 product-n5b.json 同根同profile/origin，仅handoffRoot改为新ST1根；原冻结product.json不变，无native provider配置。重新冻结新handoff f17322c3d06da14fe9fa04d1f52661d6759ea1cd195d32e29b5e89104c47e5b4（7文件），新Plan SHA 6519fc768e9a966a072affbf3510b20e829bf08035c68878936177dffff96059。旧源handoff、三张实体图、对白、原48mm近景提示词及原Plan创作语义不变，重写必要镜头/版本引用及package digest；真实只读Blocking source通过新scope几何契约验证。此前S5/S9 44mm实验不是本轮输入。

## 实际执行及限制
- P1/T1/A1 对S1、P2/T2/A2 对S2，实际Blender5.3 CPU reopen、rendered=false、reviewOnly=true；独立新的证据与同一新BL1绑定，CameraPair顺序/身份/摘要校验通过。不是新GPU静帧或真实视觉效果验收。
- P3/T3绑定SC1/V4、S1/V5、S2/V6、固定T1/A1与T2/A2及新handoff。先在无Gate、仅Gate A时实际run_local均blocked；隔离文本/CPU测试评审与角色审批明确actor N5b1-isolated-text-CPU-regression-not-user-approval，非用户正式创作授权。Gate B条件批准并保留三条风险：旧Gaussian遮挡、地面/视线/表演未证、原48mm近景实际H3构图未证。双Gate成立后一次实际CPU离线编译，A3成功发布SEG1/V7，SHA 62a9b69863fedfe81a2fd23c4673543b0874f85a39b7e5596fd1ec22c2bd7420。192帧/8秒/24fps、唯一对白、三图及新CameraPair固定依赖一致，offlineOnly=true、executionEnabled=false。
- 正式外发route拒绝；真实模型、GPU、H3均0。重启后相同三成功Attempt、同Segment V7，无重复执行；正式Chrome任务短ID及VW4 V7可见，无page error。整轮20/20 PASS、65120ms；新3 Process/Task/Attempt、1 BL、3 artifacts、7版本、1 review/2测试decision/3风险/3 workflow grants；generation batch、resource grant、external ID、Take choice均0。冻结脚本首轮检查总数误填19，按20实际记录修正，未重跑。
- SQLite4/4 integrity/FK；4169累计源逐项不变；原I4c4045/4045、前序4845/4845证据匹配，已知历史空WAL例外不变。服务与Chrome已停止。保留原工作根和私有角色凭据；冻结authority为独立文件复制，不把后续可写DB纳入manifest。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N5b1/
- execution.json SHA256 171b414798b03eae34f6e7f562634d35263fc4b6810b84f38da9dd694c132adf
- segment-manifest.json SHA256 62a9b69863fedfe81a2fd23c4673543b0874f85a39b7e5596fd1ec22c2bd7420
- 58文件 evidence-manifest.json SHA256 29b47ea9618b85209a8fe9520ab9999bfbfb1586d2ce03268ebd79ce17fcce33
- preflight.json、execute-n5b1.mjs、camera-S1/S2.json、editor.png、domain-counts.json、product-n5b.json、frozen-authority/。

下一步N5b2：继续原workspace-r2，复用新SEG1/V7与A3，不重跑CPU或Compiler；仅受控本机loopback/已有视频字节验证Native准备、显式测试批次/模拟租约、回执与重启恢复、候选可读且模拟Take不得正式选用。不得冒充真实生成/用户批准，不自动外发真实服务；真实推理另批。随后N5c同范围量化与用户验收，N6独立复核和用户批准切换。WAR-164 In Progress，WAR-159暂停。
