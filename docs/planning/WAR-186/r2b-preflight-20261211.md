# WAR-186 R2b · 运行前预检与授权申请（2026-12-11）
## 已核查
- Linear 最新正文与近期评论、项目 AGENTS、R2/R2a、project-docs/linear-task-collab/comfyui/hive-resource/comfyui-ops 规范。冻结清单在项目根执行 SHA256：25/25 OK；两张素材源文件 SHA 与冻结副本相符。
- CPU 投影 2048x1024，75°水平 FOV、pitch0 假设，已知 5.8737%，内部回投 MAE 2.855/255。读取缩略对照图，厨房柜台、绿门、右窗桌椅回投未见明显布局改变；仅接受为首轮假设，非标定。投影绿色未知区域约94%，不视作已知几何。
- 19:25 CST Hive inspect：RTX4090 24564 MiB，使用0、利用率0%，租约空；WSL 可用约52 GiB，模型盘365 GiB可用；comfyui.service inactive，API/queue unknown，execution blocked（SERVICE_NOT_RUNNING/API_NOT_HEALTHY/WORKLOAD_UNKNOWN）。仅快照，不作为授权。
- ComfyUI v0.48.0 / 96489a738aa2b10cf8505d63348543d5d9e0595a；实际现存 Turbo INT8 7256787829、BF16 14230280616、8B INT8 encoder 9350798360、VAE 675509688 bytes；普通非Turbo INT8缺失。BF16拟复用，非精确复现。
- Panorama Stickers v2.2.4 / 86d46c8c6debd0ae33aad5cdfe73b35d4c9b34ea，MIT；静态检查核心 QwenImage21Transformer2DModel、WanVAE、VAE clone 存在，节点名与连线符合源；A3 reference encode/decode 均 Circular VAE，RoPE/VAE成对；tiled不支持。源码 import 静态依赖 torch/numpy/Pillow/av/aiohttp 在现有 venv 的包元数据中存在，无须预先升级依赖；实际 import/online schema 未验证，节点尚未安装。
- LoRA 尚未下载，固定 e559d4437d9d4a997f21a98713d501c8743cce1d，159435984 bytes，SHA256 340453ec90c87d241f73979adc1be149e591867d45d92df250ddeb8446393dd6。基础 Qwen 官方 LICENSE（2026-09-20）已通过只读 HTTP 核对，非商业研究/评估用途，商业须另授权；LoRA metadata 继承基础许可。正式下载再核验文件完整性。不能拿现有普通 outpaint v2 LoRA 替代。
## 待用户批准的具体批次
建议一次明确授权：下载并 SHA 核验上述小 LoRA；从冻结源码安装 Panorama Stickers 到共享 custom_nodes（不升级核心、不安装无关依赖），走 Hive0 启动既有单实例，查节点 schema/模型列表/queue；实际执行 A0、A1、A2、A3 各一次，固定 2048x1024/seed421121；A0 Turbo 8步，A1–A3 BF16 25步 CFG1 Euler/simple，A2 LoRA0.8，A3 加两循环补丁。A0 路线对照非单变量消融。按顺序串行、每次先重查空队列与真实 lease，遇资源冲突、加载/节点失败、内存压力或不可确认的提交状态暂停，不替换模型、盲目重试或影响其他任务。暂不追加多种子、4K/8K或其他模型。若共享安装/启动不获批准，暂不执行。保存原始图、固定光心多角度视图、接缝/极点/锚点评分、时间与采样峰值、prompt/history/output SHA、失败证据，终态核验后释放本任务租约。用户尚未批准任何 GPU 操作。
## 范围与限制
本轮仅只读预检及临时 CPU 缩略图，不启动服务、下载模型、安装节点、加载模型、取得 GPU lease 或提交生成；不修改生产代码、WAR-184 或其他任务。实际服务端 schema 和 GPU 兼容仍是授权后执行前置门。本记录独立于 R2a SHA 冻结清单，不覆盖旧记录。未提交/推送 Git。

## 魔搭下载检查点
用户指定魔搭下载。ModelScope API 核对仓库 nomadoor/qwen-image-2.1-360-panorama-outpaint-lora、revision 5cad7ad8acf76bcc638c65cf2eca948458e6096a、文件大小和 SHA256 均与 HF 冻结证据一致。HTTP 200，159435984 bytes，7.460748s，约21.37 MB/s，下载后临时文件及正式文件 SHA256 均通过。正式路径 /home/sean/projects/models/comfy/loras/qwen_image_2_1_360_panorama_outpaint_lora_v0_1.safetensors。未安装节点、启动服务、加载模型或占用GPU；下载授权不视为GPU授权。下一步待明确批准安装冻结节点、启动既有服务、A0–A3各一次。
