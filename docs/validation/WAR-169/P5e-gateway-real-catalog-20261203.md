# WAR-169 · P5e Gateway 真实目录与配置接入（2026-12-03）

**目录与配置接口限定 PASS，真实生成尚未开放。** 接续 Agent 真实 Luna 用户验收与最小 Skill 方案；不扩大 Agent 范围，不改正式服务。

## 真实目录

候选 8525971，Eric 独立 evidence/P5e-gateway-real-catalog/，git archive 提取现有独立 Gateway 源码；沿用既有依赖，复制 model-aliases、resource-lock、workflow-visibility 三份配置，不复制旧任务历史。独立用户服务 war169-gateway-catalog-preview，http://127.0.0.1:18197；源码和原机器文件系统只读，独立目录可写，HTTP 路由仅开放目录、schema、自由流程导入和同步；上游 fetch 只允许实际 8188 的 GET /system_stats、/object_info、/internal/folder_paths。未连接真实执行 provider，未移除原插件模拟门。无 GPU 推理、租约、提交、资源安装、取消或 free。

真实 ComfyUI 0.46.2 / RTX4090。首扫 2/14 可用，查明缺少原正式运行的 COMFY_PYTHON=/home/sean/projects/ComfyUI/venv/bin/python 导致 pip 运行库假阴性；补入同一环境（非安装），复扫 5/14 可用；正式缓存同一 14 个工作流 ID 的 availability 全部匹配。22 个总条目包含隐藏/辅助工作流；可见模型 6：image-qwen21、image-krea2-turbo、img-k2t-krea2-turbo-fp8、video-h3-ref2va-novdn、video-h3-t2v-novdn、video-h3-frames-novdn。6/6 schema 实际读取成功；LoRA 39，自由工作流来源 6。VDN、SeedVR2、MOSS、Z-Image 等未满足实际资源/节点条件，不为恢复目录擅自安装。ComfyUI 前端桥接未安装/未找到目录，非本阶段阻塞。

实际自由工作流 krea2_quadview_turbo_fourview_frontblank.json 导入至独立 catalog 成功，image 输出、1 张图、11 项文本输入、2 个尺寸节点提示；同来源同步 changed=false。真实来源文件只读。官方存储 PUT/GET 接通当前独立人验画布 17379 的 plugin:canvas-lab-gateway/gatewayEndpoint=http://127.0.0.1:18197；用户刷新后可体验目录。尚未完成人工浏览器配置/生成验收。POST images/generations、videos、free-memory、resources/install、setup/scan 均 403。

## 下一步及已确认差距

真实可选模型已不同于早先 fixture。插件 request-plan.ts 只支持旧 H3 VDN ID、Qwen 与 Z-Image，当前三个 -novdn 入口与 Krea2 Turbo/FP8 尚未覆盖；workflow.tsx 首尾帧选项也只匹配 video-h3-frames。server.js /v1/videos 的 H3 特殊分支使用精确旧 ID，需与工作流绑定契约一起核验。先修复实际可用模型的 UI 参数、请求映射及 server 端模式/素材校验，保持精确模型 ID，复用现有测试与真实目录快照；不要靠字符串去后缀改变提交模型，也不误称所有可选模型都可执行。再推进受控真实连接和 verifier/资源门，不能简单删除 mock gate。真实租约、GPU 生成、正式切换按各自授权；之前唯一 CPU 租约已消耗。完成参数与模拟契约验证后再停靠实际生成授权。

保留原生 Agent 登录：war169-siwc-preview 已真实授权，用户 Luna 已实际读画布；正式 Canvas/Gateway/ComfyUI 和人验 Agent 服务保持运行。仅 Gateway 配置新增；无产品源代码改动。证据见独立目录 catalog.mjs、start.sh、status-final.json、models-final.json、workflows-final.json、schema-*.json、free-import.json、free-sync.json。旧错误日志保留，勿重复登录研究或扩大 Skill 范围。
