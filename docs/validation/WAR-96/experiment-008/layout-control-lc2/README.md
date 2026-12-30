# 008-LC2 · Pure Prompt vs Weak Layout

Nine Qwen images generated and published to existing Canvas; user review pending.

P text-only; C abstract topdown anchor; D anchor plus sparse perspective. Common prompt, seeds 96111921–23, Qwen Image 2.1 Turbo 8 steps. See request-frozen.json, stage-events.jsonl, run_* directories and P-C-D-x3-contact-sheet.png for immutable inputs, results, model histories, timestamps and SHA. The local nine-image comparison does not prove actual walkability or multiple camera consistency. GPU-only time UNKNOWN. Existing historical nodes preserved, no H3/DA3/Blender run, no production code edits.


## 视觉复核（单次、基于真实九宫格）
- P 三张均有正常摄影风格、会议桌、靠右门和可辨家具；但桌周往往显得比较拥挤，远景缺少清晰可走动的空地，部分椅子的数量和位置存在遮挡与歧义。
- C 也有自然摄影风格，相比 P 未呈现明显的稳定布局优势；同样主要呈正面桌景，部分椅子靠得较近。
- D 三张均使用偏斜俯视/斜侧构图，门、桌、座位、地板的关系更容易审阅；相对 P/C 在这三个样本中可见的通行空间更开阔，摄影真实感也保留。但这种较高镜头角度可能不符合所有导演镜头需求。
- 以上是有限的画面观测，不构成真实碰撞、门洞清空尺度、镜头多机位或几何重建的客观 PASS。没有逐像素自动检测座位个数，因此不对“四椅完全正确”作硬断言。
- 不应据此认定 D 在统计上最优：3 个 seed、单一场景不足以证明稳定性；P 仍是零参考成本的可用候选。

## 实测生成耗时（墙钟 ms，包含流程开销而非 GPU-only）
| seed | P | C | D |
| --- | ---: | ---: | ---: |
| 96111921 | 26065 | 8520 | 7142 |
| 96111922 | 3461 | 5092 | 7293 |
| 96111923 | 3064 | 5098 | 7573 |

原始每次时间和 SHA 见 stage-events.jsonl、run_* 结果；同 seed 仅比较参考输入变化。
