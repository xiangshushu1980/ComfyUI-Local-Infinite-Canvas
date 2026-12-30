# 008-LC1 · Qwen Layout-Control Mini Test

**Status: A/B/C/D real outputs published to Canvas; awaiting user visual review.**
Belongs to WAR-96 experiment 008 (not a new experiment number).

## What was controlled
The exact same frozen original text prompt, seed 96111908, steps 8, 1024x576 and Qwen Image 2.1 Turbo INT8 were used across all four.
A: zero refs (existing 008).
B: two style-heavy CPU proxy images (existing 008).
C: one abstract topdown position/direction anchor image (new).
D: the C anchor image plus sparse perspective scaffolding (new).
The original prompt still describes a 2.35m table, wood and metal, and room viewpoint. No extra layout-use textual instruction was added for C/D; this isolates reference modality rather than proving maximum freedom.

## Immutable actual ComfyUI results
| variant | refs | wall clock ms | PNG sha256 | ComfyUI prompt id |
| --- | ---: | ---: | --- | --- |
| A | 0 | 15051 | da0017d3e5346ad71571821f6377027510ab797f38069a19b76449e20620ff37 | 3a3e6d6e-e9e4-496a-bac4-eb3b1c1851a6 |
| B | 2 | 9154 | 7117f519f709c8fa1f4092dc5a7130dd212c9aa607622dabc7d40bc812f2973d | 3d622b50-6f13-4176-b08f-85ea185f5f85 |
| C | 1 | 35719 | 3b2e2d0528e8f352f287b2ff999b7b889bb485cf75cde4872ff6f3488ddf4b4f | 8c8919df-8f08-4787-a135-93b37a57bd15 |
| D | 2 | 7318 | 471f58b2cd1a05a3c8b228a98c7833d137d1358d37e6db0de4f78c2559342a3c | bb53fce7-d719-49a7-8359-8b9a4cda9ce6 |

All four full-resolution outputs and workflows are in the four qwen_{variant}_run_01 directories. Qwen C/D both acquired and released genuine Hive GPU leases; no queued jobs remain.
GPU-only inference time is unknown. Different wall times cannot be treated as reference-complexity benchmarks.

## Source references and actual contact sheet
Final C control: C-anchor-only-topdown.png; final D additional control: D-minimal-view-scaffold.png. Both are programmatic CPU diagrams, not DA3 measurements or generative-model images.
Original rejected v1 diagrams remain in layout-control-lc1 and were not used by Qwen.
A-B-C-D-real-Qwen-outputs-contact-sheet.png contains the actual 4 outputs at their unchanged pixel contents with labels.
Contact sheet SHA256: c8e5081a86a4d2d2e15485c9f883e442e79f146f4bd26752a8a7abc02786e519

## Single-sample visual assessment
A: realistic office style; furniture arrangement not verified at four cardinal seat anchors.
B: clear meeting room furniture but CG / cutaway / white-model styling.
C: realistic photographic style, 4 visible chairs; two are near the west side, one north and one east, so four-sided arrangement is NOT met.
D: realistic photographic style, 3 chairs clearly visible; a fourth is not verified due to absence or occlusion.
All include a central table, red mug, pen and right-side doorway, visually. Chair actual functional orientation, exact metric scale and multiview consistency NOT verified.
The weak guide improves freedom relative to B in this single sample; it has not demonstrated reliable spatial anchor compliance or superiority to no-reference A. No statistical conclusion is supported.

## Canvas evidence
Canvas project BjDW-xgNb_3E5WpH1QZj3; original A/B nodes reused unchanged.
C and D references: war96-008-lc1-c-anchor-layout and war96-008-lc1-d-view-scaffold.
C/D generated image nodes: war96-008-qwen-c and war96-008-qwen-d.
Composite comparison node: war96-008-lc1-abcd-compare (all four source nodes connected).
See canvas-qwen-C-publication.json, canvas-qwen-D-publication.json, comparison-canvas-publication.json, comparison-viewport.json and stage-events.jsonl.
Actual Canvas Agent API writes verified; browser screenshot/pixel verification remains unknown.
No additional DA3, Blender, H3 or production-code edits. No approval has been made.

## Next decision
User to judge whether C retains sufficient spatial control while preserving aesthetic flexibility. More seeds and independently relaxed prompt factors are needed for robust guidance.
