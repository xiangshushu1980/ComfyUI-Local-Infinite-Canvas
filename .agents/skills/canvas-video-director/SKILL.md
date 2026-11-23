---
name: canvas-video-director
description: 从单场景剧本和导演意图起草可审阅的 Intent、Beat、Blocking、Shot Plan 及逐段 MiniMax H3 提示词，也可单独修订一个导演阶段。
---

# 从剧本到 H3 草案

整场请求使用[起草入口](scripts/draft_packet.py)。它将原剧本、用户意图、四张导演卡和所选 H3 模式的写作规范组为一份文本。读取该文本，并以当前 Agent 完成其中的创作请求。已有图像或音频参考时，另外查看实际素材，按其绑定顺序写作。可交给另一个支持相关输入的模型执行。

```bash
python3 .agents/skills/canvas-video-director/scripts/draft_packet.py scene.txt --brief direction.txt --mode T2VA
```

剧本保留原话、动作及作者边界。可选的 brief 描述导演意图、目标时长与已提供的素材；参考模式需说明素材和用途。缺少决定拍法的作者事实时提出问题，其余选择可作为候选处理。交付中文镜头方案及每个独立片段可复制的 H3 正文。整场研究草案可以一次预览，正式 Intent / Plan 的 A/B 按[交互运行壳](../../../tools/director-runtime-v0/README.md)处理。

局部工作按需读[导演阶段卡](../../../docs/planning/WAR-89/director-skill-v0-candidate/SKILL.md)。导演决定由观众知道什么、何时知道和演员怎么做；再按[项目 H3 指南](../../../comfyui-gateway/prompts/skills/h3-prompt-writing/SKILL.md)把选择写进具体模式。参考素材绑定、指定帧控制和成片观察各自标明证据。空间关系无法判断时可选用代理或 3D 验证。
