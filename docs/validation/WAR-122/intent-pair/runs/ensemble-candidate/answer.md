# 《队尾》｜18 秒导演研究草案

**剧本理解。** 音乐已经在走，一列舞者做同一组横移，只有队尾的新人慢半拍。领舞从镜中发现，赶在下一次换重心前用鞋底擦出一声短响。新人借这一声踩回拍点。下一个八拍开始时，队列已经齐了，领舞始终朝前。

**Director Intent。** 让观众先从镜里的眼神读出领舞发现了掉拍，再从鞋底的短擦看出领舞在给提示，最后从新人踩准下一拍确认提示奏效。观众比新人先知道吱声从何而来，新人的注意始终留在自己的脚步上。提示发生在一镜之内，让领舞的动作、新人的迟半拍和接下来的同步共享同一条节拍。单切鞋底会让声源更醒目，也会暂时拿走观众用来比较两人节奏的画面。

### Beat 与 Blocking

| 时间 | 观众判断怎样变化 | 可演动作 |
|---|---|---|
| 0–6 秒 | 先认出队列的共同节拍，再看出队尾反复慢半拍。 | 舞者沿镜墙排成一列，做左右横移。队尾每次把重心落下去都晚半拍，动作幅度与大家接近。 |
| 6–10.5 秒 | 镜中一瞥让观众知道领舞发现了。鞋底短响让观众辨出领舞给了提示，尚待看新人能否接住。 | 领舞保持头朝前，眼睛经镜面扫到队尾，随即收回。约 10.25 秒，左腿承重，空着的右脚鞋底轻擦地板一次。新人仍在收上一步，听到短响便缩短收脚。 |
| 10.5–12 秒 | 新人在共同拍点落下重心，提示的作用变得可见。 | 第七拍，新人与全队同时向右落重心。第八拍一起收左脚，重心留在右腿。 |
| 12–18 秒 | 新八拍第一拍就齐，接下来的横移让默契成立。 | 全队一起向左起步，继续原有舞步。领舞朝前，新人保持同拍。 |

### Shot Plan

| 全场镜号 | 构图与声音 |
|---|---|
| 1 · 0–6 秒 | 固定斜侧全景，领舞近、队尾远，所有人的脚都可比较。画面一开始就有正在播放的排练音乐，给观众两次以上辨认半拍差的机会。 |
| 2 · 6–12 秒 | 同侧切近，领舞的镜中眼睛、实景里的脚和远处队尾仍在同一画面。先给镜中一瞥留出辨认时间，再让木地板上的一声短吱引向脚下。留在这一镜，直到新人和队列一起落重心、一起收脚。 |
| 3 · 12–18 秒 | 新八拍第一拍切回同侧全景。接第八拍收脚后的状态，直接进入共同的向左一步。固定画面留满一个八拍，让观众自行比较领舞与队尾。 |

候选采用 **80 BPM** 的现场排练音乐，每个八拍 6 秒。两段以新八拍第一拍为接缝。实片需核对镜中一瞥和鞋底短响能否依次被读到，以及两次独立生成的队形、服装、脚位和音乐是否接得上。

### H3 提示词

**片段 1 · T2VA · 12 秒 · 全场镜 1–2**

```text
integrated_multimodal_description: [Shot 1] Live-action community dance rehearsal in a modest studio with a full-length mirror wall, a varnished wood floor, and a small speaker near the front end of the wall. Instrumental rehearsal music is already playing through the speaker at 80 BPM. A static oblique wide shot looks down a single file of six adult dancers facing the mirror, with the leader in a navy T-shirt nearest the camera and the newcomer in a light gray T-shirt at the far end. Keep all six dancers' feet in frame. They repeat the same step-close pattern on the beat: left and close, right and close, left and close, right and close. The newcomer shifts weight half a beat behind the others on successive side steps. [Shot 2] At 00:06.000, the camera cuts to a closer static angle from the same side of the line as the next eight-count begins. Frame the leader's reflected eyes, the leader's actual shoes, and the newcomer's feet farther down the line, all in readable focus. As the newcomer lands late again, the leader keeps their head facing forward and briefly shifts their eyes along the mirror toward the newcomer, then returns their gaze ahead. Around 00:10.250, with weight still on the left leg, the leader lightly brushes the right sole once against the wood, making one short, distinct squeak between beats. The newcomer keeps their gaze forward and closes the trailing foot a little faster. At 00:10.500, on count seven, all six shift weight onto the right foot together. On count eight they bring the left foot in together, leaving their weight on the right leg at the end of the clip.

overall_soundscape: Low studio room tone and soft shoe contacts sit beneath the steady speaker playback. One brief, dry sole squeak is audible between beats, followed by the aligned footfalls of the line.

non_diegetic_music: N/A
```

**片段 2 · T2VA · 6 秒 · 全场镜 3**

```text
integrated_multimodal_description: [Shot 1] Live-action community dance rehearsal in a modest studio with a full-length mirror wall, a varnished wood floor, and a small speaker near the front end of the wall. A static oblique wide shot looks down a single file of six adult dancers facing the mirror, with the leader in a navy T-shirt nearest the camera and the newcomer in a light gray T-shirt at the far end. All six begin with their weight on the right leg and the left foot drawn in. The 80 BPM instrumental rehearsal music is already playing through the speaker. On the opening downbeat of a fresh eight-count, all six step left and shift weight together. They complete the count in the same step-close pattern: left and close, right and close, left and close, right and close. Hold every dancer's feet in frame through the final close so the newcomer's weight shifts are visibly in time with the leader's. The leader keeps their head and eyes forward throughout.

overall_soundscape: Soft footfalls land together on the wood over low studio room tone. The speaker playback continues at a steady level through the end.

non_diegetic_music: N/A
```