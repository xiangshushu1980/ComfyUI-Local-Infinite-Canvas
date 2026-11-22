## 《队尾》整场研究草案

以下各阶段均为候选。全场 18 秒，社区舞蹈排练，无对白。

### 剧本理解

音乐已经在播。镜墙旁的队列做同一组横移，新人慢半拍。领舞从镜中发现，在下一次换重心前轻擦鞋底。新人听见短促的吱声，在随后的换重心中跟上。新八拍开始时，领舞依旧朝前，队列已经整齐。

### Director Intent

让观众先看出半拍差，再从镜中读到领舞的发现，接着看见鞋底轻擦、听见吱声，最后才看见新人的落脚与队列同步。领舞的帮助只占一次擦地，全队的节拍始终往前走。结尾留在整列共同起拍上，让群体默契落在动作里。

采用两个能同时看见队首和队尾的关系镜。鞋底特写会让提示更醒目，也会暂时拿掉供观众判断新人何时跟上的全队节拍。

### Beat

| 场内时间 | 变化 |
|---|---|
| 0–约 11.7 秒 | 音乐与重复横移建立节拍。观众从队列的落脚对照中辨出新人慢半拍。 |
| 约 11.7–12.5 秒 | 领舞从镜中发现拍差。换重心前，领舞的空脚轻擦地面，观众先看见并听见提示，新人听到后才调整。 |
| 12.5–18 秒 | 新人的落脚和重心转移赶上全队。约 16 秒起新八拍，领舞保持朝前，整列同步起步。 |

### Blocking

候选排练节奏为 120 BPM。队列沿镜墙排开，领舞在队首，新人在队尾。每次横移都让落脚和承重可辨，新人前段晚约半拍。领舞头和肩保持朝前，只把眼睛移向镜中队尾。切镜时，领舞右脚承重、左脚贴近地面悬空，新人仍在收完晚到的右脚承重。

领舞随即用空着的左脚轻擦一次地板，发声时重心仍留在右脚。吱声后，新人缩短迟到的收步，和全队一起踩下下一次左脚换重心。新八拍保留领舞和新人同时起步的完整动作。

### Shot Plan

| 镜头 | 摄影与观众任务 |
|---|---|
| **1 · 0–12 秒** | 固定斜侧全身镜，同时纳入实景队列与镜中倒影。先用落脚对照建立拍差，末尾让领舞移向镜中队尾的眼神可读。切在发现之后、擦鞋之前。 |
| **2 · 12–18 秒** | 同侧稍低的全身镜，从同一承重状态接起。领舞鞋底在前景可辨，新人的腿脚留在后景。约 12.35 秒响起一声短吱，约 12.5 秒同拍换重心。约 16 秒保留整队新八拍的起步，领舞始终朝前。 |

文本覆盖了拍差、镜中发现、擦地声、追拍与整队起拍。生成后需核验镜中眼神是否可读、鞋声是否先于追拍，以及两段的承重姿态和音乐拍相位能否接上。

## H3 T2VA 提示词

两段分别生成 **12 秒**和 **6 秒**，按顺序硬切。两段使用相同的队列、服装和排练音乐描述，接缝沿连续节拍剪接。

**片段 1 · 12 秒**

```text
integrated_multimodal_description: [Shot 1] Live-action community dance rehearsal in a plain studio with a wall-length mirror, a light wood floor, and even overhead lighting. A static oblique full-body shot frames the entire line of six adult dancers and their reflections. The lead dancer wears a navy T-shirt, black track pants, and white sneakers at the near end of the line. The newcomer wears a muted rust T-shirt, charcoal track pants, and white sneakers at the far end. A steady instrumental rehearsal track is already playing through a room speaker, with an even 120 BPM drum-machine beat and a repeating bass figure. The dancers repeat the same side steps along the mirror wall. Their foot plants and weight transfers are easy to compare, and the newcomer consistently settles about half a beat behind the line. Near the end, the lead keeps her head and shoulders facing forward and shifts her eyes along the mirror to the newcomer's reflection, catching the late step. At the cut, the lead is weighted over her right foot with her free left sole hovering just above the floor, while the newcomer is still settling onto her right foot. The rehearsal track continues through the end.

overall_soundscape: Soft sneaker contacts repeat across the wooden floor, with the newcomer's contacts slightly trailing the others. Light fabric movement and quiet studio room tone sit underneath.

non_diegetic_music: N/A
```

**片段 2 · 6 秒**

```text
integrated_multimodal_description: [Shot 1] Live-action community dance rehearsal in a plain studio with a wall-length mirror, a light wood floor, and even overhead lighting. A static, slightly lower oblique full-body shot from the same side of the line keeps all six dancers visible, with the lead's shoes in the near foreground and the newcomer's feet clear at the far end. The lead wears a navy T-shirt, black track pants, and white sneakers. She faces forward with her weight over her right foot and her free left sole just above the floor. The newcomer, in a muted rust T-shirt, charcoal track pants, and white sneakers, is still settling onto her right foot. The same instrumental rehearsal track is in progress through the room speaker, with an even 120 BPM drum-machine beat and a repeating bass figure. About 0.35 seconds into the clip, the lead lightly brushes her left sole against the floor once while her weight stays on her right foot. The sole makes one brief, distinct squeak between beats. After the squeak, the newcomer shortens the end of her late step and, about half a second into the clip, plants her left foot and transfers weight with the rest of the line. Their side steps continue in sync. About four seconds into the clip, a new eight-count begins and all six dancers take its first lateral step together. The lead keeps facing forward as the camera holds on the line.

overall_soundscape: A single short rubber squeak stands out over the soft footfalls and room ambience. The foot contacts come together on the following weight transfer and stay aligned through the start of the next eight-count.

non_diegetic_music: N/A
```