# WAR-181 · I1 权重准备 / I2 Idol 首次重建检查点
日期：2026-12-08。状态：I1完成；I2两类真实素材重建与渲染技术验收通过，视觉几何初审，最终保真未判定；I3待执行。
## 环境及模型
Strata user service strata-qwen4-512k.service 已按用户授权停止，未 disable。ComfyUI v0.47.0 (4ff9e843)，原生节点，不升级或改生产代码。魔搭四权重完整下载、SHA256全过，现有Flux2 VAE匹配镜像；新增3442976728 bytes。锁表 evidence/model-lock.tsv，下载日志 evidence/download.log。
## 执行与异常
实验包 /home/sean/projects/comfy-ops/experiments/war181_idol_i2_20261208/。使用Hive gpu:0独占租约，运行结束停止本轮启动的ComfyUI并释放租约。统一prepare因远程会话无Codex/Pi/Hive实际会话ID拒绝；使用原生外部任务 lease acquire，owner WAR-181-I2-external，真实runner pid；未伪造对话ID。第一份API工作流 CreateCameraInfo 动态combo参数以字典传入被忽略，未到采样；留存 failed_attempt_1/，按本机 _io.py 使用 mode='orbit', mode.yaw 等扁平键修复，仅修改研究脚本。第二次运行两例成功。额外取景校准两例history success且runner DONE True、释放租约；DCR外层退出码报告1，与应用层成功状态不一致，保留原始日志，不当作全部流程零异常。输出文件和哈希见i2-summary.json。
## 样本
S1 botanist：WAR-177历史全身人物（qwen_fourview_staged_consistency_20261022/01_run/main/output-00.png），深绿夹克、卡其裤、棕色腰带、人物右腰工具包、靴。S2 katana：WAR-178 H3 Image 首次多参考人物，全身、右肩甲、红腰带、深色长衣及单件长武器，原基准武器摆放此前未完全符合原设计，因此仅作几何诊断，不算指定供体资产保真已过。inputs/sha256.txt、原图固定。两张历史衬衫样本缺少下半身，不选。
## 工作流与结果
原生 BiRefNet -> TripoSplatPreprocessImage 1024 erode1 -> DINOv3/Flux2 VAE conditioning -> Idol FP16 KSampler 20 steps CFG3 dpmpp_2m/simple denoise1 seed46 -> Idol decoder 262144 gaussians seed790219963981395 -> 5个相机 yaw 0/45/90/180/270 pitch0 distance4.005073 fov35，perspective，RGB/depth/mask 1024各5张；另存预处理。关闭采样实时预览、视频、Mesh。初轮zoom1人物过小，另轮同种子zoom2（再重建，未证明跨重建逐点完全一致），额外存SPZ。不把yaw0误判为正面；两例观察均yaw90正面、45斜视、0/180相对侧面、270背面。
|阶段|S1|S2|
|---|---|---|
|首次端到端（客户端）|21.17s|16.66s|
|KSampler事件间隔|8.16s|7.71s|
|最高采样VRAM|4946MiB|5558MiB|
|最低采样可用RAM|46.33GiB|46.19GiB|
|zoom2+SPZ端到端|24.72s|19.93s|
|zoom2最高采样VRAM|5010MiB|5558MiB|
S1冷模型加载，S2同服务热序列不同输入，非同输入严格cold/warm；显存按约1秒采样，非精确瞬时峰值。无OOM。节点级事件、history、原始metrics、workflow均保存。图像实际成功状态以history和文件为准。
## 视觉初审（校准对照板）
S1：正面外观及绿夹克/裤/腰包可辨，左右侧包位置基本连续，背面设计为推断。侧面膝/腿姿态、面部细节有简化；不能直接作高清成品。
S2：服装剪影、右肩甲、红腰带及发髻保留；同一件长武器在侧面和背面可见，整体位置连续。但刀柄/鞘精细结构、握持/挂载连接和相对尺寸尚需逐锚核对，脸和靴等细节粗化；后背红带纹样为模型推断，不能算原图保真。原图跨躯干的武器位置也不是供体设计真值。
I2技术PASS，几何参考可用候选，非生产资产通过。不得宣称精确重建、武器全部锚点通过或最终H3一致性已证。
## I3建议
固定两张原图与zoom2 RGB（yaw90作正面定位，yaw0/180侧面、270背面；45斜视），A=原图+角度文字，B=原图+对应Splat RGB（同模型、seed策略、分辨率、prompt主体约束）；首轮仅两个侧面或最有区分力视角，不预先扩大矩阵。B2/B3按实际失败决定；Depth为视角归一化图，尚无独立H3控制入口验证。检查武器轮廓/数量/挂载、左右手、遮挡及整体体型；分别判原始Splat和H3重绘，未知背面不评精确保真。若需要其它角度优先尝试已导出SPZ的载入/渲染（未验证导入保真）。
本轮不做H3生成、不部署、不修改生产、不提交Git（共享仓库有其它未跟踪开发成果）。Strata保持关闭以便后续GPU独占，ComfyUI本轮停止。
