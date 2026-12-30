# WAR-186 R2a · 离线准备检查点（2026-12-11）
## 已完成
- Eric 项目 /home/sean/projects/canvas-lab；独立证据目录 docs/validation/WAR-186/r2a/。原始餐馆及历史失败补图逐一与WAR-184冻结SHA校验后复制；见 inputs.json。历史请求、工作流及视觉审核保留，失败图不作为新生成输入。
- 本地 ComfyUI v0.48.0 / 96489a738aa2b10cf8505d63348543d5d9e0595a；符合 Panorama Stickers >=0.35.0、Circular VAE >=0.44.0 的版本下限，不等于实际兼容。仅文件级检查，未启动或重启服务。
- Qwen2.1 BF16 14,230,280,616 bytes；Turbo INT8 7,256,787,829 bytes；Qwen3VL8B INT8 9,350,798,360 bytes；Qwen2.1 VAE BF16 675,509,688 bytes；Krea2 FP8 12,900,096,996 bytes，编码器候选 Qwen3VL4B FP8 已在；非Turbo INT8 qwen_image_2.1_int8_convrot.safetensors 不存在。不能把Turbo和普通INT8当同一权重。
- Panorama Stickers 源码已浅克隆到独立 upstream/Panorama-Stickers（未放入 custom_nodes），commit 86d46c8c6debd0ae33aad5cdfe73b35d4c9b34ea，v2.2.4，MIT。未执行或导入上游代码。源码含示例 qwen-image-2.1-360-erp-outpaint.json，已独立复制；上游固定非Turbo INT8、25步、CFG1、Euler/simple、resolution0、LoRA0.8。源码明确Circular RoPE与VAE必须成对，VAE参考编码及解码都用同一补丁，不支持tiled回退；上游2880x1440解码约7.5GB是作者数据，不是本机实测。
- nomadoor HF元数据可获取，公开 ungated，revision e559d4437d9d4a997f21a98713d501c8743cce1d；LoRA 159435984 bytes，LFS SHA256 340453ec90c87d241f73979adc1be149e591867d45d92df250ddeb8446393dd6，文件 qwen_image_2_1_360_panorama_outpaint_lora_v0_1.safetensors；Qwen Research License，不等于MIT或商业授权。元数据、树、许可证说明已留存 upstream/；模型文件未下载，完整基础许可及真实权重下载后校验待做。
- CPU投影 project_erp_cpu.py，PIL+NumPy，2048x1024，75°水平FOV、pitch0假设，yaw0为图中央、正向右，生成绿色补全输入、未知掩码、回投预览；已知区域5.8737%，内部90%区域RGB平均绝对误差2.855/255，仅说明CPU坐标/采样内部一致。原始FOV未知，未做实际视觉验收；接缝未知区域一致并不说明生成接缝通过。
- A0请求及 A0–A3 API图模板、上游原工作流、evaluation-template.json 已保存；A0基于历史真实成功图，A1–A3基于BF16+25步匹配对照。模板引用关系静态检查通过；未上传图片，含 __UPLOAD_RECEIPT_NAME__ 占位，未做服务端schema/队列预检，不得直接提交。BF16替代非Turbo INT8是暂定实验选择，不是上游精确复现。A1–A3用同一绿色投影和提示词，A3同时接两补丁。
## 下一对话的门
1. 先读取README和R2计划、本记录、inputs.json；确认用户是否接受BF16匹配路线或优先获取上游非Turbo INT8，按需核对FOV预览。可先完成CPU/静态预检、核对LoRA许可和SHA，下载所需权重、安装共享ComfyUI节点与服务变更须说明并获适用授权；当前未进行这些操作。
2. 按现有comfyui/comfyui-ops skill及Hive规则核查实时服务/队列、GPU互斥和节点字段。禁止为预检启动服务或GPU任务。源码中已有CPU测试，尚未执行（避免导入共享ComfyUI时CUDA初始化）。
3. 实际模型加载、GPU测试、GPU资源占用前必须取得用户明确批准具体批次，不继承WAR-184等授权。先A0，如用户批准后执行；A1–A3视依赖准备情况再推进。无需先安装完整SplatKit或其他模型。
4. 任何 GPU 实际运行、质量、性能均未验证；本检查点为离线资料准备完成、运行前依赖及授权门未过。未改WAR-184/生产代码/ComfyUI目录、未下载模型权重、未提交或推送Git（工作区已有其他任务改动）。 
