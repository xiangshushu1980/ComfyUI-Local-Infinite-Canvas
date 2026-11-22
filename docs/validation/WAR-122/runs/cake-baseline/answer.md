# 《谢幕》整场研究草案

各阶段均为候选。全场拟用一个 12 秒 T2VA 片段，无参考素材。

## 剧本理解与 Director Intent

观众先看到徒弟完成蛋糕，紧接着听见窗外掌声。这个时序让观众和徒弟都容易把掌声当成对他的回应。徒弟低头鞠躬时，观众的注意力从他转到滚动的樱桃，独自看见师傅挡住它，等徒弟直起身才吃掉。结尾留住徒弟朝窗外的笑，让他的开心自然成立。

掌声实际来自隔壁剧场。窗外人物始终在画外，剧场来源只作为声源设定。徒弟的鞠躬幅度小，师傅的动作顺手、安静，视线留在蛋糕这边。全场靠掌声和动作节奏推进，无配乐。

## Beat

| 时间 | 变化 |
|---|---|
| 0–2.5 秒 | 师傅举起玻璃罩，徒弟放上最后一颗樱桃并收手。观众看清蛋糕刚完成。 |
| 2.5–5 秒 | 窗外响起掌声。徒弟朝窗口抬眼，微微鞠躬，观众顺着他的反应理解掌声。 |
| 5–8 秒 | 徒弟低头的一刻，樱桃滚到盘沿。师傅用空手挡住它，等徒弟完全直起身。 |
| 8–12 秒 | 徒弟的视线仍朝窗外。师傅拈起樱桃吃掉，观众看见这一下，画面停在徒弟依然朝窗外笑的状态。 |

## Blocking

候选摆位是徒弟站在台面靠窗口的一端，师傅站在另一端。师傅一手将玻璃罩举在自己身侧，空手可以够到靠摄影机的盘沿。徒弟放好樱桃，听见掌声后望向窗口，从腰部轻轻一躬，直起后视线回到窗外。鞠躬路线避开摄影机到盘沿的观察通道。樱桃滚至盘沿时，师傅用指侧挡停，手留在原处。徒弟完全站直后，师傅才拈起樱桃送入口中，动作小，不看镜头。

## Shot Plan

一镜到底。固定中景双人镜头，从工作台斜侧略高于台面拍摄，同框保留两张脸、蛋糕和近侧盘沿。窗口方向由徒弟的转头建立，窗外始终在画外。景深保住人脸和盘沿。放樱桃时先让徒弟的手吸引视线，掌声把注意力带到他的脸上。他低头后，滚动的樱桃接过注意力。挡停处留一拍，等徒弟直起，再让师傅抬手吃掉。末尾留出看清徒弟笑容的时间。

盘沿插入镜会让樱桃更容易辨认，也会放大小意外，并可能在徒弟低头后被读成他的视线。候选采用同框。生成后需确认樱桃滚动与挡停可辨、弯腰过程没有挡住盘沿，以及入口确实发生在徒弟完全直起之后。

## H3 提示词 · T2VA · 12 秒

```text
integrated_multimodal_description: [Shot 1] Live-action, a static medium two-shot in a restaurant kitchen at the service pass, viewed diagonally from just above the counter. Both faces, the cake, and the near rim of its plate remain in clear view. The window is just outside the frame. In the first 2.5 seconds, the pastry chef lifts a glass dome clear of the cake and holds it at their side with one hand. The apprentice sets the final cherry on top and withdraws his hand. At 2.5 seconds, applause from the neighboring theater reaches the kitchen through the off-screen window. The apprentice looks toward the sound, smiles, and gives a small bow. At about 5 seconds, just as he lowers his head, the cherry rolls off the cake to the near rim of the plate. The chef keeps the dome raised and stops the cherry at the rim with the side of a finger on their free hand. The chef holds it there until the apprentice is fully upright at about 8 seconds. With the apprentice still looking toward the window, the chef quietly picks up the cherry with the same hand and eats it. Hold the shared frame through 12 seconds as the apprentice keeps smiling toward the window. The theater audience stays off-screen. There is no dialogue.

overall_soundscape: Low kitchen room tone sits under the action. Applause enters from outside just after the cherry is placed and remains audible through the end.

non_diegetic_music: N/A
```