# Eric 磁盘清理记录 · 2026-11-20

## 清理前后

- 文件系统：`/dev/sdd`，根分区约 1007 GiB（df -h 显示 G）。
- 开始：已用约 932 G、剩余 25 G、使用率 98%。
- 结束：已用约 913 G、剩余 44 G、使用率 96%。
- 以文件系统读数为准，释放约 19 G；缓存工具报告的数字可能包含重叠及四舍五入。
- ComfyUI、Gateway、Canvas Agent、Vite 进程在清理后仍存活（PID 11897、24280、8533、11479）。

## 本次实际清理

1. `npm cache verify` 自动回收旧 NPM 缓存垃圾约 3.7 GB；随后 `npm cache clean --force` 清空剩余下载缓存约 8.2 G。
2. `uv cache clean` 清除 UV 下载/构建缓存，工具报告 3.1 GiB、33645 文件；不删除已安装虚拟环境。
3. 仅删除 `/home/sean/.comfyui-mcp/cache/` 内 2026-07-31 遗留的 5 个 `*.partial` 下载碎片及相应 5 个 `*.partial.etag`，共 4.04 GiB，保留其中其余文件。
4. 删除 `/home/sean/.cache/pip` 的下载缓存并重建空目录，约 699 MiB。

## 未动的资料与服务

- Canvas Lab 的项目代码及 git 未提交修改；`docs/validation`、WAR-96、WAR-101 研究证据、`docs/study`。
- ComfyUI `output`、`input`、工作流及模型权重；Blender `.blend`、场景资产。
- `~/.npm/_npx`，约 5.9 G；当前 DCR 远程服务从此处运行，绝不可直接清空。
- `~/.codex/sessions`（约 4.3 G）保留。
- Docker 镜像/容器/卷及回收站未清理；不调用 `docker system prune`。

## 后续候选（未经确认不得删除）

| 位置 | 盘点时占用 | 判断与要求 |
| --- | ---: | --- |
| `projects/ComfyUI/custom_nodes/comfyui-browser/collections` | ~37 G | 多个历史集合副本；其中 `experiments_1792230716` ~27 G，存在与 `projects/models/hunyuan3d-2.1` 同名称、同字节数的大型模型权重；二者硬链接数均为 1，**尚未做完整 SHA/实际用途验证**，不得直接删除 |
| `~/.local/share/Trash/files/mem0` | ~1.7 G | 回收站中旧 mem0，待确认是否彻底丢弃 |
| Docker | 镜像总大小 ~32.63 GB；报告可回收 ~25.28 GB | 9 个已创建但当前停止的容器；需先审查容器与镜像依赖关系 |
| `projects/models` | ~659 G | 正式模型仓库，包含 `comfy` ~374 G、`llm` ~242 G、`hunyuan3d-2.1` ~25 G；只可按模型使用情况单独审查 |
| `projects/ComfyUI/custom_nodes/ComfyUI-PoseAtlas` | ~5.4 G | 插件资源，不能当作缓存直接删 |
| `~/.cache/torch` | ~4.8 G | 可能含编译加速缓存；未清理 |
| `~/.codex/sessions` | ~4.3 G | 会话与任务历史，保留 |

## 注意

- 清缓存后首次调用 NPM/UV/pip 可能重新联网下载，首次启动时间增加。
- 后续重点是辨别重复模型副本和旧任务资产，而不是删除 WAR 的证据目录。
- 本记录仅记录 Eric 端清理，不代表已核验所有模型是否仍被引用。

## 第二轮 · Docker 镜像及 Browser 历史核验

- 删除前 Docker 有 12 镜像、9 个均已停止的容器、19 个卷；未停止任何服务。
- 先用 `docker ps --filter ancestor` 预检查时发现共享层导致误报；首次删除未执行。改为读取容器 `.Image` 的精确 SHA256 ID 后安全删除。
- **已删除 3 个确认为无容器直接引用的镜像**：`ghcr.io/vectorize-io/hindsight:1.1.0`、`pgvector/pgvector:pg17`、`ghcr.io/anbeeld/beellama.cpp:server-cuda13-v0.4.7`。
- Docker 保留 9 镜像及全部 9 个停止容器、全部 19 个卷。镜像占用减小约 6 GB；根分区剩余约 50 G、使用率 95%。`docker system df` 将所有已停止容器使用的镜像也标记可回收，**不等于安全直接删除**。
- Browser 源码 `routes/collections.py` 的旧 API `api_add_to_collections` 用 `shutil.copytree` 复制文件夹；目前 toggle favorite 已改为引用方式。旧 `.browser-favorites.json` 将大目录列为 `__legacy_favorite_copies__`。
- 旧 `experiments_1792230716` 约 27G，逐路径核对 15086 文件有源文件、仅 2 个 README 大小变更，无源文件缺失。
- 其中 `hunyuan3d-2.1-test/models` 下 27 个模型文件、合计 24.98 GiB，通过 `filecmp.cmp(shallow=False)` 与 `projects/models/hunyuan3d-2.1` **逐字节完全相同**；目前未删除。
- `.production-runs_1792235130` 与 `.production-runs_1792235160` 各 6545 文件、3.924 GiB，逐字节对比 **所有文件一致，无独有文件**；任意保留一套可避免重复。与现存 `projects/3d/.production-runs` 相比，每份都有 3814 文件约 3.79 GiB 在原始目录中已不存在，**两份不可全部删除**。
- `Incoming_1792230761` 的约 1.2GiB 资料在当前 `/mnt/i/BlenderAssets/Incoming` 下找不到，**不要清空整个 Browser**。
- 旧 mem0 原始路径 `/home/sean/.local/share/mem0`，于 2026-10-11 02:06 移入回收站；约 1.7GB，其中约 1.6GB 是 Git 对象和历史、Qdrant 数据约 86MB，当前无 mem0/qdrant 进程。未删除。
- **后续建议**：用户确认后优先（1）将 Browser 中的重复模型目录替换为指向正式权重仓库的 symlink，预计释放近 25GiB，但会改变旧快照可独立恢复特性；（2）删除两份完全一致的 `.production-runs` 中一份，预计释放约 3.9GiB；（3）回收站 mem0 由用户确认是否永久删除。

## 第三轮 · 用户决定及实际结果（2026-11-20）

- 用户明确要求 BeelLama 删除、两版 Hindsight 打包至 I 盘、正式 Hunyuan 权重保留，Browser 旧历史仅保留结论并删除资源。
- BeelLama CUDA 镜像在第二轮已经删除；未重复操作。
- Kestra 查明是 `comfy-ops` T32 实验的流程编排候选，见 `/home/sean/projects/comfy-ops/docs/archive/research/32_orchestrator_framework_evaluation.md`，目前停止；本轮暂未删除 Kestra 及其他可能关联数据库的数据卷。
- I 盘现有 Strata 模型：`/mnt/i/Models/_temporary-central-models/llm/strata`，约 73 GB，未做更改。
- **Hindsight 两版同包备份**：`/mnt/i/Models/DockerImages/Hindsight/hindsight-1.1.0-cuda-and-official-20261120.tar.gz`，4,551,714,593 bytes，镜像标签 `hindsight:1.1.0-cuda-cu126` + `ghcr.io/vectorize-io/hindsight:1.1.0`；官方版先重新拉取到 Eric 才一起打包。`docker save | pigz -1` 成功，`pigz -t` 成功，SHA256 = `f668ed5bb90b8f5ad80b10fbc8bb8a1a2000407fd39c789134af75f532d70c01`，校验文件 `SHA256SUMS.txt` 保存在同目录。**未执行恢复加载测试**。额外一次解压提取 manifest 的检查因 NTFS I/O 很慢而停止，停止时未触发删除步骤，随后用已经成功的压缩/校验与保存时镜像元数据完成处理。
- 同一目录备份 `hindsight-image-inspect-20261120.json`、`hindsight-original-containers-20261120.json`、`hindsight-container-diff-20261120.txt`、`compose.yaml.backup`、`RESTORE.txt`。备份**不包含数据库卷**。
- Hindsight 旧应用容器 `hindsight-local-hindsight-1` 在确认 stopped 后删除；两版镜像已 `docker image rm`。保留停止的数据库容器 `hindsight-local-db-1` 及其数据卷 `hindsight-local_pg_data_vchord`，保留本地 Compose 配置。
- Browser 历史 11 个旧复制收藏及索引目录经源目录、模型逐字节比对和文字报告提取后删除。正式 Hunyuan 权重 `projects/models/hunyuan3d-2.1`、3D 原始项目、Canvas Lab 资料、当前 ComfyUI 输入输出及模型均保留。清理后 `collections` 只有约 6.2MB（原始四张参考图、收藏 JSON）。
- Browser 结论：`docs/ops/browser-legacy-cleanup-conclusions-2026-11-20.md`；文件清单 `browser-legacy-inventory-2026-11-20.csv.gz`（28,474 文件，36.016GiB）；轻量证据 `browser-legacy-text-evidence-2026-11-20.tar.gz`（4728 文件）。
- 已从回收站永久删除 2026-10-11 弃用的 mem0 数据约 1.7GB，仅保留清理结论 `docs/ops/retired-mem0-cleanup-2026-11-20.md`，无法从文档恢复旧记忆数据库。
- 本轮最终 `df -h /`：1007G 总容量、856G 已用、100G 可用、使用率 90%；初始 25G 可用、98% 使用率。I 盘约 268GB 可用。
- 清理剩余 Docker 8 镜像及 8 个停止容器/数据库卷不在本轮删除范围；没有调用 `docker system prune`。

## 用户澄清 Hunyuan 保留边界与纠正（2026-11-20）

- 用户所指“保留 Hunyuan”是**保留 3D 生成能力，主要是正式模型权重与对应 ComfyUI 节点/必要工作流**，不是保留 ComfyUI Browser 旧历史收藏副本。
- 在此前误删旧 Browser 收藏后，曾从 `projects/3d/experiments/hunyuan3d-2.1-test` 恢复一份约 1.1GB 的 Browser 收藏副本；用户澄清后**仅重新删除该恢复副本**。原始 `projects/3d/experiments/hunyuan3d-2.1-test` 不动。
- 已确认真正的生成组件：`ComfyUI/comfy_extras/nodes_hunyuan3d.py` 原生节点、`ComfyUI/custom_nodes/ComfyUI-Hunyuan3DWrapper`、`projects/models/comfy/checkpoints/hunyuan_3d_v2.1_modelscope.safetensors` 指向正式权重的 symlink、`projects/models/hunyuan3d-2.1` 约25GB 模型、`projects/3d/.agents/skills/hunyuan3d-local-generation/SKILL.md` 与实验脚本，均留存。
- 最终 Browser 旧收藏约 6.2MB；Eric `df -h /` 可用空间约100GB。没有删除 ComfyUI 插件或生成代码，也未重新下载模型。
