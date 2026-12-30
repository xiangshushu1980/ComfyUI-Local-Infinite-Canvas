# WAR-105｜高质量现成 3DGS 场景素材首轮筛选（2026-11-22）

## 用户决定与执行边界

用户明确决定**暂停当前混元庭院的白斑、毛刺、模糊修复，不安装 Gaussian Splat Patch / SuperSplat 清理插件，不修改庭院原 PLY/.blend**。新优先级：① 查找高质量且免费下载/可预览的 3D Gaussian Splatting **完整场景**；② 获取可下载的实际样本或明确的下载入口；③ 先自由移动相机评价质量，如确有必要以后再研究 Blender 本地编辑。上游 Scene Asset 筛选归 WAR-105，WAR-108 保持已完成的 H3 V0–V5 视频编辑证据，不自动继续推理。

本轮仅在网络上核验场景页面和许可、下载 **7 张官网 OG 预览 WebP**，制作一张六样本联系图；**尚未下载任何完整 3DGS 数据、导入 Blender 或播放在线三维 viewer**，因此“更高质量”目前是候选，并非验收结论。不占 Hive/GPU，无 H3/Qwen 真推理，不覆盖现有素材。

## 免费资源入口

- **主来源 SuperSplat**：https://superspl.at/ 及 https://superspl.at/search?features=downloadable&sort=trending 。创作者可选择允许下载；逐场景页面标示 CC BY 4.0（需保留作者署名、许可链接、如有修改需注明）。页面有 3D Viewer 与 Download 按钮，数据真实格式需下载后核验。**网页预览不能代替三维多角度 QC**。
- **全 CC0 样本替代：steam studio**：https://note.com/steam_studio/n/ne9736d94f162 。作者提供以约 427 张 Nikon Z7II 高分辨率照片生成的 3DGS PLY 和对照 Mesh（Box 下载入口在文章内）；明确 CC0，适合核验 3DGS 与 Mesh 的画质差异。下载包具体场景类型、大小尚未逐文件核实；**与本轮完整可走动场景需求未必匹配**。
- Mip-NeRF 360 场景虽有第三方上传并标 CC BY 4.0，但原始数据集许可证没有明确条款的研究报道，**本轮不作为优先商用资产来源**；若需使用另核验原始数据许可。Polycam 免费计划也不能假定可以导出高斯文件。

## 官网实际筛选结果（来源页信息，不表示已完成人工三维质检）

| 优先级 | 场景 / 官网链接 | 公示大小、数量、许可 | 价值、注意事项 |
| --- | --- | --- | --- |
| P0 | [八大山人纪念馆·池塘](https://superspl.at/scene/2761f458) | 105.18 MB；4.8M；CC BY 4.0；luckysplat | 南昌中式庭院，作者称500张照片训练；对照现庭院屋瓦、植被、池水与移动机位，**最贴合方向** |
| P0 | [Reading Room](https://superspl.at/scene/9d370db9) | 62.65 MB；5.7M；CC BY 4.0；ethan3111 | 真实照片采集（Insta360 Ace Pro 2），作者声称低浮点/棉絮伪影；检验室内真实性与近距离视角；页面评论提示尺度不标准 |
| P0 | [Studio 11](https://superspl.at/scene/c37cb759) | 54.69 MB；5M；CC BY 4.0；milanoski | Unreal Engine 5 → 约3000张数据图 → LichtFeld 生成；预览非常干净；**合成来源，不是实拍扫描；不含 Mesh** |
| P1 | [Capitoline Museum Courtyard](https://superspl.at/scene/5ab604fa) | 68.77 MB；5M；CC BY 4.0；artfletch | 罗马博物馆雕塑/建筑庭院；作者称 987 张 Sony A7R V 照片；验证建筑边缘/雕塑/中近距离相机 |
| P1 | [Botanical Garden America v2](https://superspl.at/scene/e2b36b69) | 242.31 MB；20M；CC BY 4.0；simonbethke | 德国基尔植物温室；作者称 Sony A7R2 实拍、3840px、30k steps，20M splats 且未清理；**细节上限/重负载基准**，不作为首个 Blender 导入 |
| P2 | [Pantheon Interior](https://superspl.at/scene/dac6e508) | 56.16 MB；4M；CC BY 4.0；artfletch | 万神殿建筑，1068照片；作者注明地面重做，非完全实地忠实建模；建筑 QC 候选 |
| P2 | [English Garden](https://superspl.at/scene/99a16e0b) | 117.36 MB；8.8M；CC BY 4.0；nebulousflynn | 360 视频/Splatica，户外园林备选，暂不作为第一下载 |

另见 https://superspl.at/scene/3093484e （Mip-NeRF 360 Garden，86.11 MB/2.6M，来源数据集许可链待查，不优先），以及 https://superspl.at/scene/108dd868 （Small Garden，12.48 MB/约690K，轻量调试备选，可能不满足高细节目标）。

## 本轮下载到 Eric 的内容（仅预览，不是 3D 模型）

- 在本目录下载官方场景页 `og:image` 公共预览图（七个 `*.webp`）以及 `preview_manifest.json`；未打包/修改素材原图。
- `shortlist_contact.jpg` 为六张官方预览图的内部接触表（位置：八大山人 / Reading Room / Studio 11 / Capitoline / Botanical America / Pantheon）。**静态官方封面不能证明多机位无白斑或模糊问题**。
- 所有预览保留页面 URL 与图片真实 URL；尊重作者署名，公开输出需确认封面版权和允许转载的范围。
- 目前**没有实际下载 `.ply`、`.sog`、`.spz` 资产**；无需向用户暗示 Blender 样本已经就绪。

## 推荐下一步（不自动执行清理）

1. **先 Web 3D 观察**：用户/Agent 逐一打开 P0 三个 Viewer，从原始首机位、近物、侧面和背面观察：清晰度、白斑/飞点、前景遮挡、镜头推进和运动可用范围。尤其需要判断八大山人庭院近屋檐/池水是否也有破损。逐样本截 3–5 帧实景对照，避免只凭封面决定。
2. **只有通过观感的样本才下载**：从该场景页显式 `Download`，在 Eric `I:/BlenderAssets/Incoming/WAR105-quality-3dgs-20261122/<sample>/` 单独存原数据、许可截图/URL、作者/归属、文件大小、SHA256，检测格式与 SH 级数。不要误把压缩 SOG/SPZ 当作原生 3DGS PLY。
3. **小样本测试 Blender 5.3**：优先真实拍摄 Reading Room 与中式庭院各一；先原生 3D viewer 质检，再同三视角对比 Blender EEVEE 是否额外产生颜色空间问题。记录 4090 内存、导入、渲染时间；不自动运行 GPU，遵循 Hive lease 与授权。
4. **仅当好素材仍有局部缺陷且影响影片制作**，再恢复曾讨论的 SuperSplat 裁剪或 Blender Gaussian Splat Patch 局部编辑研究。旧庭院保持历史基准，不继续为它耗费 H3 视频修复轮次。

## 对照历史

- 旧混元庭院：`C:/Users/xiang/Pictures/360/scene.ply`，1,801,850 Gaussian，SHA256 `58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58`；原本来自混元官方样本的用户陈述尚未查到确切下载页/授权。所有 WAR-104/105/108 已冻结视频与 .blend 不动。
- 既有研究：`docs/study/gaussian-splat-scene-assets-proposal-20261120.md`；`docs/study/3dgs-native-artifact-repair-courtyard-20261122.md`（保留备选研究但当前暂停）；`docs/validation/WAR-108/README.md` §24–25（V4/V5）。
