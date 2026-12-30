# WAR-164 · N5c — 身份与上下文量化及N5限定收口

2026-11-28 · scoped PASS / Ready for N6 independent review。按用户要求尽快转人工使用，复用已冻结证据与只读SQL/JSON统计，不新增自动测试矩阵、不重复执行、不改产品源码、生产或旧数据。本阶段自动量化完成；用户最终验收、独立复核及切换尚未完成。

## 量化
原I4c seed真实对应C及6普通N身份字符串136→14 UTF-8字节（-89.71%，不含JSON、不是全图压缩），5图按原SHA配对，新增视频/专业视图不混入同范围比较。原I4c domain.sqlite：objects/versions/processes/tasks/attempts ID均TEXT（6/5/4/4/4行），business_ids 11行。新N5b2冻结domain.sqlite对应五类实际INTEGER（8/8/4/4/4行，28/28实际存储类型integer），无business_ids表。不同故事数据量不直接比较整体DB大小。
同一N4b1样本同范围compact JSON技术版→默认创作版：
- snapshot 12945→5890；Plan V4 9473→8367；Segment V7 34430→9187；CameraPair 1214→114；媒体783→707。
- 合计58845→24265（-58.77%），SHA153→0。不是旧legacy HTTP全量响应对比。
- 实际普通会话prompt383→211（-44.91%），14工具目录25902→19893（-23.20%），受控Compiler prompt18552→16084（-13.30%）、SHA34→0，原冻结request/回执保持精确。
- D0旧HTTP/MCP统计仍为历史观察：旧snapshot16578 bytes UUID93 SHA35；旧MCP canvas state5977 bytes UUID12 SHA15，旧MCP inspect3010 bytes UUID12 SHA7；没有原始响应文件，且新旧查询范围和对象数量有差异，不据此计算全量减幅，不重启旧服务重测。旧正常操作需list/resolve/长身份，新bound MCP提供直接短引用及明确的技术详情；不把接口改造当成实际用户操作效率或模型token测速。
- N4c 105点复核24核心替代、64外围暂缓、16例外、1helper；业务整数化不删除必要SHA、运行关联或外部身份。不宣称全部旧功能迁移、所有默认专业查询均无SHA或全部动态分支覆盖。

## 真实新故事验收
N5a 28/28、N5b1 20/20、N5b2 14/14（合计62/62检查项，非独立62功能）。复用实际源故事和6媒体5288231 bytes；新SC1/V4 S1/V5 S2/V6、CPU A1/A2和BL1、实际离线A3→SEG1/V7、受控本机A4一次回执，模拟候选可读且selected拒绝，重启正常，四成功Attempt。N4b1 25/25、N4b2 29/29、N4c 32/32等前序专项证据继续有效。原I4c 4045源码核对、前序4927稳定证据一致，已知历史空WAL缺失例外不变。N5c未新增真实模型、GPU、H3调用，不以自动化受控结果替代真实创作质量或人工体验；无真实provider执行、正式视觉审批、真实可选Take成功、全部旧外围功能/专业GUI覆盖，均明确保留为后续人工试用和具体问题整改边界。当前测试工作根含测试决策和模拟拒绝，不可作为正式创作选择或真实执行历史。

## 冻结/接续
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N5c/
- comparison.json SHA256 21b289add8fc0538bbb976de42a7a656bd68087d3e7cb1d7d7354f97d4beb178
- evidence-manifest.json（5文件）SHA256 383b303b1de584b08d1672268f0dee84cb2994f8255f3da5f8c44d6d4b47f04d
- quantify.py、verify-predecessors.py、protection-recheck.json/log。
N6新对话独立集中复核：先读D2、N5c及N5b2/N4c限定收口，核验累计4169路径、关键实际证据及正式人工启动/回滚方案，重点评估真实人工使用的必要路径和阻塞，不再展开回归矩阵。明确P1/P2/P3、外部未证/外围暂缓项及用户接受边界；Ready后由用户明确批准切换，生产/旧数据不得提前变更。用户已要求加快自动测试，人工使用中发现问题再定向整改。WAR-164仍In Progress，WAR-159仍暂停至正式交接。
