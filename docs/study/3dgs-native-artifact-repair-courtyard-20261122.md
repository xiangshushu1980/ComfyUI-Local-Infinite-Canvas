# 3DGS 庭院原生修复可行性研究｜白色光斑与模糊区域（2026-11-22）

## 范围与证据边界

- 用户当前问题：能否在 3D Gaussian Splatting 数据层修复庭院的屋檐白色光斑及局部模糊，而不是仅在 H3 输出视频中重新演绎。
- 本轮只读核查 Eric 现有素材与外部方法；**不修改 PLY/.blend、不装插件、不调用 Blender/GPU/H3**。
- 当前源 PLY：`/mnt/c/Users/xiang/Pictures/360/scene.ply`（Windows `C:\\Users\\xiang\\Pictures\\360\\scene.ply`），1801850 splats、约 97 MB；2026-11-20 WAR-105/S0 冻结 SHA256 `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`。格式 binary little endian，含 x/y/z、f_dc_0..2、opacity、scale_0..2、rot_0..3；**没有 f_rest 高阶球谐，也没有源相机/训练图像包含在这个 PLY 中**。不能据此断定外部训练数据不存在。
- 原生 Blender 5.3 EEVEE 141帧、26mm 的独立近物机位 `WAR108-r0-close-20261122/roof_approach`：参考 `docs/validation/WAR-108/run_V4_close_splat_20261122/R0_defect_ROI_annotated.jpg`、`R0_GSonly_6frame_contact.jpg`；肉眼可见左前屋檐下方大片半透明白色覆盖，随机位变化移出画面，竹林等区域细节松散。
- WAR-108 V4：H3 仅文字指向屋檐改好部分瓦片但白斑未消；V5 Qwen clean Picture1 + Video1 使大白斑在抽查帧消失，但屋顶/地面几何与时序有漂移；**非 GS 原生修复**。详情 `docs/validation/WAR-108/README.md` §24–25。

## 可行性与诊断优先级

### A. 白色覆盖：高优先级，可能可在原生 GS 上修复

候选机理（未定位，不可仅凭二维图断定）：(1) 近景大尺度或错误颜色/透明度 splat 漂浮覆盖（floater / ghost splat）；(2) 局部高斯稀疏/洞，露出白色世界背景；(3) Blender 5.3 渲染色彩空间、alpha 混合、近裁面及显示误差。Blender 5.3 官方特别提示 GS 工具多用 sRGB，Blender 线性空间可能使低透明度、高辐射颜色渲染产生差异。

**最先做渲染器排错**：同一相机姿态，在 Blender 与另一独立 GS viewer 比较；把世界背景从白调成品红/黑，只作为诊断输出。如果缺陷颜色跟随背景改变，倾向空洞；若始终在屋檐前方覆盖且移动时有独立视差，优先挑异常 splats；若只在 Blender 出现，优先处理渲染而非破坏数据。以上均待实测。

**修补操作**：选中可疑空间区域、异常尺寸/高亮/低透明度点，先减 opacity 或在工作副本删除局部 splats；查看是否露出真实屋檐；若删除后留洞，使用邻近同材质表面 splat clone/heal/bridge 重建局部薄层，再从 3–5 个机位评估。不能在全局直接阈值删除低 opacity：真实树叶、细枝、半透明边缘可能同遭损坏。

### B. 模糊：可改善上限依赖数据，不能保证恢复原始不存在的细节

先区分输出分辨率/抗锯齿或颜色空间造成的软化，和 PLY 本身的低密度、大尺度 splat、错误形状/深度及输入观测不足。前一种可先调整渲染设置；后一种局部可调尺寸、透明度、采样密度，或复制邻近可见纹理，但**分裂原有 splat 不会凭空恢复高频信息**。若缺少多视角高质量来源，只能人工/生成式填补，需多视图几何一致性约束与局部重新优化，不可把简单 2D 锐化当真实修复。

## 与当前环境匹配的候选工具（2026-11-22 在线核查，未安装）

1. **Gaussian Splat Patch · Blender 5.3+**，开源 GPL-3.0，支持 Erase/Select/Clone/Heal/Spot Heal/Bridge/Restore、低透明与 floaters 筛选、只渲染工作区域的局部编辑、PLY 导出；GitHub README 声称针对 2M-splat 做过性能测试（本机 1.80185M 接近）；然而该工具非常新，文档称基于 Blender 5.3 alpha 构建，实际 5.3.0 稳定版与本 PLY 仍待兼容性验证。项目：https://github.com/timfennell/blender-splat-patch
2. **Splat Prep · Blender 5.3**，商业 $19，含大尺寸/颜色/稀薄/漂浮点筛选、变换、导出；非首选采购。https://nico-hartl.itch.io/splat-prep-import-fix-clean-up-and-export-gaussian-splats
3. **EVOVA Editor / SuperSplat 类 GS 专用编辑器**，可依颜色/alpha/形状圈选 floaters 并编辑导出；需要注意原资产业务许可、数据出站及软件对 1.8M 大文件的适配。https://www.evova.ai/en/guides/remove-floaters-gaussian-splatting
4. **GSFixer (ICML 2026)**，用视频扩散 + 2D/3D 多视图参考修复劣质 3DGS，再进行 3D 重建优化；官方公开代码/权重，但 README 测试为 H20/H100、CogVideoX-5B + VGGT + DINOv2 等，4090 24GB 未经可行性验证，且当前只有 PLY，缺可直接对齐的原始输入视图/相机；此轮仅当研究路线。https://github.com/GVCLab/GSFixer
5. **SplatFill (2025)**，深度约束、多视图一致性引导 3DGS 补洞，适用于复杂局部重建，不是直接在 Blender 擦一下。https://arxiv.org/abs/2509.07809

## 推荐最小验证（提案，**未执行**）

1. **D0 不改原件**：备份原 PLY、V4 R0 26mm 摄影机工程，检查独立 viewer 与 Blender 对同一机位的表现、背景色对照和仅渲染边界。区分白色来自 splat / 真实缺失 / 渲染路径。
2. **D1 白斑优先**：若确认是异常 splat，在独立副本中只选屋檐白斑的局部 3D 区域，保留编辑前后 PLY 和编辑点数；先做隐藏/擦除，再根据空洞结果决定是否 Clone/Heal/Bridge。用 0.2s/2.1s/5.4s 镜头与额外侧机位验证时间与空间一致性，避免只修一个屏幕截图。
3. **D2 模糊单独评估**：选择一块竹叶/石瓦纹理做 100% 放大原图、高分辨率 Blender 渲染、修补后 GS 输出三联对照。如果原 GS 丢失细节且无真实多视图参考，标注为合成补全而非恢复。
4. **D3 进入影片管线**：只有 D1/D2 的 GS 输出被多视图验收，才在同样 camera path 上重渲 H3 Video1，与 WAR-108 V5 的视频端修复比较结构漂移、白斑与全片一致性。H3/GPU 另需当轮明确授权。

## 判定与归属

**结论**：从原生 GS 消除疑似近景漂浮覆盖是更直接且值得优先尝试的路径；模糊修复难度高一档，能否恢复真实细节取决于来源重建是否保存了信息/是否有可用多视图参考。当前没有执行编辑、性能测试或证明白斑根因。上游 3DGS 资产清理归 WAR-105 候选后续；WAR-108 保持 H3 视频级修复的验收和对比，不自动创建新 Issue。
