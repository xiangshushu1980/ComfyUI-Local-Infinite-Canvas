# XIA-59 · E3 交杯对照 H3 实际执行报告

日期：2026-11-07（Asia/Shanghai）。授权：用户明确要求继续 E3。执行两条：E3-D（原 DirectorSKILL v2）与 E3-M（新编译最小状态控制），同 seed 各一次；**不做追加 seed、重试、换参考图或 Canvas 更改**。两片都生成成功。

## 实验目的与限制

比较“带未测摄影角度、推距与额外演出细节的 Director v2”及“保留同三镜、相同固定切点与必要交杯状态的简化提示”在 H3 Ref2VA 的实际执行差异。**这是提示复杂度诊断，不是对 DirectorSKILL 整体胜率的检验。**

两者三镜计划 0–3.5s（对话与桌面杯位置）、3.5–6.5s（A 右手沿桌推动唯一杯、B 左手接、A 撤手、归属仅 A→B 一次）、6.5–8s（B 左手持杯说“谢谢你”，A 微笑）。固定对白：
- A / S1：「你还好吗？」
- B / S2：「有点累。」
- B / S2：「谢谢你。」

**参考图条件通过 / 混杂：** XIA-56 三张 reference 均保留 SHA，Picture 1 & Picture 3 原本就见 A 握杯。原计划 Shot 1 杯在桌上，手与杯分离；这不是中立初态。用户知悉此风险并要求继续验证，故仅作为 CONDITIONAL 研究对照。不能根据单条成片把任何初始持杯问题单独归因到导演方法。详见 [REFERENCE-PREFLIGHT.md](REFERENCE-PREFLIGHT.md)。

## 真实输出与可回放路径

| 组 | ComfyUI ID | MP4 绝对路径（Eric） | MP4 SHA256 | GPU history 耗时 |
|---|---|---|---|---:|
| E3-D | `cda4b2cc-abb9-48b8-94a7-cc43cf8aafea` | `/home/sean/projects/ComfyUI/output/XIA-59/e3-handoff-20261107/E3-D-s34001-8step_00001_.mp4` | `011c139f6965508c4638f9e69eb178bb2d9b9d0d45fcba04f49d1cede3041053` | 199.780s |
| E3-M | `41d44079-03fc-4315-bf3e-4f890b0422d1` | `/home/sean/projects/ComfyUI/output/XIA-59/e3-handoff-20261107/E3-M-s34001-8step_00001_.mp4` | `a3b5b315cc4956d2a2a6e8d1e867c0e48417252feb4f5a6ac0ce3032c6de502d` | 129.310s |

两者 MP4 经 ffprobe 验证都是 8.000s、1024×576、192 帧、24fps、H.264 视频加 AAC 音轨。两条总 GPU history 执行时间 329.09s（约 5.48 分钟）；本机真实计费未知。ComfyUI queue 在结束时 0 running / 0 pending。

## 参数与证据索引

从既有成功 `/home/sean/projects/canvas-lab/docs/validation/XIA-56-dialogue-beat/beat3_focused-api.json` 复制 API 模型结构，仅修改当前组 Prompt 和 SaveVideo 前缀；原始 API 不变。模型 H3 Ref2VA INT8、Qwen3VL 32B NVFP4/AWQ、H3 video/audio VAE、Turbo 8-step v1.1 LoRA strength 1.0、sampler `res_multistep`、scheduler `simple`、denoise 1.0、seed 34001，ref_image_size `match`，无 Add Guide。

完整版本/素材 SHA、输入/输出记录在 [MANIFEST.json](MANIFEST.json)：
- `E3-D-prompt.txt`：原始 `p1/02-handoff/director/prompt-v2.txt` 原文复制，SHA256 `866722e1622177a626deb88ff69131596b441038cde99a305527981bdc585f36`。
- `E3-M-prompt.txt`：新候选，SHA256 `adb154f0054636801d9dbac202e57fc37ef2a54866c289b41579b8cf830a1392`；三句台词、三镜窗口、单次杯归属变化与左右手目标仍保留。
- `E3-D-api.json` / `E3-M-api.json`：实际提交的独立 API，SHA256 分别 `3855210a4a15983148ffb9a217e877cfe7361983fcb80c8d1058de269f223924`、`9570971a4d4a5a3b6b1270c224a2543fb3aef743c41d32e8f23bcbe404207adf`。
- `E3-D-submit-response.json` / `E3-M-submit-response.json`：提交回执；`E3-D-history.json` / `E3-M-history.json`：ComfyUI 完整成功 history；`E3-D/`、`E3-M/` 内有逐 1/3s 抽帧 24 张、`contact-sheet.jpg`、从视频提取的 `audio.wav`、自动切点 `scene-cuts.json` 和 `asr.json`（机器识别，**非人工听音**）。
- 原 Reference：Picture1 `8b846eabbc58600c43c36d322ab341ab13034cdbca38cfb3c1f91ea18b4ae5d7`；Picture2 `d70ec498a488d6ee57710162e12606e993a3deeb41a3286f183e69ca0c949554`；Picture3 `721617ab9d9f761c4c515da270de72fe3c7087b381a1a35e34412c4dbada75bf`。
- 冻结 H3 Skill `SKILL.md` SHA `12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d`；reference guide `1e574f356716ad55612247ffb7bbccbcdb484ad96599d63c7dca1af186b1fab7`；Turbo LoRA `e56863a7524e0300729cbb7b64cc8b548d90698c1abbf7d83898b0122fbe1e81`。

## 音画 QC（自动采样 + 抽帧观察，待用户全片人工复核）

**审查方法限定**：Agent 检查完整媒体元数据、整段音轨的 ASR，以及每 0.333 秒抽出的 24 帧接触图；没有声称已真人亲耳完整听完、逐帧播放审片。自动切镜置信阈值为 ffmpeg `gt(scene,0.3)`，是线索而非唯一实际镜头判定。发声/口型是否自然与精确左右手须由用户完整审片确认。

| 检查点 | E3-D | E3-M |
|---|---|---|
| 文件、时长、音轨 | **PASS**：8s/192帧，AAC | **PASS**：同规格 |
| 自动对白转写 | 「你还好吗」0–1.46s；「有点累」约 2.24–2.78s；「谢谢你」约 6.80–7.64s。**PASS（机器转写）** | 「你还好吗」约 0.8–1.98s；「有点累」约 2.68–3.52s（可能跨过计划 3.5s 切点）；「谢谢你」约 6.96–7.74s。**PASS（机器转写）/ 时间风险** |
| 计划切镜 3.5s / 6.5s | 自动硬切 **3.375s / 6.083s**，比计划早约 0.125s / 0.417s，**FAIL（精确切点）** | **4.0417s / 6.75s**，比计划晚约 0.542s / 0.25s，**FAIL（精确切点）** |
| 初始单杯/角色位置 | A 左 B 右、一杯可见；但 A 0s 握杯，未满足“起初杯在桌面且手离开”的严格状态。**PASS（身份/杯唯一可见）/ FAIL（初态）** | 类似 A 左 B 右、单杯可见且 A 开头握杯；**初态同样失败** |
| Shot 2 交接过程 | 3.67–6.0s 特写中杯沿桌面向 B 移动；约 5.0–5.67s 见 B 接杯、A 撤手，未见重复递交。**PASS（抽帧的单次粗交接）/ 左右手待核** | 4.33–6.33s 特写中 A 明显**先把杯抬离桌面再递给 B**，不符合“沿桌推动”；约 5–6.33s B 接过，A 撤手。**FAIL（推杯动作形态）/ PASS（粗交接）/ 左右手待核** |
| 末镜杯归属/表情 | B 在 6.33–7.67s 持杯，A 在左边，似有微笑；**PASS（抽帧末态）** | B 在 7–7.67s 持杯，A 可见，表情可读；**PASS（抽帧末态）** |
| 唯一杯、只有一次归属变化 | 24 帧没有明显第二杯/再次交接，但不能证明每帧都无瞬时复制/多次接触。**UNCERTAIN（需全片）** | 同左；中段杯子离开托盘明显。**UNCERTAIN（需全片）** |
| 人物手别、嘴型、音画同步与自然度 | 抽帧中手部可见，**不能仅以画面左右断定解剖学左右手**；完整听音和口型判断待用户。**UNCERTAIN** | 同左。**UNCERTAIN** |
| 一致性/空间拓扑 | 两组大体维持咖啡厅、衣着与桌子；切到特写后角度不同，不能凭稀疏采样证明轴线完全正确。**UNCERTAIN** | 同左。**UNCERTAIN** |

### 特别值得复核的镜头

- **E3-D**：0s A 手握杯（与 Shot1 桌面静止初态冲突），3.375s 切手杯特写，约 4.67–5.67s B 接杯 A 撤手，6.083s 提前进入最终 B 特写；末段 B 可见持杯。
- **E3-M**：0s A 也握杯，3.5s 仍在双人对话构图，约 4.0417s 才切手杯；4.33–5.33s A 抬杯并递给 B，与“沿桌推”不同，6.75s 才进入 B 末镜。

## 问题归因

1. **Reference 绑定/初态混杂**：两组共享 A 持杯参考图，且两片开头都有 A 握杯的观察。不能由此判断是 H3 惯性补动作还是某张 Reference 单独造成，更不能当 Director 方法失败；这也暴露旧参考不满足纯实体图预检。
2. **E3-M 新候选 / H3 实际执行**：M 的 Prompt 明确写了 RIGHT hand *push* 和 LEFT hand *receive*，不是省略了推动动作要求；成片却变成“举杯递交”。因此该差异至少是 H3 实际执行没有守住动作方式；同时更简短的上下文可能改变注意力，但单样本无法证明因果。
3. **导演时间 vs H3 时点**：两个版本均明确 3.5s / 6.5s 切点，实际自动切点均偏移。没有证据把这归为编译损失；需要人工核看实际硬切与运动镜头过渡。
4. **声音**：机器均识别三句完整中文，M 第二句可能触及 3.5 秒切点；声线、口型与是否自然尚待人工判定。
5. **比较局限**：D 与 M 不仅文本长度不同，还删了摄影参数与演出细节；一次 seed 的差别只能形成“可能的细节增益”假设，不构成整体优胜/稳定性结论。

## 暂定下一步及停止条件

**下一步由用户对两条 MP4 做完整人工听音和动作复核**：重点查看 E3-D 是否确实沿桌推杯而非抬杯、E3-M 的抬杯动作是否违反想要的交接表演、B 到底用左手还是右手、两条是否只有一只杯子与一次 A→B、B 末镜口型及说话是否自然。请将这些观察反馈写入新补充，不复写冻结原证据。

这次 E3-D 和 E3-M **各提交一次，共两条、零次重试**。尚不追加新参考图消融、不对四种导演方法排名、不实施 Canvas/生产 Schema/官方 Skill 改动。XIA-59 保持 In Progress，等用户确认是否进入下一阶段。
