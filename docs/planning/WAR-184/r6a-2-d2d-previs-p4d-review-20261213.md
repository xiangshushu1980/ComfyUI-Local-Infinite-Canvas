# WAR-189 Previs · P4d · E01 V1/V2 审阅
2026-12-13。用户进入下一轮并询问如何指挥Blender完成脚本。实际执行链为当前Chat编写Python→RDC Eric→确定性stdio MCP Client→现有Blender MCP Pool execute_blender_code→Blender内bpy与Scenario Blockout本地MIT helpers；MCP look真实相机图回传当前Chat，Chat判断并编写局部修订。没有Codex/PI/其他模型推理、独立Blender CLI或Scenario云服务。v1/build.py 79行4695字节，fix.py 48行2649字节，v2/edit.py 30行1118字节；run.py及audit.py为连接、审计、渲染/编码等确定性工程代码，不把代码字节当token。工具分层为K.figure/K.walk_path/K.pose等高级原语与原生bpy摄影机、关键帧、markers、Workbench。尚未形成通用自动拍摄本解释器；本次Chat针对fixture编写代码。
## 实际审阅
复核V1/V2 blend与MP4四份SHA与P4b/c一致。CPU ffmpeg从真实MP4每秒2帧抽取24幅（0.5s采样），4列×6行、每格320x180，保存 /home/sean/projects/3d/.production-runs/war189-previs-e01-20261213/review/{v1,v2}-sequence.png；当前Chat实际看到两张联系表。不是连续视听观察。此前P3文本疑点：SH01入场门/B关系、SH02站坐高度变化、SH03四秒停顿。
- SH01：确认门、走动方向、两人和桌椅关系可读；场景布局不靠观众脑补。中途约2.5秒转向明显，但抽帧不足以判断脚滑/转弯连续性。执行E候选：初始人物已在门阈值而非门外起步，源fixture如此，不擅改。
- SH02：确认站→转向→停→坐均可辨。V1末段脚部被下边缘裁切，V2减少推进后留出更多空间；V1不必全身入画，非自动判失败。新增D候选：B在右边画框只剩局部肢体，在中景可能造成不必要注意力，若导演意图是只关注A，可比较真正单人构图或保留有意义的B局部；不要求修改，本轮只提供审阅发现。E/A：固定机位seed及微调属于执行假设，不能归为导演错误。
- SH03：两人相向、空间对称关系明确；最后4秒抽帧几乎完全静止，证明停顿被实现，不证明节奏过长。U：没有呼吸、眼神、微表情、音响，静止白模可能夸大停顿的空洞感，不能据此否定真实电影的含蓄表演。需用户观看原速MP4并判断是否需要调整时长。
- U/A：工作台强阴影、无天花板的黑色、块状人体、关节接触与精细动作仅是白模表现；不当成美术/真实H3结果。V2脚部可读是摄影差异，未改动作。当前代理足以初步审阅空间/镜头/动作节点，不足以判断演技和所有节奏感受。未发现需要为本fixture引入精细模型、UAL或新工具的硬理由。
## 状态
P4d Agent抽帧审阅完成，等待用户连续视频共同审阅，未冒充用户意见；V1/V2不再修改。用户可打开Eric Windows UNC路径 \\wsl.localhost\udev\home\sean\projects\3d\.production-runs\war189-previs-e01-20261213\ ，分别v1/E01-v1.mp4和v2/E01-v2.mp4，review含联系表。P4e汇总实际成本和可复用原语；Astra M/Qwen4对照尚未启动。仅CPU抽帧/文件检查及文档，不启动Blender/GPU、不申请租约、不改变任何生产设置、不用B00。

