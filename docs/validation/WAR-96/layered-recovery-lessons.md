# WAR-96｜分层恢复经验与回归记录

每条经验应有来源、误判/成功、原因、修改阶段、回归样本与未解决限制。只追加新版本，不覆盖以前证据。权威流程位于 docs/agent/scene-layout-layered-recovery-playbook.md。

| 编号 | 来源/阶段 | 实际证据 | 经验及应对 | 回归状态 |
| --- | --- | --- | --- | --- |
| L001 | 009 / S3 | experiment-009-meeting-props/blender_run/chair-correction-audit.json | 不允许沿用先验的四方位椅子模板；必须先从原图锁定家具分组/方向，再分配 assumed 坐标。 | 009 修订 PASS；011/012 已回归，继续强制依据原图而非默认模板 |
| L002 | 010 / S1 | experiment-010-office-props/semantic-observations.json | 模型即使生成高质量图片也可能忽略打开门的约束；Prompt 文字不能直接当作图像观察。 | 010 门状态 FAIL，后续样本待回归 |
| L003 | 009/010 / S4–S5 | blender_run/*prop-motion-audit.json | 小物件应有稳定独立 Blender 对象与变换差异证据；DA3 无法可靠恢复这些小件。 | 009–012 四例有限 PASS；共享构建器在 011/012 通过 |
| L004 | 009/010 / S7 | experiment-010-office-props/registry-crosslink-repair.json | 复用脚本若硬编码实验组会串登记；分组需要使用当前 experimentNo，发布后按 ID 前缀复核。 | 009/010 修复后，011/012 独立编号归属及回读 PASS |
| L005 | 009/010 / S6 | blocking-proxy-audit.json | 半径+矩形 proxy 仅是简化静态通道，不证明完整 mesh/人物走位或门可穿越。 | 两例 LIMITED PASS，真实 Blocking UNKNOWN |

## 011/012 跨场景回归新增经验（2026-11-19）

| 编号 | 来源/阶段 | 实际证据 | 经验及应对 | 回归状态 |
| --- | --- | --- | --- | --- |
| L006 | 011 / S1 | experiment-011-living-props/semantic-observations.json | 遥控器可辨，但在杂志上而非 Prompt 规定的部分藏在下方；关系错误不能当作视觉恢复成功。 | IMAGE_PARTIAL_PASS_WITH_CONFLICT；遥控器独立移动有限 PASS |
| L007 | 012 / S1–S3 | experiment-012-dining-props/scene-proposal-v1-support-corrected.json | 只有三把椅子能被图像可靠辨认，第四椅为剧情 C + Agent A 添加，应在 Blender 对象来源中明确标识。 | 012 Blender 四椅构建成功，但图像自动四椅识别未通过 |
| L008 | 011/012 / S3–S5 | 两组 scene-proposal.json / scene-proposal-v1-support-corrected.json、blender_run/prop-motion-audit.json | 根据接触支撑关系调整代理 Z 并保存原/修订两个提案；同一研究级 Blender 引擎对两场景通过，移动目标外矩阵冻结。 | 可编辑功能性有限 PASS，真实尺度 UNKNOWN |
| L009 | 011/012 / S7 | 两组 canvas-*-receipt.json、canvas-index/experiment-number-registry-v2.json | 研究发布器动态按实验号归组、保留历史且回读通过；但本轮模型/Blender 完成后才补发阶段媒体，并非实时发布。 | API 与注册表 PASS；实时性/浏览器像素 UNKNOWN |
| L010 | 011/012 / S6 | 两组 blocking-proxy-audit.json | 2D 人物半径、桌面支撑和 AABB 检查各采样 146 点无冲突；不等于实际 Blender 物理碰撞或导演 Blocking。 | 两组 LIMITED_PASS |

## 下一轮优先关卡

- **013 优先测试“运行过程中实时阶段发布 + 浏览器实际审阅”**，而不是单纯继续增加场景样本。
- S1 尝试单变量修正门开闭、遥控器遮挡和椅子数量，但未获得真实像素证据不得标 PASS。
- S3 将每件道具 O/D/A/C 来源、支撑链、相对坐标/朝向、修订差异保留到可复用 proposal；后续再用不同场景量化 Agent 自动布局，而非程序默认定位。
- S6 的完整 mesh 交互/人物与相机真实路径仍待实测，需用户在 Canvas 审核。

## 013 · 阶段发布与 Blender 跨会话重开回归（2026-11-19）

| 编号 | 来源/阶段 | 实际证据 | 经验及应对 | 回归状态 |
| --- | --- | --- | --- | --- |
| L011 | 013 / S4–S5–S7 | experiment-013-living-props/stage-events.jsonl、canvas-initial/moved-intent/receipt.json | 需要将 Blender 初始与移动操作分开，分别在完成后立刻发布；011/012 的事后补发不算实时。013 发布延迟实测约 13.44s / 10.94s（包括 ChatGPT/DCR 调度）。 | **S4/S5 运行中发布有限 PASS**；S3 仍随 S4 后发布；自动编排未验证 |
| L012 | 013 / S4–S5 | experiment-013-living-props/blender_run/reopen-audit.json、prop-motion-audit.json、两版 .blend | 第一 Blender 会话保存初版并退出，第二独立会话重开 .blend，校验原关键道具矩阵、对象来源/身份，再单独移动目标，证明不是仅进程内暂存。 | **跨会话接续 PASS**；真实人物/摄影机 Blocking UNKNOWN |
| L013 | 013 / S0–S2/S7 | experiment-013-living-props/source-manifest.json、canvas-*-receipt.json、browser-013/ | 单独验证发布与 Blender 时可复用已冻结 Qwen/DA3，但模型原始执行与当前 013 的发布时间要区分。正式 Canvas API 回读不代表浏览器像素通过；原图遮挡冲突不能因为白模成功而消失。 | **复用+API PASS**；浏览器独立像素 UNKNOWN、图像冲突保留 |

### 下一步优先级

补浏览器真正像素审阅、S3 单独实时发布，以及真实人物/摄影机路径验证；以上未完成前不将 v0.2 升格为稳定操作手册。
