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

