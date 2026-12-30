# 008 · WAR-96｜会议室端到端实验

## 0. 冻结场景、CPU 参考（非生成图）
- 中央桌 / 东墙单门 / 四椅朝桌 / 唯一红杯与笔 / 无人物
- 假设房间 5.5 × 4.2 × 2.8 m；北↑、东→；米数为候选非测量真值
- Qwen A/B 固定同一 prompt + seed 96111908；1024×576 / 8 steps
- B 真正使用两张 CPU 参考：主透视 ffb61cf8392b… / 俯视 0c456cc43bbf…
- CPU 参考构造 2026-11-19T08:08:16.310552+00:00 → 2026-11-19T08:08:16.377907+00:00；67ms；PASS
- 主 Markdown 类型与更新 API 已证实；浏览器像素及完整内容保真 UNKNOWN

## Qwen A+B 原始完全相同提示词
```text
ONE single realistic cinematic interior photograph, empty contemporary SMALL MEETING ROOM, NO PEOPLE. Camera at southwest corner eye height 1.6 m looking northeast, showing NORTH/back wall and EAST/right wall in a believable 16:9 wide-angle human-eye view. The room has ONE centrally positioned rectangular long conference table with realistic wood and metal materials, approximately 2.35 m long, 1 m wide, normal 0.76 m height. Exactly FOUR independent modern meeting chairs: one WEST/left of table, one EAST/right, one NORTH/far side, one SOUTH/near side; EVERY chair is turned INWARD and faces the TABLE, with the chair BACKREST on the OUTER/FAR SIDE away from the table. An OPEN single doorway is on the EAST/right wall, NOT on the back/north wall, and the walkable floor to it is clear. On the tabletop put EXACTLY ONE visibly RED CERAMIC COFFEE MUG near the right half, and EXACTLY ONE thin PEN near the left half, both separate, clearly recognizable and correctly scaled; NO additional cups or pens. Warm natural daylight, harmonious realistic furniture proportions, contemporary tasteful office decor with uncluttered walls, precise perspective, clear floor and readable table/chair silhouettes, realistic photography rather than CGI. Honor spatial relationships and furniture facing directions above. No second table, no duplicate door, no reversed chairs, no people, no text, labels, CAD drawing, wireframe, floorplan inset, collage, fish-eye, extra mug or pen.
```

## 1. Qwen A/B：待执行
## 2. DA3：待执行
## 3. Blender 共享多视 + 修订：待执行
## 4. 人工审核：未批准

## 1A · Qwen A 实际生成
- 状态 **SUCCESS**；统一提示词/seed：96111908
- 输入参考图 0（纯文本）
- 开始 2026-11-19T08:24:27.046719+00:00；结束 2026-11-19T08:24:40.827590+00:00
- 本阶段总耗时 15051 ms；纯 GPU 推理时间 UNKNOWN
- ComfyUI prompt ID 3a3e6d6e-e9e4-496a-bac4-eb3b1c1851a6
- PNG SHA da0017d3e5346ad71571821f6377027510ab797f38069a19b76449e20620ff37；独立视觉审阅未完成

## 1B · Qwen B 实际生成
- 状态 **SUCCESS**；统一提示词/seed：96111908
- 输入参考图 2（主透视及俯视）
- 开始 2026-11-19T08:27:45.430561+00:00；结束 2026-11-19T08:27:54.584934+00:00
- 本阶段总耗时 9154 ms；纯 GPU 推理时间 UNKNOWN
- ComfyUI prompt ID 3d622b50-6f13-4176-b08f-85ea185f5f85
- PNG SHA 7117f519f709c8fa1f4092dc5a7130dd212c9aa607622dabc7d40bc812f2973d；独立视觉审阅未完成

## 2 · DA3 Base / Qwen B
- 状态 **SUCCESS**；输入 Qwen B sha 7117f519f709c8fa1f…
- 开始 2026-11-19T08:31:01.879956+00:00；结束 2026-11-19T08:31:07.735893+00:00；总时长 5856ms
- 真实 depth / confidence / 单视角 GLB 已冻结；GLB sha f816123897de0d481c6fe8e4d323b2d9b7d0c2a654d8f09e2e8e91272404aef7
- 观察：大块墙/地/桌/四椅/门有可见深度，小红杯与笔缺少可靠独立几何；俯视形变留 Blender 审核
- 限制：未恢复可用的绝对尺度、背面、唯一小件实例；纯 GPU 推理 UNKNOWN

## 008-LC1 · Qwen 弱布局控制图（等待审阅）
- 本阶段仅制作/发布两张 CPU 程序输入图；Qwen C/D 尚未运行，没有 GPU 消耗。
- **强控制**：东墙单门、中央会议桌区、四个椅位、朝向、通道意图。
- **弱控制**：家具精确尺寸、相对间距、镜头角度；仅为功能占位锚点。
- **Qwen 自由**：家具具体轮廓、款式、材料、颜色、装修、灯光、真实摄影表现。
- 杯子和笔只在文字提示词中，不在参考图中画形状。
- **C**：纯俯视锚点图（圆圈=座位，箭头=朝向，虚线区域=桌子大致位置，不是桌子外形）。
- **D**：复用 C 图，追加极简视角关系图，无任何家具立体模型。
- 参考图基于冻结的场景布局假设，而非 DA3 测得的米制数据。
- CPU 绘制：2026-11-19T09:42:21.995586+00:00 → 2026-11-19T09:42:22.137113+00:00；142ms。
- C 图片 SHA256：91293a4b36a6dc49cef7831a3d63fbc5db6a2fa8e3cb2200113eae5673f0797f
- D 图片 SHA256：b9bb4c823d022873796733e9ab30f94984d67ce6353d6bf9f0b07368ca78d043
- 结论：输入候选已制作；**尚未验证实际 Qwen 控制效果**。需要用户审阅后运行。

## 1C · Qwen C 实际生成
- 状态 **SUCCESS**；统一提示词/seed：96111908
- 输入参考图 1（仅抽象俯视锚点）
- 开始 2026-11-19T10:36:02.020305+00:00；结束 2026-11-19T10:36:37.739005+00:00
- 本阶段总耗时 35719 ms；纯 GPU 推理时间 UNKNOWN
- ComfyUI prompt ID 8c8919df-8f08-4787-a135-93b37a57bd15
- PNG SHA 3b2e2d0528e8f352f287b2ff999b7b889bb485cf75cde4872ff6f3488ddf4b4f；独立视觉审阅未完成

## 1D · Qwen D 实际生成
- 状态 **SUCCESS**；统一提示词/seed：96111908
- 输入参考图 2（抽象俯视锚点 + 稀疏视角图）
- 开始 2026-11-19T10:36:53.652554+00:00；结束 2026-11-19T10:37:00.970810+00:00
- 本阶段总耗时 7318 ms；纯 GPU 推理时间 UNKNOWN
- ComfyUI prompt ID bb53fce7-d719-49a7-8359-8b9a4cda9ce6
- PNG SHA 471f58b2cd1a05a3c8b228a98c7833d137d1358d37e6db0de4f78c2559342a3c；独立视觉审阅未完成

## 008-LC1｜Qwen A/B/C/D 四组对照（实际生成）
- **A/B** 是 008 原有结果；**C/D** 是本轮 Qwen 真实新增结果；四组原始图片均有独立节点与冻结 PNG。
- 四组相同原始 prompt、seed 96111908、8 steps、1024×576；**唯一变化是参考图**：A 无图，B 白模+俯视，C 抽象俯视，D 抽象俯视+极简视角线。
- C：SUCCESS；起点 2026-11-19T10:36:02.020305+00:00；终点 2026-11-19T10:36:37.739005+00:00；阶段耗时 35719 ms；PNG SHA256 3b2e2d0528e8f352f287b2ff999b7b889bb485cf75cde4872ff6f3488ddf4b4f。
- D：SUCCESS；起点 2026-11-19T10:36:53.652554+00:00；终点 2026-11-19T10:37:00.970810+00:00；阶段耗时 7318 ms；PNG SHA256 471f58b2cd1a05a3c8b228a98c7833d137d1358d37e6db0de4f78c2559342a3c。
- **目视单次观察**：B 有明显白模/CG 空间风格；A/C/D 更接近室内摄影。C 可见四椅，但不是严格的东西南北各一把；D 明确可见三椅，第四把无法确认。
- 四组均有中央桌、右侧开门区域、红色杯子和笔；但椅子朝向、深度尺度并未进行三维标定。
- **初步结论**：本场景 C 更值得进一步测试，但 C 未证明优于纯文本 A；D 没有显示更可靠的椅子数量。
- **实验局限**：仅每组一张；原始文字里仍规定具体米数与木/金属材质，尚未单独验证彻底放松外观限制。GPU 纯推理时间 UNKNOWN。
- 状态：**等待用户审阅四图对照**，不是正式批准；本轮未进行新 DA3/Blender/H3。

## 008-LC2 · P/C/D × 三个 seed：真实生成对照
- 目的：检查纯提示词是否足以生成比例自然、通道通畅、适合镜头与人物 Blocking 的室内。
- 三组使用相同新版工作型 Prompt、相同 seed（96111921/22/23）、Qwen Image 2.1 Turbo INT8、1024×576、8 steps。
- P 无参考，C 为抽象俯视图，D 为抽象俯视 + 极简透视线框；新的 Prompt 不限制精确米数或家具材质。
- 本轮九张 Qwen 已真实成功并保存，且全都附带 ComfyUI workflow/history、来源、SHA 和时间；GPU-only 时长 UNKNOWN。

| Seed | P 无图耗时 (ms) | C 俯视锚点 (ms) | D 双弱参考 (ms) |
| --- | ---: | ---: | ---: |
| 96111921 | 26065 | 8520 | 7142 |
| 96111922 | 3461 | 5092 | 7293 |
| 96111923 | 3064 | 5098 | 7573 |
- 9 原图对照 PNG SHA256 1c274864d89e9238e3d70e6c25ccc6e5e19bbaf7e9f1a77fac311601b6720135
- 这是单一会议室及三个 seed 的小样本；视觉判断、通道实际碰撞、Blender 一致性及导演镜头可用性均等待审阅。
- 实际输入、输出和局部对照节点均保留，用户正式批准状态为未批准；未运行新的 DA3、Blender 或 H3。
