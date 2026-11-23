# 从剧本到可审阅的 H3 草案

**交付决策**　采用项目级 [canvas-video-director](../../../.agents/skills/canvas-video-director/SKILL.md) 作为整场入口，沿用四张导演阶段卡与 Gateway H3 写作规范。初试三场的文本主审都判平；新写的通用指导在一次真实生成中还丢掉了结尾的动作。因此最终入口默认使用对照组的组包方式。候选提示、原答和失败视频一起存档。结论日期为 2026-11-23。

## 使用与交付样例

在 Canvas Lab 中请求“用 `$canvas-video-director` 按这份剧本及导演意图起草整场镜头和 H3 提示词”即可。具名调用的[真实原答](release-smoke/answer.md)来自约 30 秒的《没说出口》。Agent 在隔离目录中拿到 Skill、阶段卡、H3 规范、剧本和 brief，实际调用组包程序，输出三段各 10 秒的镜头及 H3 正文。七句中文原话依次保留，陈先自行收声，许才转头；「嗯。」之后才有第二次广播。[请求与事件](release-smoke/)

从仓库根用 CLI 也可复现创作步骤。模型输出有采样差异。

```bash
python3 .agents/skills/canvas-video-director/scripts/draft_packet.py \
  docs/validation/WAR-122/cases/station.txt \
  --brief docs/validation/WAR-122/cases/station.brief --mode T2VA |
  codex exec --ephemeral -s read-only -m gpt-6.2-sol \
    -c 'model_reasoning_effort="medium"' -o /tmp/director-scene.md -
```

带参考的实验用 `creek.txt`、`creek.brief` 和 `--mode Ref2VA`，并给模型调用加 `-i docs/validation/WAR-122/cases/creek-reference.png`。素材按执行顺序绑定。组包程序读文本，模型实际看图。导演草案、H3 生成和用户 A/B 确认可分别使用。已行为实测的模式为 T2VA 和 Ref2VA；I2VA、FL2VA、L2VA 沿用 base 指南，本轮没有相应图像行为实验。

## 研究依据与对照

WAR-89 对 C/D/E 的历史比较及 WAR-103 的表演因果盲测已经覆盖观众知情、可见线索、动作交接及合理多解。本次选取从选定拍法到可独立复制的 H3 正文的交接，历史 C 采用原剧本的完整字节。当前组包依次读 Intent、Beat、Blocking、Shot、H3 Skill 和模式指南；实验候选另外加入一张整场导演与段间交接卡。[WAR-89 原实验](../../planning/WAR-89/text-test-round1-20261114/README.md) · [WAR-103 原实验](../WAR-103/README.md) · [本地 H3 来源声明](../../../comfyui-gateway/prompts/skills/h3-prompt-writing/NOTICE.md)

选镜与剪辑评估关注观众在切点前后理解了什么；联系 Murch 对情绪、叙事、节奏和视线的区分。H3 方面，基础模式及全参考模式有各自的写作格式；指定帧 guide 属于工作流控制。实验保持相同模式指南，两臂均不加新 guide。已有狐狸实验用同源素材跑过接近和跨溪，并留下终态不确定的记录。本轮用新剧本要求收回前脚，考察相反的动作意图。[Murch 原文节选](https://bpb-us-w2.wpmucdn.com/portfolio.newschool.edu/dist/2/14941/files/2017/06/Murch-Walter-in-the-blink-of-an-eye-RULEofSIX-1tly3uz.pdf) · [ComfyUI H3 Prompt Guide](https://docs.comfy.org/tutorials/video/minimax/minimax-h3-prompt-guide) · [ComfyUI Multiframe](https://docs.comfy.org/tutorials/video/minimax/minimax-h3-multiframe) · [历史狐狸实验](../XIA-55-beat-baseline/README.md)

两臂都要求完成同一整场产物，并提供同样的四阶段卡与 H3 指南。三场首轮各跑一对；同剧本换意图为单独的补充试验，两种意图各跑一对。共 10 份配对原答，模型为 `gpt-6.2-sol / medium`，每格独立只读会话，正式答卷无外部工具调用。具名 Skill 验证另计一次。未把先前的《错过的钥匙》答案作为生成示例。研究以这些短场景为边界。[首次冻结方案](protocol.md) · [补充试验条件](intent-pair/protocol.md) · [初试对应表及文件哈希](review/key.json) · [补充试验对应表](intent-pair/key.json)

| 剧本与检验 | 原答对照与观察 | 结论 |
|---|---|---|
| 历史告别戏《没说出口》，对白与停顿 | [基线](runs/station-baseline/answer.md)分为 10/10/10 秒，[候选](runs/station-candidate/answer.md)分为 10/12/8 秒。中段对白分别为 11 和 21 个汉字。两案均让陈说到一半自行停下，再给许反应的机会。 | 平。候选缓解开头密度，同时把两句天气对白移入关键中段。单凭中段长两秒推不出能多停两秒。 |
| 新写喜剧《谢幕》，掌声误认与樱桃 | [基线](runs/cake-baseline/answer.md)以一个双人镜保住动作全程；[候选](runs/cake-candidate/answer.md)在鞠躬中切到能看清盘沿、空手和两张脸的角度。两案都是徒弟直起身后师傅才吃。 | 平。前者靠构图让小物件可读，后者靠切点转移注意，两者各有明确代价。尚无喜剧成片。 |
| 新写自然观察《风过溪面》，期待渡溪到决定留下 | [基线](runs/creek-baseline/answer.md)与[候选](runs/creek-candidate/answer.md)均选择同框保留耳、前爪、岸与石，听见沙响后等待，再收脚。 | 纸面平。实际画面出现显著终态差异，见下节。 |
| 新写舞蹈《队尾》，同一事件改两种观看意图 | 群体版直接给反射眼神与鞋底，随后展示新人跟拍；受限版先框住新人，等跟上后再展开队形。候选群体版能在同一镜内看见眼神、提示和追拍，基线把察觉与擦鞋分在段界两边。受限版候选明确吱声没有方向，基线给出队列前方的大致方向，两者均推迟看见领舞。 | 两套方法都能随意图改变信息交付；候选有局部优势，没有证明普遍提升。四份[冻结原答](intent-pair/runs/)可逐段对照。 |

两位隔离 Reviewer 分别看导演表演和 H3 投射，独立主审核原稿。评审采用 Luna / medium，原始报告保留各自分歧。补充审阅曾把候选的 6.0/10.5 秒时码归到基线的 120 BPM；基线实际写的是全场约 12.35 秒擦响、12.5 秒跟上、16 秒开新八拍。该“拍号矛盾”已排除。群体版的偏好可以由镜内可见性和转交时机解释。盲审意见本身也需要核实到代码块。[初试主审](review/lead.md) · [表演复核](intent-pair/performance.md) · [投射复核原稿](intent-pair/projection.md) · [补充裁决](intent-pair/lead.md)

## 实际 H3 两次生成

同一已核验的参考 PNG、1024×576、24 fps、192 帧、种子 12201、`h3-fast-v1`、无额外 guide。两条请求逐字提取各自首答的 H3 正文。Hive 检查与独占租约按臂独立执行；各提交一次，两次历史均为终态，最后租约表和队列为空。第一次只读预检经默认域名断连，改用 Hive 报告的同实例 127.0.0.1:8188，两份预检成功。原始请求、图、提交、历史、输出哈希和释放记录在 [media](media/)。

| 证据 | 初探与最后一秒 |
|---|---|
| [基线视频](media/baseline/output-00.mp4) · [15 帧时间表](media/baseline/contact.jpg) | 前爪向苔石伸出，约 6–7 秒向后撤，最后停在岸边一侧，苔石顶重新露出。比候选更接近“留下”；未逐爪确认四脚均踩干地。 |
| [候选视频](media/candidate/output-00.mp4) · [15 帧时间表](media/candidate/contact.jpg) | 前爪落上苔石，至第 191 帧仍停在石上。正文写过撤回，成片缺失这个决定性动作。 |

两片均有 8 秒 H.264 和 AAC 双声道。抽帧不足以确认转耳的反应，也没完成对沙响方向、内容与音画同步的听审。观众是否读出“主动留下”还需观看反馈。单种子不能分离提示词措辞、参考图姿态与采样波动的影响，也不支持宣布某套方法整体较优。该动作可以由现有真实参考直接检验，本轮未引入 3D。

## 复现与版本

- 原始对照在 Git `fb08005`。该版本的 [run_text.py](run_text.py) 和 [intent-pair/run.py](intent-pair/run.py) 可重新组包。按冻结版本核对 `design.sha256`；最终入口已撤下候选卡。每次实验使用新的输出目录。
- 直接重放无需重建旧工作树。在独立空目录运行 `codex exec --ignore-user-config --ignore-rules --ephemeral --skip-git-repo-check -s read-only -m gpt-6.2-sol -c 'model_reasoning_effort="medium"' -c 'web_search="disabled"' -o NEW_ANSWER - < ABSOLUTE_SAVED_INPUT`，其中输入为相应 run 的 `input.md`。溪面两格须在末尾单独的 `-` 前加入 `-i ABSOLUTE_CREEK_REFERENCE_PNG`。各格 `run.json`、`events.jsonl` 和原答可审计。
- 媒体复现用已保存的 `*-request.json` 和同哈希参考，遵守 [Hive/ComfyUI 资源约定](../../agent/hive-comfyui-dcr.md)，向新目录提交。每个旧输出的 `receipt.json`、`history.json`、`streams.json` 和 MP4 均已保留。查看采样用 `media/inspect_frames.py`。
- 最终组包器在五个基线条件下输出与对应实验的 `input.md` 逐字节相同。另验过具名 Skill 入口、空剧本/缺参考 brief 的错误路径、Skill frontmatter，以及既有 WAR-90 运行壳的 64 项测试。实验未改变生产审批、Canvas Schema、Gateway 或共享服务配置。
