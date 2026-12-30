# WAR-170 E1 · Luna 真实完成与候选格式整改
承接 e1-native-recovery-timeout-20261204.md。
## T03.A1 真模型结果
300s 整轮时限下通过正常免令牌画布 Process 再次执行。原生 gpt-6-luna Medium run 09694773-c099-4bf7-b5c1-1420cd3acd9d，专业主会话 fabe8217-b0cc-4bc5-8359-a97cc0ac39f1，134815ms，input 3472/output 7214/total 10686 tokens，cacheRead=0。真实调用读取 Script SKILL.md SHA256 429bc9f2833cf107578704c8e8cc93103a036a04df42bd805dc22479a5155ec5 和 S@1 SHA256 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465。原生 run completed，助手原文 11280 字符已正常归档（chat-archive.json、raw-candidate.txt）。Coordinator T03.A1 failed / invalid_script_candidate，disputed=false，N=null。真实模型完成不等于业务交付完成。
诊断：JSON.parse 在 3154 字符处因根对象提前闭合报错；试验仅移除一处额外闭合仍有另一格式错误。overall 五个应为字符串的字段实际变成 kind/text/evidence 对象；scene 的若干文本字段同样有对象形式。没有手工修复/入库、不伪造 PASS。
## 格式整改
主线 0c22def9c4ef11918021f0b2f5e4c9c789b08b65。只修改 scriptAnalysisPrompt：给出明确 JSON 字段/类型模板（无冻结答案），强调字符串字段不接受对象，分类信息可在文本中标注，依据只放规定位置，避免冗长重复。复用上一轮已归档模型草稿纠正格式，仍强制原文/Skill 读取及既有业务校验。既有 Schema 4/4 PASS，不放宽证据或批准检查。相关聚合 Web 服务重启后 health ok，Gateway inactive；未改模型渠道，不运行 GPU。T04 修复验收另留证据，不覆盖 T03。
## 证据
evidence/e1-native-recovery-long-20261204/，SHA256SUMS、native-run.json、chat-archive.json、raw-candidate.txt、status-after.json、browser.log、schema-regression.log、health-schema-fix.json。
