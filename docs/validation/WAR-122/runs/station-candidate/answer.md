# 《没说出口》｜整场导演研究草案

各阶段均为候选。全场 30 秒，三段独立 T2VA，每段一镜，保留全部原话。

## 剧本理解与 Director Intent

陈用到站报信和天气维持一场还能说下去的告别。观众起初只需明白两人亲近、许即将离开。到「过年的时候……」，陈自己收住话，许这才转头。她听出了他想问会不会回来，把回答落在「你照顾好自己」。结尾让观众看见陈接受了这句关照，却没有得到归期。

以双人同框保留两人共享的空间，让半句话、转头和沉默完成转折。单切许的反应能让她听懂这件事更醒目，也容易把她的眼神拍成一个明确答复，因此中段留在同一镜里。车票只给陈一次低头的动作，广播只在开头和「嗯。」之后响起。表演靠眼线、停顿和轻点头，关系类型及未来留白，无配乐。

## Beat、Blocking 与 Shot Plan

| 全场时间 | Beat 与 Blocking | 镜头与切点 |
|---|---|---|
| 0–10 秒 | 柱旁并肩。陈在画左，手握车票。许在画右，背小包。远处广播过后，两人短暂沉默。陈请她到站报信，许答「好。」随后把视线移向画右深处的检票口。 | **镜 1，固定双人中远景。** 让观众先读到并肩的关系，再沿许的目光认出离开的方向。等她目光落定再切。 |
| 10–22 秒 | 许仍望着检票口，接完天气这句。陈扫一眼手里的票，抬头看许，说到「过年的时候……」自行停住。许这才转头。两人对视片刻，许说「你照顾好自己。」 | **镜 2，同侧固定双人中景。** 两张脸和陈握票的手都留在画内。让观众看全低头、抬眼、话停、转头的先后，留足对视，再在许说完后切。 |
| 22–30 秒 | 接两人对视。陈轻点头，说「嗯。」远处广播再次响起，许随后转身走向检票口。陈留在柱旁，目光随她离开。 | **镜 3，同侧固定双人中远景。** 给画右留出离场路线。许从右侧出画后，留一拍给原地的陈。 |

三段均为纯文本生成。独立出片后，重点看许转头前陈是否已经自行停住、许的回应是否读得出她听懂了，以及跨段的眼线、持票、服装和音色是否接得上。

## H3 提示词

**片段 1 · 10 秒 · 全场镜 1**

```text
integrated_multimodal_description: [Shot 1] Live-action realism at dusk in the sparsely occupied waiting area of a small-town railway station. A static, eye-level medium-wide two-shot frames Chen, a 35-year-old man in a charcoal jacket, on screen left beside a square pillar, and Xu, a 33-year-old woman in a muted olive coat with a small dark backpack, on screen right. They stand shoulder to shoulder, angled slightly toward the distant ticket gate in the right background. Chen holds a paper train ticket low in his right hand. A faint, unintelligible station PA announcement comes from deep in the hall, then fades. After a brief silence, Chen (S1), speaking softly in a low, even Mandarin voice, says: <d>[Chinese] 到了以后，记得给我发个消息。</d> Xu (S2), in a quiet, clear Mandarin voice, replies: <d>[Chinese] 好。</d> She shifts her gaze toward the distant ticket gate. Hold as her gaze settles there, with both still beside the pillar.

overall_soundscape: Low station room tone, a faint blur of the distant PA at the opening, and a few soft footsteps far across the hall. The PA fades before the conversation begins.

non_diegetic_music: N/A
```

**片段 2 · 12 秒 · 全场镜 2**

```text
integrated_multimodal_description: [Shot 1] Live-action realism at dusk in a sparsely occupied small-town railway station waiting area. A static, eye-level medium two-shot holds both faces and Chen's ticket hand in frame beside a square pillar. Chen, 35, wears a charcoal jacket and stands on screen left, holding a paper train ticket low in his right hand. Xu, 33, wears a muted olive coat and a small dark backpack and stands on screen right, already looking toward the distant ticket gate to the right. Chen (S1), in a soft, low, even Mandarin voice, says: <d>[Chinese] 那边冬天挺冷的。</d> Still looking toward the gate, Xu (S2), in a quiet, clear Mandarin voice, replies: <d>[Chinese] 我知道。</d> Chen lowers his eyes briefly to the ticket, then lifts them to Xu and begins: <d>[Chinese] 过年的时候……</d> His voice trails off and he closes his mouth. The camera holds. Only after his voice has stopped does Xu turn her head to meet his eyes. Give them a brief silence in eye contact. Xu says quietly: <d>[Chinese] 你照顾好自己。</d> End with both still facing each other and the ticket still low in Chen's hand.

overall_soundscape: Low, steady station room tone under the exchange and through the pause. A faint coat rustle accompanies Xu's turn.

non_diegetic_music: N/A
```

**片段 3 · 8 秒 · 全场镜 3**

```text
integrated_multimodal_description: [Shot 1] Live-action realism at dusk in a sparsely occupied small-town railway station waiting area. A static, eye-level medium-wide two-shot opens on Chen and Xu already looking at each other beside a square pillar. Chen, 35, in a charcoal jacket, stands on screen left with a paper train ticket held low in his right hand. Xu, 33, in a muted olive coat and a small dark backpack, stands on screen right. Leave open floor to the right leading toward the distant ticket gate. Chen gives Xu a small nod and answers in a soft, low Mandarin voice (S1): <d>[Chinese] 嗯。</d> After his reply ends, a faint, unintelligible station PA announcement comes from deep in the hall. After it begins, Xu turns toward the ticket gate and walks away at an unhurried pace, exiting frame right along the aisle. Chen follows her with his eyes, his feet planted and his mouth closed, the ticket still in his hand. Hold on him beside the pillar for the final beat.

overall_soundscape: Low station room tone continues. The distant PA rises after Chen's reply, then Xu's footsteps recede toward the gate.

non_diegetic_music: N/A
```