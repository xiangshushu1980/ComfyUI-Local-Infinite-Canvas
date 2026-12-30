# WAR-164 · N5b2 — 受控执行与候选验收

2026-11-28 · scoped PASS / N5b closure / Ready for N5c。用户明确要求加快自动测试，转人工真实使用发现问题。只验核心正常路径，不扩大外围功能与灾备矩阵。Eric，原N5a/workspace-r2，正式构建版CLI/Chrome/角色HTTP，复用新SEG1/V7与T3/A3；未重跑CPU或Compiler。新私有配置product-n5b2.json仅新增固定native worker pins，正式服务外部发送仍禁用；单次明确受控本机loopback使用历史R2视频作为测试字节，不是新生成。

实际14/14 PASS，50466ms。P4/T4新准备、显式测试workflow/batch/模拟lease，准备不提前创建Attempt；正式外发route拒绝；停止服务后以现有正式Runtime的受控transport调用一次，lost-ack fixture本机1次post、GPU0，A4成功回执，第二次dispatch blocked。重启正式服务，模拟Take available=true / selectable=false，技术媒体review pass、历史视频字节SHA精确，隔离测试Director review，正式selected拒绝409，记录一次rejected（current_take_choices为拒绝记录，非已选Take）。共4成功Attempt，真实Chrome A4短引用可见，无page error。真实H3/GPU/Codex调用0，无正式用户审批。未实测真实provider/真实创作质量；不能用模拟候选替代人工验收。

SQLite4/4、4169累计源未改、4903前序稳定证据一致（历史空WAL例外不变）。服务及Chrome停止。原工作根保留，配置product-n5b2.json。证据 ~/.local/share/canvas-lab-validation/WAR-164/N5b2/，execution.json SHA d91dbb509a35b6a53d0b1e4186fc98686f6e1ed6221ef7a4aa6ceda4c8628e0b，24文件manifest SHA 65f80d65591a9d105ab8b1fa62450ac998f171e56cb420edf6c328012f6f3d77。frozen-authority为DB与新增证据增量，未变化大文件参考N5b1冻结副本。未改生产/提交/部署。

下一步N5c：一次同范围实际旧/新身份、默认上下文与创作内容量化收口，复用现成证据，必要时只读补测，不增加测试矩阵；随后N6独立集中复核及用户批准正式切换。非核心外围和真实使用体验后续人工使用发现问题再定向整改。WAR-159暂停至P05切换。
