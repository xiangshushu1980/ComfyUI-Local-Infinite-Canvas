# WAR-170 E1 · 《最后一封信》真实剧本首轮交付
2026-12-04。用户确认个人本地使用免令牌，继续 E1。主线 war-159-i4e-v1-20261204，HEAD 0c22def9c4ef11918021f0b2f5e4c9c789b08b65，工作树干净。以 e1-native-recovery-timeout-20261204.md、e1-native-candidate-format-20261204.md 保存的失败与整改证据为前序；不覆盖 T01–T03。
## 真实交付
画布 http://canvas.localhost/canvas/war170-e1-last-letter ，原文 S@1 SHA256 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465。正常免令牌 Process 触发 T04/T04.A1，task succeeded / attempt success / disputed=false。实际 native run b9cb9e81-1b7b-470b-9a0d-e3d77c73cce7，thread fabe8217-b0cc-4bc5-8359-a97cc0ac39f1；gpt-6-luna Medium，76576ms，31075 input + 3880 output = 34955 tokens，cacheRead=0。实际加载 SKILL.md SHA256 429bc9f2833cf107578704c8e8cc93103a036a04df42bd805dc22479a5155ec5 和 S@1。前次真实完成但格式不合格的原生回复已归档，T04 继承同一主会话，用明确字段类型模板纠正交付；未注入冻结 P2 答案，未手工拼接成果。N@1 SHA256 de0f7ef91feccafb8adcb6763b19a78f0f0ddae3f43d0f3a5b2b622c542911a3，approved=false。独立读回与原生 assistant JSON 一致，严格 Schema、原文锚点及引用校验通过。 
## 内容与画布
作品总览1、章节2、场次4（SC1 信件交付20s、SC2 候车厅拆信15s、SC3 站台读信20s、SC4 次日回到咖啡馆25s，合计80s），事件4、揭示4、缺口4、分析2。SC2 未呈现信中文字，SC3 原文条件式邀约与转身离开、未确认去向；未确认写信者身份、老地方所指、窗边对象等，事实与推断区分。事件粒度及专业分析深度仍由用户实际体验评估。
真实浏览器正常触发→N@1→画布投影7个 Markdown 节点（1总览/2章节/4场次）+2章节分组；刷新重开节点ID、位置、宽高、内容一致，原文内容保留；浏览器脚本 exit 0，Process至候选78776ms，含投影与刷新81214ms。保存 canvas-result.png、process-result.png、project-after.json/project-reopened.json、browser-result.json。
## 验收范围与接续
E1 真实模型、S@1/N 持久化、绑定回执、原文证据及首轮画布呈现限定 PASS。达到首轮人工体验停靠点，未宣称用户验收或 E1 全部 PASS；分组实际收合、@ 定位/交互、关闭对话框后的自动投影及真正分段渐进发布仍未证，实际布局与内容质量待用户体验。普通文本 host 4/4、adapter 1/1、Schema 4/4、先前投影1/1及插件构建 PASS；全 server tsc 保留既有 models.ts:153 HeadersInit 错误。本轮不再调用模型、不自动进入 E2/E3，不恢复 Gateway；无 GPU。用户不需任何额外授权。
## 证据
evidence/e1-native-schema-correction-20261204/，SHA256SUMS SHA256 8071fdd8931cc8667e8a044cf4ec83b0b41e23bf326753c1bcae1064efc32767；verified-summary.json、native-run.json、knowledge.json、knowledge-readback.json、chat-archive.json、raw-candidate.txt、source.json、status-after.json 和浏览器证据。前序两个报告分别 SHA256 8a38832e7acd1d9c76f3ad21c12d8ccdbe424a50672351fdb1abc95e25eef796、20eaaa787f7b033eb0825e6c5b10ec3c0aaf2f310dc25bac4b72237459e9ac05。
