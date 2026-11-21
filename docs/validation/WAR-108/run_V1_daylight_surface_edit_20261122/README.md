# WAR-108 · V1 | G1 视频编辑：保持白天、重建园林材质细节

## 执行证据

- 日期：2026-11-22，执行者 ChatGPT→DCR→Eric，用户已授权连续 H3 GPU 验证。
- 目标：在 Video Editing 语义下显著更新庭院石材、植被、竹篱、草地等表面材料，使原场景显得更真实、连贯；同时保留同样白天光照、人物、运动、相机和庭院空间。
- 源视频：G1 已获用户认可的真实 H3 成片（非灰模）；SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`，与 V0 使用相同输入拷贝。
- 参考图：0 张；Video1：1 条。Prompt 位于 `prompt.txt`，执行图 `workflow_execution.json`，提交请求 `request.json`、冻结信息 `execution_freeze.json`。
- 执行参数保持 1024×576 / 24fps / 141f / H3 Ref2VA INT8 / turbo v1.1 / 8 steps / seed=34001；只修改 Prompt 目标和独立输出前缀，未触碰 G1/G2/G2w 生产/历史 workflow。
- Prompt SHA256：`7b43f4c9221d6041f547cb37afd316d4030adac7be8eefb99d1e21dfb49f22b7`；workflow SHA256：`9af322abe692491966230a5c12b082f870f47f31278d9dd03a2a3a9cf3622050`。
- ComfyUI 提交 `e29649df-93d6-4c3c-a367-66092e3ff3b4`；History SUCCESS；输出 `/home/sean/projects/ComfyUI/output/WAR-108/V1-daylight-surface-edit/V1_daylight_surface_seed34001_00001_.mp4`，SHA256 `fed13dde3474f6d32e1e79fb97a255716ff519f70d838088c279ea42949cea02`；生成耗时约 265.5s；Hive 独立租约释放，队列清空。

## Agent 视觉检查

- 关键对照：`source_contact.jpg`、`V1_surface_contact.jpg`（六帧）、`ROIs_t1_5.jpg`、`ROIs_t4_5.jpg`（桥/石板花丛/右侧竹林/松树与围栏四个 ROI，左右 G1/V1）、`G1_vs_V1.mp4` 同步片，以及 `qc_metrics.json`。
- 肉眼观察：桥边缘、石板路与石粒、鲜粉花朵簇、右侧细竹叶以及围栏、松树与背景图案**整体与 G1 高度接近**，没有确认到明显的细节重绘或特定高斯破碎的减少；部分色彩和亮度略变化。
- HSV V 六采样点均值：G1约115–121，V1约111–116；B/R 比 G1约0.71–0.72，V1约0.70–0.71。与 V0 可辨认的蓝调黄昏改变不同，本轮无明显整体改色（这符合想保持白天的要求），但未得到目标的显著材质改写。
- 两人仍以相近的空间布局、衣服、朝向和连续行走出现；画面大结构没有明显重排。但这只说明定性保留，非逐帧几何/相机数值证明。
- **判定：EXECUTION_SUCCESS / SURFACE_REWRITE_NOT_OBSERVED（编辑目标 FAIL）**。不能把 History 成功当成画面材质改进，也不能声称 H3 本质上无法修复高斯；这只是 V1 的一次同 seed/源片/目标表达实验。
- 归因边界：源片 G1 本身已由 H3 生成且具有照片式整体外观，抽象形容词“更真实/更连贯”可能没有给出足够明确的新视觉目标。后续 V2 通过粉花→白绣球的可见物体替换区分“编辑能力”与“高层美化语义不够明确”。
- 画布：本轮 Canvas Agent 健康检查 `hasCanvas=false`/无连接客户端，按安全规则暂不发布，不启动第二浏览器，不覆盖旧节点。视频、对照仍可在本地路径审阅。
