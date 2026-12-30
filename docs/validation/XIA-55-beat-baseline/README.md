# XIA-55 · 官方 H3 Skill 自主 1/2/3 Beat · Ref2VA 8 秒直出

## 方法与范围
- 时间：2026-11-06。仅 ComfyUI H3 Ref2VA 一次直出每条；无 Add Guide / DirectorSKILL / Hybrid / 后期拼接；未改 Canvas 或工作流原件。
- 独立 Codex Agent 读取本地 `h3-prompt-writing/SKILL.md`、`references/ref-en.txt` 和原项目默认规则；完整原始输入 `agent-task.txt`、模型运行日志 `codex-agent.log`、未改写输出 `agent-output.raw` 和结构化输出 `agent-output.json`。
- 官方兼容 Skill：/home/sean/projects/comfy-ops/.pi/skills/h3-prompt-writing/SKILL.md SHA256 12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d；依照 XIA-33 固定的官方兼容导入版，不宣称远端官方仓库运行时提供了原生 API。
- 三个 Prompt 不人为指定 Shot 数，Agent 自主为三条选择了同一长镜头 [Shot 1]；H3 执行结果也未检出 scene>0.3 的强切。
- 共用 1024×576、24fps、192帧、8秒、seed 34001、H3 Ref2VA int8、4-step turbo LoRA、res_multistep、ref_image_size=match；3 Picture 顺序通过 3 个实际 LoadImage 节点连入 ref_images.ref_image_0/1/2。

## 固定参考资产（均为同一张已验证母图派生）
- Picture 1: `/home/sean/projects/ComfyUI/input/XIA55_ref1_fox-identity.png` — SHA256 `7f9d1b4b2d217c30383773ab56c67e456d49e91f3c6185539313de796d3eed48`
- Picture 2: `/home/sean/projects/ComfyUI/input/XIA55_ref2_creek-scene.png` — SHA256 `bf1460cd78bd7230368ba3911093247a2a967ba065fbd29430af46eeecc78269`
- Picture 3: `/home/sean/projects/ComfyUI/input/XIA55_ref3_fox-creek-spatial.png` — SHA256 `23d8a4fe56a3a249c1d81fa6d54dd70632c9820b63b7620b9fa82da46a21bffa`

**参考图局限**：Picture 1 是狐狸身份裁切，Picture 2 是无狐狸的右侧溪流裁切并以模糊背景保持画幅，Picture 3 是完整母图。三张不是独立来源，不能推断跨不同来源的 identity binding 鲁棒性；Picture 2 的模糊填充不应当作可信空间关系。

## 结果（自动信息与人工抽帧观察需区别）

| Agent 输入 | 自选 Shot | 8s / 192f / 视频 | 可观察动作 | 主要限制 |
|---|---|---|---|---|
| 1 Beat | 1 | 8.00s / 192 / `1beat-s34001_00001_.mp4` | 涉水一次 | 落到右侧石块，干燥远岸未完全证实 |
| 2 Beat | 1 | 8.00s / 192 / `2beat-s34001_00001_.mp4` | 停顿→单次跳跃 | 最终停下，但右岸/石块语义仍有歧义 |
| 3 Beat | 1 | 8.00s / 192 / `3beat-s34001_00001_.mp4` | 接近→短暂蓄力→单次跳跃 | 末帧仍有迈步，未严格满足静止终态 |

- 三条实际 ComfyUI HTTP 200，node_errors={}；输出均有 H.264 视频和 AAC 音频；FFmpeg scene>0.3 **零次**（强切自动候选，不等于证明不存在所有摄影变化）。
- 抽帧复核时点：0.25、1、2、3、4、5、6、7、7.7、7.95 秒；见 `{one,two,three}-contact.jpg`、`finals-contact.jpg`。这是**抽帧人工观察**，没有完成逐帧全片审看/音频完整听审。
- 一次跨越与无第二跳：这些抽帧未见重复动作或回撤；严格说全帧没有自动动作跟踪证据。
- 1 Beat Agent 自动选择**涉水**，而 2/3 Beats 选择**跳跃**；动作机制不是受控变量，所以此轮**不能**把成功率差异归因于 Beat 数量。
- 3 Beats 中的蓄力幅度较短/不充分，且最后一帧仍未稳定站定；**完整 Beat 通过**不能认定。
- 3 条都缺少明确的“右侧干燥远岸”强证据：右侧露出石面、草丛和水环绕；不能仅用屏幕右侧位置等价真实过河成功。

## 可复现文件
- `references.json`：三图路径与 SHA256；`agent-task.txt`：原始故事+每版 Beat 约束；`agent-output.raw`/`agent-output.json`：官方格式 Agent 全 Prompt。
- `{one,two,three}-prompt.txt`：未后处理的逐字最终 Prompt；`{one,two,three}-api.json`：完整 ComfyUI 可重放 API 图；`{one,two,three}-submission.json`、`{one,two,three}-history.json`：真实执行证据；`results.json`：视频哈希/自动参数/人工抽帧 QC。
- 视频：`/home/sean/projects/ComfyUI/output/XIA-55/{1,2,3}beat-s34001_00001_.mp4`。

## 下一步需讨论
1. 是否将**跨溪动作形式**固定为“单次跳跃”后重做 1/2/3 Beat 对照（这是更干净的变量控制）？
2. 是否把右岸终态要求改为可判定的“**四爪在明确干燥远岸、停止移动**”，并使用包含左右岸的全景 reference，再复测？
3. 这轮全由官方 Skill 选择单镜头，不构成跨切镜连续性验证；该问题应留到单独切镜对照，不因此引入 Add Guide。
