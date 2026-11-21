# WAR-108 · V2 | Video Editing — 粉红花丛替换白色绣球花

## 输入、生成事实及冻结

- 日期 2026-11-22；用户本轮明确授权连续 H3 Video Editing 验证。
- Source Video1：用户已认可的 G1 成片，SHA256 `69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`；无额外 Picture；与 V0/V1 使用相同输入拷贝。
- 明确编辑目标：将沿石板路与桥旁醒目的亮粉花丛替换为白色、奶油色绣球花簇，原位置/体积/园林总体布局/两位演员/镜头尽量保留；不改变白天光照。
- [video editing] 六段式源于 `prompt.txt`，SHA256 `edde3fc3f6251c39f706568da558910bc443ec2fefc96effcd037b4a9560f66a`；完整独立图 `workflow_execution.json`；固定 H3 Ref2VA INT8、turbo 8-step、seed34001、1024×576、141帧/24fps。禁止覆盖 G1/G2/G2w 历史。
- 独立 ComfyUI `prompt_id=2e2f83b0-5893-4beb-a6c6-891210ef0024`，History SUCCESS，SaveVideo Node15 路径 `/home/sean/projects/ComfyUI/output/WAR-108/V2-flowering-shrub-edit/V2_white_hydrangea_seed34001_00001_.mp4`，SHA256 `f837491d09bc9202a57e5b4ec48809a7492bc73f0648ca73e08ac734e38e0680`，实际生成约263.4秒；Hive GPU lease 正常释放。其他证据 `request.json`, `before_submit.json`, `history.json`, `outcome.json`, `lease_once/`。
- 检查资料：`source_contact.jpg`, `V2_flower_contact.jpg` 六帧 G1/V2 对照，`G1_vs_V2.mp4` 同步片，`flower_roi_stats.json` HSV 局部颜色比例统计与 `qc_metrics.json`。

## Agent 图片审阅

- **CONTENT_EDIT_PASS：** 用户目标的明显粉红色花簇在六个时间点均变成大块明显的白色花簇；桥旁、前景石板路右侧的白花连续存在。通过视觉可辨；HSV 近似 ROI 高饱和洋红像素比例由源片 0.057–0.110 降至 V2 0.000（阈值测量，不表示所有画面像素绝对无粉色）；偏白像素比例相应提升。
- 场景大结构**基本保留**：石桥、路径、竹篱/树木的位置、两真人背向行走和镜头仍与原源片相近，没有明显新增人物/灰代理。
- **OBJECT_SCOPE_DRIFT 风险：** 新版某些白花簇占据/覆盖了原本深棕红大型灌木区域，花簇边缘和体积也并非完全贴合全部原粉花；**对象身份与替换范围不是严格锁定**。不能把这条记成“精准 replace 指定对象，其他全保留”。
- **判定：H3 文字明确的对象/植被外观变化能力已经实测成立，但场景视觉编辑仍属软约束，背景物体精准锁区、花丛几何不变并未通过。** 与 V1 抽象材质补全无明显变化形成有效对比。
- 进一步验证已准备 V3 同样 G1 Video1 + 一个独立的**CPU 色彩处理源片关键帧**作为 Picture1 的花朵目标外观图，将任务描述成 `[video editing + reference generation]`，测试图像能否改善所选对象范围与形状一致性。V3 的图片不是 Qwen 或其他模型恢复的新真实场景，也不证明具备 GS 瑕疵修复能力。
- Canvas Agent 当前没有用户浏览器画布 SSE 连接，原视频和评估结果先留 Eric；未创建错误画布/覆盖既有节点。
