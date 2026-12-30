# WAR-178 · I2 检查点与后续计划
日期：2026-12-07
状态：I2 首次本地 H3-Image 技术与单样本多参考验收完成；暂停，等待后续继续。

## 1. 已完成选型与模型部署
唯一选定 ComfyUI 原生 H3-Image：
- DiT：`minimax_h3_image_pruned_int8_convrot.safetensors`，模型中心 `/home/sean/projects/models/comfy/diffusion_models/`
- VAE：`minimax_h3_image_vae_fp16.safetensors`，模型中心 `/home/sean/projects/models/comfy/vae/`
- 复用既有 H3 Qwen3-VL 32B INT8 encoder，未重复下载。
- 两个新增权重从 ModelScope 下载，SHA256 校验通过。
- 不下载 BF16/W4A8/GGUF/NVFP4、替代VAE或额外PE；不改变 WAR-177 冻结方案。

## 2. I2 首次验收结果
Eric RTX 4090 24GB + ComfyUI 0.47.0 原生 MiniMaxH3ImageConditioning 节点，三参考图端到端成功：
- 参考：制服、人物脸部/发型、武士刀。
- 输出：`/home/sean/projects/comfy-ops/experiments/war178_h3_first_acceptance_20261207/outputs/h3_first_multireference_00001_.png`
- 尺寸 1792×2304（4.13MP），seed 6200211，6 steps，CFG1，Euler/simple，PE关闭。
- 执行时间 85.07秒，包含冷启动模型加载；不是稳态纯采样时延。
- 视觉结果：人物身份/发型较好保留；制服主要颜色和结构细节较好保留；武士刀主要设计特征成功组合，无明显重复武器。
- 主要不足：武器位置偏斜跨躯干，没有严格放在提示要求的腰侧；空间位置控制仍有偏差。
- 单种子单样本，不能据此证明跨seed一致性、精确物件尺寸或对Qwen的全面优势。

## 3. 资源与环境状态
- 运行中观察到VRAM最高采样值约23,094MiB（非精确峰值）；生成完成后Comfy模型常驻约22,064MiB。
- 运行时WSL可用内存最低约5GiB，swap约2.4GiB；关闭ComfyUI后内存恢复。
- 已于2026-12-07停止原有 `comfyui.service`。复核：systemd inactive/dead，API 8188不可访问，RTX 4090显存0MiB，无活跃Hive租约。
- 当前不运行ComfyUI，不运行GPU，不自动启动视频或其他模型。
- 未升级ComfyUI及其依赖；启动时存在部分前端/模板依赖版本提示和无关自定义节点加载错误，本次原生H3工作流不受阻。

## 4. 证据位置
- 正式验收报告：`docs/planning/WAR-178/i2-first-local-h3-image-acceptance-20261207.md`
- 实验包：`/home/sean/projects/comfy-ops/experiments/war178_h3_first_acceptance_20261207/`
  - `inputs/` 三张输入参考图副本
  - `outputs/` 原始生成PNG
  - `api_workflows/` Comfy API工作流
  - `manifest.json` 模型哈希、seed、参数、输出元数据
  - `QC.md` 视觉验收、限制和运行说明

## 5. 后续恢复点（暂不执行）
下一阶段建议聚焦用户实际的两类任务，不做泛化模型横评：
1. **角色 + 武器/装备/配饰**：分别观察对象保真、颜色/形状、大小、挂载位置、人体连接关系；尤其检查武器腰侧/背部/手持定位及尺寸。若需要严格比例，加入程序化尺寸参考或Blender白模，不仅依赖提示词。
2. **人物A + 人物B + 载具**：观察双人物身份保留、相对身高、同一载具内的空间关系及人物/载具比例。建议先建立简易比例白模，再用H3-Image合成。
3. 速度只在需要时补测warm run；目前85.07秒为冷启动混合时间。避免重复下载其他量化权重。
4. 如用户继续，先把本次输入/输出/结论呈现到 Canvas Lab 新画布，建议名称“WAR-178 · H3-Image 首次验收与 I3 小样验证”；画布尚未创建，本检查点仅保存路径与内容结构，不声称已建立画布。

## 6. 本次暂停边界
用户要求保存进度并暂时关闭ComfyUI。以上已完成。此后等待用户重新开始；不继续生成、不启动ComfyUI、不改代码、不改变WAR-177。
