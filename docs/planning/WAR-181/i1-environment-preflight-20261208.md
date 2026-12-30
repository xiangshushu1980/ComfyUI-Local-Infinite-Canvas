# WAR-181 · I1 环境预检与技术基线检查点
日期：2026-12-08；状态：静态预检通过，资源独占窗口与权重安装/实际运行验收待确认。
## 环境证据
Eric WSL2 kernel 6.18.33.2；RTX4090 24564MiB，检查时96MiB、0% GPU utilization，nvidia-smi无进程；WSL 54GiB、available 53GiB；根盘可用697G，模型盘 /mnt/model-store 可用373G。ComfyUI service inactive，Strata服务在运行但GPU未占用；瞬时空闲不等于独占租约。未停服务、未启动推理、未修改生产。ComfyUI v0.47.0 4ff9e8438fef74e5953a852e9ce22b738f0c837a；Python3.13.13、Torch2.13.0、workflow templates0.11.114；无gsplat包（本地RenderSplat原生Torch实现，静态不构成运行兼容证据）。
## 官方基线
Comfy-Org/Idol Apache-2.0，HF页面当前短版本e907d8d；实际下载时锁定完整revision和文件哈希、核对ModelScope镜像一致性。ComfyUI已内置TripoSplat节点及官方模板；保留原始模板副本 evidence/official-workflow.json，SHA256 6906b6e4ce8204458a0c310417e9dbd15dfd95002cbe22b2725fedcceea6704a。20 steps、CFG3、dpmpp_2m/simple、denoise1、262144 Gaussians；官方示例采样seed46与解码seed790219963981395分开记录。官方4090 50步19.1s不是Eric实测。增加点数可能仅过采样，不默认扩大。
## 权重清单（按本地模板，大小近似）
模型中心 /home/sean/projects/ComfyUI/models -> /mnt/model-store/library/comfy。
- diffusion_models/idol_fp16.safetensors 706.8MB 缺
- clip_vision/dino_v3_vit_h_bf16.safetensors 1.57GB 缺
- vae/idol_decoder_fp16.safetensors 549.5MB 缺
- background_removal/birefnet.safetensors 423.9MB 缺；旧RMBG目录下的BiRefNet_toonout不是已验证替代
- vae/flux2-vae.safetensors 已存在336211292 bytes，SHA256 868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3，待与官方权重比对
新增约3.25GB（模板混用单位，最终按文件实际bytes）；ModelScope CLI已安装；优先 https://modelscope.cn/models/Comfy-Org/Idol 与 https://modelscope.cn/models/Comfy-Org/BiRefNet 。先确认资源窗口，再下载/安装/运行，禁止覆盖已有权重。
## 原生渲染核查
comfy_extras/nodes_gaussian_splat.py RenderSplat：color/clay/depth/normal，IMAGE+MASK输出；单张frames=1、支持相机列表及多帧环绕。Depth为当前视图归一化近亮远暗，不是公制深度；RGB与Depth应共享同一固定相机。I2使用同一Splat输出正面/45/侧/背独立1024px图（先校准输入视角和左右）；关闭75帧视频及重型SplatToMesh分支，保留SPZ可选。无需开发自定义节点。I3仅把Depth作为普通参考图实验，未验证H3独立深度控制。
## 素材与实验
WAR-177冻结方案及WAR-178 I2检查点已读。复杂人物候选：/home/sean/projects/comfy-ops/experiments/war178_h3_first_acceptance_20261207/outputs/h3_first_multireference_00001_.png，SHA256 12151be95ae5763fa0b71aceb404221646c7a5d6d084a95c47d63b2881be19af；历史报告指出武士刀位置偏斜，不能直接当已通过基准。另有 qwen_image_2_1_staged_character_reference_20261002/outputs/character_candidate_0{1,2,3}.png 候选。普通人物、复杂持长武器各一例，待目视选定并锁定hash、基准锚、姿态、已知/未知背面。H3既有INT8 DiT+FP16 VAE已在模型盘；历史H3三参考85.07s冷启动，非稳态。A原图直接生成目标角度，B原图+Idol RGB；仅失败时补Depth或RGB+Depth。固定尺寸/模型/seed策略；先验收几何再验收重绘；关键已知锚错误判失败。不得将未知背面推断当作保真。
## 后续执行门槛
确认Hive/GPU独占窗口，确保Strata/Tela/Comfy作业互斥；核对权重完整revision/hash，下载缺失文件，确认当前节点加载及API。首先单例20步，记录冷/热、采样/解码/渲染分项耗时和峰值VRAM/RAM，必要时50步；之后第二例。仅在Splat几何通过后切换H3做I3对照。未做GPU、未下载、未运行、未提交Git（主仓已有并行修改）。不涉及其他3D模型、Blender、生产接入、部署。
## 来源
https://huggingface.co/Comfy-Org/Idol
https://comfy.org/hub/workflows/idol-image-to-gaussian-splat/
https://speridlabs.com/research/idol
https://modelscope.cn/models/Comfy-Org/Idol
