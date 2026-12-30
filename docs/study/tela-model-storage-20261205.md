# WAR-171 Tela模型目录核查与Pika归档
2026-12-05 20:13 CST，用户要求将evidence/downloads下Pika模型移入中心目录。
Tela v0.4.4实验根目录 /home/sean/projects/tela-lab/WAR-171/v0.4.4；install/bin/tela、install/lib/libh3.so及CUDA运行库，独立C++程序。
中心模型目录 /home/sean/projects/models/comfy；ComfyUI/models指向该目录，Tela models/diffusion_models、vae、loras分别经ComfyUI/models链接共享。Tela models/text_encoders/qwen3vl_32b_minimax_h3_int8_convrot.safetensors仍为本地实体文件，未移动；中心另有NVFP4 AWQ文本编码器。
Pika模型 pika_h3_flex_ref2va_comfy_bf16.safetensors 从 evidence/downloads 同文件系统移动至中心loras，保留旧路径符号链接，inode不变，1956172176 bytes，SHA256 e4d058fbd027377b925a0ee607b514ddd9037873fee3afa05d73b302e6f7f8e1 与T2原始下载记录一致。已确认旧路径及Tela models/loras入口指向同一文件。未复制权重、未修改服务/其他模型、未执行推理。中心路径与安装根目录Windows可通过 \\wsl.localhost\udev\home\sean\projects 访问。后续可统一INT8 TE存储并将运行环境从实验目录独立，但此次未授权迁移其他内容。

## 20:24 CST 独立环境与INT8 TE中心化
用户确认按建议实施。预检Eric DCR在线、Hive无占用、无Tela进程、ComfyUI active；目标目录不存在、同文件系统、无目标同名TE。
- 独立运行根目录 /home/sean/projects/tela，实体 install/ 和 models/ 从 v0.4.4 实验根目录移动，原路径均为指向新根的符号链接；旧脚本/证据路径兼容，原发布包、README/cli及evidence/缓存均留在实验目录。
- Qwen3VL INT8 TE 27141342152 bytes 移至 /home/sean/projects/models/comfy/text_encoders/qwen3vl_32b_minimax_h3_int8_convrot.safetensors，移动前后设备及inode一致；保留Tela models/text_encoders内该文件的精确符号链接，不把整个中心text_encoders暴露给Tela以避免NVFP4自动选型。沿用下载时已验证SHA256 bc2ced0fbea64757fa9acddccfc0b3f4819d1dcf1da6c124d690d368be283923；本次未重复读取25GiB全文件计算SHA。
- DiT/LoRA/VAE仍复用中心模型目录，Pika归档保持不变；未复制大文件。bin/tela inode不变，SHA256 348206799422038893ff980b878d3f777d09047965d96684008b04f8128e2853 与T1相同。
- 新根执行 doctor --json --models /home/sean/projects/tela/models，overall ok=true、ABI2、4090 cc89、CUDA runtime12080、FFmpeg/FFprobe、INT8 Ref2VA/FL2VA、text encoder、video/audio VAE均识别；证据 evidence/doctor-centralized-20261205.json。此为环境/文件发现验证，未运行真实推理、未验证正式集成、未修改ComfyUI服务或自动启动配置。
