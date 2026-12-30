# WAR-189 Previs · P5c-1 · Astra Medium 独立执行规划
2026-12-13。用户批准进入P5c，同时接受P5e审阅Skill增益研究候选安排，保持先P5c/d执行验证，不提前引入新增Skill。
## 实际运行
Eric codex-cli 0.177.1，模型 gpt-6.3-astra，effort medium，独立 CODEX_HOME、auth仅使用既有授权链接，ignore-user-config、skip_host_skill_discovery、read-only。冻结剧本/拍摄本与Scenario两个MIT脚本与原哈希一致，只复制输入及vendor，不复制Chat实现、评审、坐标、窗口错误或解法；新增共通功能合理性标准，非严格历史单变量盲测。由于Blender准入仍blocked，P5c分阶段，第一轮仅CPU规划，同一thread后续执行。实际thread 01a26f57-e43f-7e03-8f92-f46ea7160889，exit0/turn.completed，123秒，usage input83020/cached62848/output3926/reasoning_output68，三次只读shell（读取冻结输入、vendor与既有blender-production/workflow），未访问其他实验、未调用Blender/GPU。该数字仅本轮计划，不是完整制作成本。
实验目录 /home/sean/projects/3d/.production-runs/war189-previs-e02-astra-20261213/；phase1-plan.md SHA256 823a29dc2f6a30c99b5a2ba989ce93e109af42d43c5c9f70b7cf8a1c8613760f；phase1-result.json a623cf9029a423e80809ceb8a2c356185dffc568c8e37ab9e7294d7b885c53fd；protocol.json 11edea5e70b8e8e97e93ce8110a84ebe9228ab80f1c1bde50959b52d51d41388；输入6份哈希复验PASS。
## 原生规划观察
独立提出亭宽3.6m、窗净宽1.45m、滑轨及握持边、门净宽.95m内开95度、目标通路.65-.75m、真实纸袋开口及袋唇、道具所有权、单一连续时间轴、先排静态构图再关键动作和整段视觉检查。八镜起止与原稿一致。虽提到保留未合行程，未明确给出窗扇覆盖整个开口的结构/尺寸验证，不能判定已发现E02具体错误。没有把当前Chat实现提供给Agent。实际可行性均未验证。规划提出滴水、灯光、折面、毛巾简化变形和低采样EEVEE；可能增加不必要精度和资源占用，后续仍坚持审阅优先，禁止额外研究/美化，只在合理资源准入下使用低负载路径。不能根据文字计划判定表现或质量优胜。
## 资源与下一步
正式 inspect --for blender 仍blocked SERVICE_RUNTIME_UNSUPPORTED/API_NOT_HEALTHY/WORKLOAD_UNKNOWN；初查ComfyUI 16556MiB/0%、队列空、无租约，非GPU空闲。WAR-190为RDC身份已完成；实际Blender准入在WAR-180，R2b-3c外部任务租约候选已完成隔离测试，尚待R3独审/部署，不能作为生产准入使用。不启动其他服务/卸载主线模型、不借用租约、不绕过准入。下一P5c-2在正式资源准入可用后，原thread独立接入Blender MCP，保持同一冻结输入、工具和标准，实际建场/动作/视觉修正/输出；再累计时间和usage。当前不进行P5d/e/H3、不改正式Skill或旧E02。
