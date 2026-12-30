# WAR-95｜Blender MCP × Agent 3D Blocking v0 · 第二阶段有限验证

日期：2026-11-17｜设备：Eric (WSL2/Windows Blender)｜Linear：https://linear.app/xiangshushu/issue/WAR-95

## 总结与结论

**本次限定的技术闭环可行：结构化 Blocking → 全新 Blender 场景 → 2 台真实摄影机 → 分时态空间与静帧检查 → 真实 MCP 单相机局部修订 → 独立候选保存 → 两份工程新进程重开 → 全对象逐帧 Diff → Shot03 邻镜像素复核。**

**候选导演效果未通过：**Shot02 左移 0.22m 后，关键钥匙 K 在 960×540 中宽度 **25.67→24.92 px**，无遮挡采样从 **2/9→1/9**，并未更清楚；T2 中 Shot02 仍有 **1/9** 遮挡后可见采样，不能证明蓝夹完全遮住 K。仅保留该失败候选，不再循环调参。Blender 技术闭环成功 **不等于导演选镜、观众识别、接触/表演、生成视频或 DirectorPlan 正式批准通过**。

批准决策：**D1** WAR-72/92 可调代理；**D2** MCP 交互 + bpy 后台 CPU；**D3** 只改 Shot02 + Shot03 邻镜核对。设计正文：`docs/planning/WAR-95/blender-agent-blocking-v0-proposal.md`。

## 1. 冻结输入与旧/新版区分

本轮专用测试基线 **WAR-65《错过的钥匙》D-assisted v1 的旧八镜 Shot02/03 + WAR-72 派生几何假设**，不等于 WAR-90/91/92 的已获用户试点 B 接受的新版四镜。因此结果只归属于本次 WAR-95 v0 技术验证；不能直接判定新版四镜导演方案质量。

脚本 `scripts/build_scene.py` 在构建前逐一校验以下冻结源内容 SHA-256，不打开或回写历史 `.blend`：

| 输入 | SHA-256 |
|---|---|
| `docs/validation/WAR-65/d-assisted-v1-input.md` | `d0d8968488d23e627bf020776786e64e1ac2efef94eadc974ed3704e3e7f6c49` |
| `docs/validation/WAR-65/d-assisted-v1-step3-raw.md` | `eb9cde50bd2f7331c83e1baa67b3c13cd68a5c9de96c302a1df2e99ab9993fd8` |
| `docs/validation/WAR-65/d-assisted-v1-step6-raw.md` | `3e889853b6f3471846f42829ca67518ea374b55dcbc4ca189b0b43507b91785a` |
| `docs/validation/WAR-65/d-assisted-v1-step7-raw.md` | `e6d53368094b9398dc1d47002bfa17f8fe96c6d38dadded228bcc704eb792706` |
| WAR-72 既有参考 B 工程（只读核对） | `23fc26a252390e73ac50efd16001248ceec362bd0d590f16dbbe8a16385a0373` |

新 scene-spec：`run1/scene-spec.json`。其中 K 的坐标、林脚位、周路线终点、桌高、两机位均明确记录为**WAR-72 派生测试假设**，不是冻结输入自动给出的精准位置。

## 2. 实际执行环境与命令链

- **Blender 5.2.3 LTS**，Windows 侧 `blender.exe`；后台 `--threads 2`，渲染 **Cycles CPU**，5 samples，960×540。无 GPU 计算、ComfyUI、H3、付费生成模型。
- 建场：Windows Blender `--background --factory-startup --threads 2 --python scripts/build_scene.py`。实际调用由 WSL `wslpath -w` 转换为 Windows UNC 路径。
- MCP：**独立临时 stdio ClientSession** 调用 Eric 既有 `/home/sean/projects/3d/scripts/blender-mcp/pool_server.py`，先 `get_scene_info`，后 `execute_blender_code` 执行 `scripts/patch_via_mcp.py`；通过私有池端口 9877 启动单独 Windows Blender。**没有修改 Codex/Canvas Agent 的永久 MCP 配置，也未操作正式 Canvas**。真实 MCP 工具返回 `WAR95_MCP_PATCH_SAVED`。
- 每个输出工程分别由**新的独立 Blender 后台进程**加载 `-b <blend> --python scripts/audit_scene.py -- --tag baseline|candidate`，做检查、导出静帧、计算 1–40 帧对象世界变换签名（40 个采样帧，非任意连续时间证明）。候选不是从旧 WAR-72 完工工程“另存为”。
- WSL Python `scripts/compare_results.py` 读取双审计 JSON，做对象、Camera/Shot03、静帧 pixel 复检与对照报告；无模型调用。

## 3. 成功、失败与未证分层

| 验证项 | 观测 / 证据 | 本轮判定 |
|---|---|---|
| Agent 按结构化 Blocking 从空白建场 | `build-result.json`：45 个唯一 `clab_id`，含北墙、东门、桌/腿、林/周、周根路径、双眼、手部、K 三零件、纸、蓝夹、两台相机；源 SHA 入口校验 | **PASS（参数化代理建场）** |
| 两摄影机与正确保存 | Shot02 40mm，Shot03 85mm；相机对象含位置、旋转、36mm sensor；单独 `baseline.blend` 已保存并重开 | **PASS（基础参数与画幅）** |
| 交互式 Agent-MCP 修改 | MCP `get_scene_info` 成功、`execute_blender_code` 实际执行，世界位移约 `(-0.1523571,+0.1587052,0)`m，Shot02 本地左移 0.22m，瞄准点保持、焦段不变；新存 `candidate.blend` | **PASS（单命令实际执行）** |
| 修改作用域与保存恢复 | 两个新 Blender 进程分别打开工程；全 45 个对象第 1–40 帧的世界矩阵及网格、相机参数签名对比，**唯一变化 ID = `camera:shot02`** | **PASS（限定场景与采样时间范围）** |
| 相邻 Shot03 | Shot03 相机数值检查无变化；f40 `baseline-shot03-f40.png` 与 `candidate-shot03-f40.png` RGB 解码后**逐像素相同**（源文件 PNG 哈希可不同） | **PASS（该时态静帧与场景状态）** |
| 钥匙首露 Shot02 | T1 clear 2/9→1/9；投影包围框宽 25.67→24.92px、高 8.96→9.25px | **FAIL（所提机位没有改善）** |
| 钥匙三时态遮挡 | Shot02 T0/T1/T2 = 初始 0/9、露出 2/9、再盖 2/9；候选=0/9、1/9、1/9；Shot03 T2 0/9 | **部分 FAIL（新代理中 Shot02 再盖仍有漏视点）** |
| 周双眼→钥匙 | T0/T1 双眼在当前离散状态被林 torso 网格挡住；T2 双眼被林右上臂挡住 | **仅离散状态观测，不证明全行进路线连续遮挡** |
| 碰撞/接触 | 两前臂与桌面 AABB 在 f20 无交集；未做连续网格精确接触或运动学审计 | **UNKNOWN（不能从 AABB 阴性推断无穿模）** |
| 真实观众理解、表演、成片 | 低模、5 sample CPU 静帧；无人类观看测试、无 H3 | **UNKNOWN，禁止声称通过** |
| MCP 会话退出清理 | tool 执行成功后进程关闭；池管理器提示一次 PowerShell 清理 SIGTERM 警告；随后实测 WSL 端口 9877 关闭、未发现存活的 pool client | **局部告警，清理稳健性尚未全面验证** |

请注意，**8/11** 的程序对照断言为真，包括 8 项技术状态验证；3 项影视/遮挡效果断言失败。详情 `run1/comparison-result.json`，不能将其笼统写成 11/11 全通过。

## 4. 证据入口与恢复

文本与脚本（可 Git）：

- `scripts/build_scene.py`：从空场景按结构化配置建立几何代理。
- `scripts/mcp_client.py`：临时 MCP stdio 调用现有 Blender 池。
- `scripts/patch_via_mcp.py`：只允许修改 camera:shot02 且拒绝覆盖已有候选的硬性校验；**未实际通过 MCP 发起恶意/非法 patch 负例**。
- `scripts/audit_scene.py`：独立重开、相机/双眼几何检查、逐帧状态签名和 CPU 静帧。
- `scripts/compare_results.py`：完整作用域差异及像素复检。
- `run1/scene-spec.json`、`build-result.json`、`mcp-session.json`、`mcp-patch-result.json`、`baseline-audit.json`、`candidate-audit.json`、`comparison-result.json`、`evidence.sha256`。

本地**二进制保留、不推 Git**：

- `run1/baseline.blend`、`candidate.blend`；
- `run1/baseline-shot02-f20.png`、`candidate-shot02-f20.png`；
- `run1/baseline-shot03-f40.png`、`candidate-shot03-f40.png`；
- `run1/comparison.png`（四图并排对照）；
- `run1/build.log`、`mcp-session.log`、`baseline-audit.log`、`candidate-audit.log`。

完整文件 SHA 参见 `run1/evidence.sha256`。素材、截图和日志均留在 Eric 本地，不冒称远端异机备份；本轮不推送 Git。

## 5. 技术下一步 / 收口边界

**建议 WAR-95 本阶段以“技术闭环限定通过、导演效果失败候选被有效拒绝”进行阶段 B 收口**。无需为了制造质量通过继续调镜，也不要把 WAR-72 历史空间研究再跑一遍。若之后进入实际导演使用，下一阶段优先解决：（1）代理构图与钥匙信息目标之间的自动筛选/检查；（2）更准确的纸/蓝夹遮挡代理和连续人体接触；（3）正式 Candidate/Review/Approval 与 Canvas 节点展示。该决定并未授权修改正式 Skill、Schema 或生产代码。

实验脚本仅是 `docs/validation/WAR-95/` 下独立研究程序；不承诺为生产级通用建场系统。D1–D3 的技术选择仍成立，但“导演视觉质量已提升”明确不成立。
