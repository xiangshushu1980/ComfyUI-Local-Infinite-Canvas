# WAR-178 · I1-R1 单模型选择补充决定
日期 2026-12-07。用户明确：以文档、社区推荐为主要选型依据，不下载多套权重作横评；图片与视频独占4090，速度够用即可，目标高质量及一致性。此次只收口研究，不下载、不安装、不运行GPU、不改业务代码。WAR-177冻结不变。
## 唯一首选候选
ComfyUI 原生 H3-Image：Comfy-Org/minimax_h3_image_pruned_int8_convrot.safetensors (21GB) + minimax_h3_image_vae_fp16.safetensors (1.17GB)；复用 Eric 已有 qwen3vl_32b_minimax_h3_int8_convrot.safetensors (27.14GB)，获准后确认实际loader兼容。预计新增22.17GB，不含临时缓存。无需另下BF16、W4A8、GGUF、NVFP4、Tela INT4、替代VAE；PE暂由Agent依据官方提示词规范生成最终提示词，不另下PE。非宣称Agent与官方PE等效。若有确切阻塞再重新讨论，不自动扩大权重矩阵。图片用ComfyUI，视频保留Tela；独占GPU，不要求同驻留。
## 来源与边界
- Comfy-Org 模型卡明确推荐上述DiT/VAE及共享H3文本编码器，含T2I、编辑、角色替换模板：https://huggingface.co/Comfy-Org/MiniMax-H3-Image/blob/main/README.md 。体积：https://huggingface.co/Comfy-Org/MiniMax-H3-Image/tree/main/diffusion_models 与 https://huggingface.co/Comfy-Org/MiniMax-H3-Image/tree/main/vae 。当前模型卡还推荐27B专用PE，故不使用PE属于有意简化，不当作最高画质已经验证。
- 2026-11-24 PixlStash rev2 采用同一官方INT8 DiT/INT8 encoder/FP16 VAE，公布原生节点工作流、匹配seed对照、InsightFace数据：https://pixlstash.dev/minimax-h3-image.html 。两人物、各两张参考、四seed，LCM较Euler 16/16对身份相似度改善，四参考组平均分别0.64/0.69/0.67/0.73 vs 0.60/0.66/0.63/0.70。Euler有时更保留雀斑毛孔；单张优质正面参考对脸部身份接近多张同人物参考，不证明多资产组合也只需一张。作者样本有限，不能证明所有风格/武器/服装保真。该工作流证据不是不同量化的严格画质排名。
- 社区报告16.6MP、6步、4090 INT8约22秒，展示主要为PRO6000 BF16，4090具体编码器/计时边界不充分，不能当作Eric端到端SLA：https://www.reddit.com/r/StableDiffusion/comments/1xtlj1t/minimaxh3image_at_16_mp_6_steps_20_s_per_image/ 。另社区INT8+NVFP4 encoder在5070Ti 16GB/24GB RAM, 16MP T2I约66秒；人为限制显存至8GB后四参考16MP约228秒，8MP约156秒。不是4090实测，说明多参考和offload开销不能用单图22秒外推：https://huggingface.co/vishenwei/minimax-h3-image-comfyui-workflows/blob/main/README.md 。
- Tela作者W4A8相对INT8 5图存在显著输出差异：https://huggingface.co/sfumato-ai/MiniMax-H3-INT4 。不等于画质降幅，也没有足够独立证据证明Tela同等图片保真。无必要为图片切换后端。
## 验收候选（尚待授权）
直接采用原生模板和PixlStash参考图工作流作为依据；人物参考默认LCM/simple/6步/CFG1，s_noise 1.10→0.90；需要原始细纹理时保留同权重Euler。T2I可按需考虑仅首步空图语义（不接VAE），避免六步空图压缩人物多样性；真实参考编辑不加空图。用真实图片参考的VAE latent条件，先高质量4MP/16MP按任务需要选择，不默认最大尺寸。首轮仅验证权重加载、单图画质、多参考合成、同一基准视角派生、局部编辑适用性，复用历史S1锚点；不做多量化基准、后端竞速、模型全面排行榜。预检许可、磁盘、GPU独占及现有模型路径，不自动下载其他版本。I3视频消费另行授权。此补充优先于I1中Tela W4A8首选和多量化比较建议；保留旧报告作为历史证据。
