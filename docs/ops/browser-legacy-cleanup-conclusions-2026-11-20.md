# Eric · ComfyUI Browser 旧收藏整理结论（2026-11-20）

## 背景与机制

- Browser 插件位置：`/home/sean/projects/ComfyUI/custom_nodes/comfyui-browser`。
- 旧版收藏 API `routes/collections.py::api_add_to_collections` 对文件夹执行 `shutil.copytree`，导致 **完整复制实验目录**，连中央权重文件、虚拟环境、Blender 场景一起复制。不是 ComfyUI 生成的视频输出缓存。
- 现行收藏代码 `api_toggle_favorite` 已改为 `{'kind':'reference'}` 引用，不复制源目录。
- 当前 root 收藏元数据 `collections/.browser-favorites.json` 保留；仅清理被 `__legacy_favorite_copies__` 标记的历史复制目录和旧 CodeGraph 索引目录。

## 研究资料权威位置（必须保留）

1. Hunyuan3D **全部中央权重**：`/home/sean/projects/models/hunyuan3d-2.1` (~25 GiB)。
2. Hunyuan 研究/工具与真实样件：`/home/sean/projects/3d/experiments/hunyuan3d-2.1-test`；其中 `models` 是指向中央库的 symlink，原始 GLB、参考图、Blender 场景、生成 manifest 与脚本留在此目录。
3. 3D 研究正式结论：`/home/sean/projects/3d/docs/`，特别是 `docs/plans/scene-layout-study/results.md`、`docs/plans/scale-space-execution-repair-20261017/`、`docs/research/`。
4. 3D 仍保留的当前原始实验资产：`/home/sean/projects/3d/.production-runs` (~2.6 GiB)。
5. Canvas Lab 的 `docs/validation` 及 WAR 研究资料，ComfyUI 的正常 `input`、`output`、模型与工作流不在本次清理范围。
6. I 盘 `/mnt/i/BlenderAssets` 正式素材库不清理。

## 旧快照盘点证据

- 冻结文件清单：`docs/ops/browser-legacy-inventory-2026-11-20.csv.gz`，包含 **28,474 文件/36.016 GiB** 的旧收藏路径、字节数、修改日期。
- 冻结轻量文字证据：`docs/ops/browser-legacy-text-evidence-2026-11-20.tar.gz`，收集 **4,728 文件、约 32.08 MiB 原始文本（归档 5.8 MiB）**，包含历史研究报告、参数、可复现脚本等；为避免重复，只保存两套完全一致 production-runs 中的一套文本。
- 旧 `experiments_1792230716` 约 27 GiB：全部文件都在 `projects/3d/experiments` 对应路径找到（仅 2 个 README 内容版本不同）；其中 27 个 Hunyuan 模型文件、**24.98 GiB** 与中央权重逐字节相同（`filecmp.cmp(shallow=False)` 验证）。
- `.production-runs_1792235130` 与 `.production-runs_1792235160` 各 **6,545 文件、3.924 GiB**，逐字节完整一致。与目前 `projects/3d/.production-runs` 相比有 3,814 个历史资源文件（约 3.79 GiB）已无对应源文件；按本次授权仅保留文字证据，**部分旧二进制场景无法再次恢复**。
- `Incoming_1792230761` 约 1.3 GiB；其中约 1.2 GiB 的旧导入 Blender/pointcloud 资源已不在现在 `/mnt/i/BlenderAssets/Incoming` 中；只保留文本证据，**这些历史二进制资产被删除后不可恢复**。
- 六个旧 `.codegraph_*` ~100 MiB 属索引衍生文件，保留任务文字结论，不保留旧索引。
- 根目录四张角色/场景参考 PNG、`.browser-favorites.json` 留存（不在删除名单）。

## 核心结论

1. 消除 37 GB 问题需要清理 **Browser 旧收藏复制目录**，而非删除正式 Hunyuan 模型仓库。
2. Hunyuan 在 RTX 4090 的 Shape → 网格 → 可选减面 → 256/512 Paint 流程、性能、风险、实验参数与可复现脚本，均在源项目 README 和 3D 研究文档中；不依赖 Browser 复制品。
3. 旧的 scene-layout 工作验证了关系布局、真正网格支撑/接触校正、资产身份审阅的价值；但部分 Qwen 目标图未达身份门槛，不能当作已完成的高质量 3D 重建；权威正文在 `projects/3d/docs/plans/scene-layout-study/results.md`。
4. 删除旧快照会牺牲少量源目录已不存在的旧 Blender/pointcloud 二进制产物；按用户要求只保留结论、参数和源码文本，以减轻磁盘压力。
