# WAR-108 · V0 | G1 成片作为待编辑源：白天 → 蓝调黄昏

- 日期：2026-11-22（Eric 本地）；执行方式 ChatGPT → DCR → Eric → ComfyUI 原生 API
- 本轮用户授权：允许连续生成 H3 验证视频，由 Agent 检查图片/成片并按结果迭代，无需逐次再确认
- 目标：**验证 Video Editing 是否可以改变源视频的整体视觉外观，并尽量保留人物运动、庭院拓扑与相机；不是直接证明 GS 修复。**
- 唯一源视频：先前用户视觉认可 G1 真人成片，`/home/sean/projects/ComfyUI/output/WAR-108/gaussian-official-six-part/G1_gaussian_official_seed34001_00001_.mp4`
- 源 SHA256：`69a9f9505a6b6e4c37ed4950b2a915b914f1a1cf6b87a69ea19cdaec2de3a189`
- 输入备份：ComfyUI/input/WAR108_V0_source_G1_20261122.mp4（hash 相同）；不覆盖原 G1。
- 参考图：0 张；参考视频：1 条（上面 G1）；原灰模 Video1 和 Picture3 均不接入。
- 任务类型：`[video editing]`；正文见本目录 `prompt.txt`；输入完整执行图见 `workflow_execution.json`；冻结主参数 `execution_freeze.json`。
- 模型：H3 Ref2VA INT8 + turbo 8step v1.1；1024×576、24fps、141f、seed=34001、8steps、单连续镜头。未修改现有生产 workflow。
- 授权之后 GPU 预检：Hive eligible / queue idle；真实 gpu:0 lease，one POST intent 记录于 `before_submit.json`；首次实际 ComfyUI prompt ID：`54f4e2ba-cc5c-49fc-9ef6-8abd9232069c`。
- 原始证据：`request.json` / `submit_receipt.json` / `history.json`（终态后）/`outcome.json`（终态后）/`lease_once/`。原生成与旧 G1/G2/G2w 不覆盖。
- **状态：V0 History SUCCESS；Agent 视觉审阅为 EDIT_PASS_AND_LAYOUT_PASS（定性，非逐帧精确轨迹证明）**。GPU lease 已正常释放。

## V0 Agent 视觉审阅（2026-11-22）

- 证据：`V0_dusk_contact.jpg`（6帧）、`V0_dusk_12frames.jpg`（12帧）、`source_contact.jpg`（6帧）、`G1_vs_V0.mp4`（同步并排）、`qc_metrics.json`；原片可复核。
- 任务事实：ComfyUI `54f4e2ba-cc5c-49fc-9ef6-8abd9232069c` History Success；输出 `/home/sean/projects/ComfyUI/output/WAR-108/V0-video-edit-dusk/V0_G1_to_dusk_seed34001_00001_.mp4`，SHA256 `a6ff2a2fc6d99f25961649061b055a130ee634412f91b8d7444d9d7b549aeb42`；推理轮询约 287.9 秒，结束后租约已释放。
- **编辑目标 PASS**：由亮白日光转为可辨认的冷蓝色黄昏，石灯出现暖光，色彩/照明全程连贯。六个 0.5–5.5s 采样点 HSV V 均值由 G1 的约115–121降为 V0 的约59–64；平均 B/R 比由约0.71–0.72提高到约1.17–1.20。统计仅用于佐证色彩变化，不能代表几何/质量提升。
- **结构近似保持 PASS（人工）**：桥仍在画面左下、石板路从前景通向远处、竹篱在远处、松树/大丛花木/右侧竹叶仍在原有区域；未观察到大规模布局重排。注意细小对象材质/轮廓可能重绘，禁止写成完全逐像素相同。
- **演员与镜头大体保持 PASS（人工）**：仍为两名背向镜头行走的真人，衣服绿色/深蓝，屏幕尺寸和移动方向与 G1 接近，12 帧跨时观看未见代理重现或新增人物；不声称脚点、相机位姿和时序已量化一致。
- **局部变化/风险**：原石灯在黄昏版出现新增暖光，说明 H3 重诠释物体外观。尚未对连续视频做高精度几何、光流或全帧瑕疵评分。V0 证明 **明确光照风格编辑可执行**，尚不能证明 GS 材质真实修复。
- Canvas 发布状态：API 尝试时 `canvas_get_state` 返回 500，原因是目标 Canvas Agent `hasCanvas=false; clients=0`，即浏览器已断开（非视频/ComfyUI失败）。**未发布 V0 新节点、未改变原画布**；本地所有视频和对比文件已保存，浏览器重连后可按 `publish_V0_canvas.py` 幂等补发。
- **阶段判断**：可以进入 V1（同一个 G1 真人源视频、同样 Video Editing 任务/参数，目标改为白天庭院材料细节重绘）检验「改变材质是否比改色困难」；V1 另存独立实验。
