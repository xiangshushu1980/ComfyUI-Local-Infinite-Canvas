# WAR-178 · I2 首次本地 H3-Image 多参考验收
日期：2026-12-07。结论：技术链路 PASS；单样本视觉结果较好，仍有精确位置控制偏差。不构成跨种子/生产级一致性证明。

## 1. 静态兼容性
- Eric ComfyUI v0.47.0，原生 MiniMaxH3ImageConditioning 节点已存在并在运行 API 注册。
- DiT、Image VAE、H3 Qwen3-VL 32B encoder 三个模型文件均出现在 ComfyUI loader 的可选列表中。
- INT8 DiT safetensors metadata 正确包含 PDD 6 steps 与官方 sigma grid；模型检测为 MiniMaxH3Image。
- Image VAE 通过 16-head 2D decoder 结构被识别为 MiniMaxH3ImageVAE。
- 已有 encoder 的量化元数据被识别；动态显存加载成功。
- 三张参考图通过原生 Autogrow 动态端口送入 MiniMaxH3ImageConditioning，VAE reference latents 和 Qwen vision copies 均正常执行。
- 无额外PE、LoRA、替代VAE或第三套权重。

## 2. 实际运行
- GPU：Eric RTX 4090 24GB；GPU独占租约已获取并在完成后释放。
- ComfyUI：v0.47.0，原有 systemd comfyui.service 单实例。
- 参考输入：历史 Qwen 2.1 制服/武器实验的 uniform、face1、weapon 三张素材，分别作为 Picture 1/2/3。
- 输出：comfy-ops/experiments/war178_h3_first_acceptance_20261207/outputs/h3_first_multireference_00001_.png
- 1792×2304 = 4,128,768 px（4.13MP）；seed 6200211；6 steps；CFG 1；Euler/simple；PE关闭。
- ComfyUI prompt 执行时间 85.07秒，包含首次模型加载；不可当作稳态纯采样速度。
- 没有 OOM、权重加载错误或工作流节点异常。轮询样本最高观察到 23,094MiB VRAM，完成后模型常驻约22,064MiB；不是精确峰值记录。
- 运行期间系统可用内存最低观测约5GiB，swap约2.4GiB；停止ComfyUI后可用内存恢复约51GiB，GPU显存回到0MiB。

## 3. 人工视觉验收
通过：
- 人物面部、黑色高发髻和红色发带明显继承 Picture 2。
- Picture 1 制服的深蓝外套、象牙白双排扣前襟、红色高领/袖口/腰带、金色纽扣和单侧黑色肩甲得到较好保留。
- Picture 3 的黑色缠柄、金色刀镡、黑色刀鞘和金色端饰被组合到人物身上。
- 仅见一套可辨认的剑柄/刀镡/刀鞘，没有明显重复武器；单人全身构图完整。
限制：
- 刀被放置为斜跨躯干的携带方式，而不是提示要求的严格腰侧佩挂，说明物件空间定位仍不完全受控。
- 面部相似性为人工目测，不是身份相似度测量。
- 单一seed单次结果，不能推导普遍多参考成功率；未做同条件Qwen对照。
- 85.07秒包括冷启动，尚未单独测量warm run。

## 4. 环境提示
- ComfyUI 启动时提示 frontend 1.59.6、workflow templates 0.11.114、embedded docs 0.5.17、comfy-kitchen 0.2.41 低于该 checkout 的推荐版本；本次API工作流仍成功。未升级依赖。
- 启动时若干无关可选自定义节点加载失败（TE_MAN模块缺失、SeedVR2导入失败等）；原生H3 Image节点已注册并运行成功。本轮未修复无关节点。

## 5. 交付与清理
完整保存输入副本、输出PNG、API workflow、manifest及本QC：
comfy-ops/experiments/war178_h3_first_acceptance_20261207/
ComfyUI 已通过原有 comfy-stack.sh stop 停止；systemd 状态 inactive，GPU显存0MiB；Hive租约已释放，无活跃租约。未改代码、未更新Comfy依赖、未改变WAR-177冻结方案。

## 6. 下一步建议
当前结果足以确认所选单套INT8权重在4090可运行，且三参考组合有实际价值。后续如继续少量验收，应优先检查“武器/装备严格位置与尺寸”及“人物A+B同时进入载具”的空间关系；这类精确几何应结合比例白模/结构参考，不应期待仅靠增加prompt长度解决。稳态速度与多seed稳定性仍待另行授权。
