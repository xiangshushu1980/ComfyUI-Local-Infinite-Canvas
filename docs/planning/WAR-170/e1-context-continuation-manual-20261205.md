# WAR-170 E1 · 自动专业会话接续与人工 Process 停靠
2026-12-05。用户要求先修正自动上下文继承，再由用户手动生成；暂不评价屏幕内容或调整专业分析，待 Agent 可互动后再调整。
主线 82e6f41861ecba9e0bbad9479127d24d90938492，工作树干净。现有确定性专业主会话 ID、原生 contextMessages/messages 和完整工具调用对继续自动继承，不增加自定义缓存、历史拼装、压缩或自动重生成。
修正：移除每轮强制重复读取 Script Skill/S@1 的指令；从实际有效上下文扫描完整、同名工具调用及精确工具结果，核对当前 Skill 正文/SHA、原文/SHA 及精确行锚，版本不匹配或工具结果缺失必须重新读取。不把旧助手文本中的引用视为加载证据。宿主按实际调用与 reusedInputs 分开记录，Adapter 接受经宿主核实的继承输入，同时首次会话不能伪造继承，当前版本输入缺失仍拒绝。系统指令去除每轮变化的任务ID文本（任务/尝试绑定仍保留），复用稳定前缀；不再将普通新任务固定描述为修正上一份草稿。模型仍按原生历史接续，实际重复输入/缓存命中和每轮 token 待用户手动真实执行测量，未承诺节省比例。
验证：host 5/5 + domain/adapter 5/5 PASS；真实 T04 的12条有效上下文只读识别两项既有输入，未运行模型；Server tsc 仍仅既有 models.ts:153 HeadersInit 错误，无新增 director-text 类型错误。无活动任务/ComfyUI 队列后仅重启相关 canvas-lab-web.service，健康检查通过，Gateway inactive。原 T01–T04 任务数量/状态不变、N@1 SHA 不变。未修改现有画布节点内容、未评价输出、未运行 GPU、未新建 Agent/NPC。
停靠：用户刷新并打开 http://canvas.localhost/canvas/war170-e1-last-letter ，选原始剧本节点 → Process → 保留 Luna → 开始分析。当前作品已存在 N@1，因此此次是原专业主会话的后续分析，成功会形成 N@2；不删除原结果，不自动点击。若要全新首次分析，需另建空白测试作品并绑定，而非清空当前。NPC/专业对话待后续交互阶段；用户要求其实现前不评价画面成果。 
证据 evidence/e1-context-continuation-20261205/（SHA256SUMS、host-test.log、domain-adapter-test.log、actual-archive-readonly.log、health.json、status-readback.json、knowledge-readback.json、server-typecheck.log）。
