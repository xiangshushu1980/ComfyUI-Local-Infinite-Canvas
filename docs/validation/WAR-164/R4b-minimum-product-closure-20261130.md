# WAR-164 · R4b 最小产品收口（限定 PASS，Ready for 正常启动接入）

Eric / 2026-11-30；实施树 /home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129，HEAD 1af62f7 加未提交变更。用户同意前一阶段最小收口目标。ChatGPT直接实施；不改变原产品编辑器，不恢复replacement服务，不提交/合并/部署，不执行GPU/H3/Codex推理。原I4c 4280/4280、冻结专业102/102不变。

## 实现与证据
- 原专业快照默认只读记录摘要：实际typed object、版本内容（非Take）、任务、请求SHA、artifact/take历史记录；新增artifactSummary/takeSummary，不调用深层artifactObservation、takeView、Gate计算；未深验的可用/适用/可选一律不肯定，UI明确待核验，Gate待核验，历史技术评价仅历史记录。深验按钮显式请求完整原Runtime来源及Gate校验；写入/审批/实际读取媒体的原严格校验未被替换。60s低频摘要及手动刷新，非最终事件同步；完整校验仍同步阻塞Agent请求，不能视为异步执行已解决。
- R3初次专业摘要2188ms，R4 2138ms；前一轮完整首次UI 84373ms（不同读取深度，不是同一操作的提速）。R4手动完整核验41651ms，真实CPU A1、A3 44mm及模拟A8不可用/不可选仍正确。原ProfessionalPreparation允许选择记录的同版本相机证据，实际配对严格核验；新authority观察令先前准备结果失效。该面板完整交互未在本轮重跑。
- 原ActivityLayer暂停/继续/取消未发送，新增独立UI owner control路由，复用reserveControl/control及现有状态机；取消严格检查最新Attempt、争议、未发送，事务内再验；不向Agent工具新增权限、不取消unknown/intent/running、不自动重发。R3真实原UI暂停/继续/取消T14，数据库确认cancelled、Attempt=0；A11 unknown/cancel_requested=0保持；错误HTTP409，重复取消拒绝。R1并发库存busy，未提交取消；R2实际取消通过，错误状态码口径断言失败，R3修正409；原日志保留。刷新中禁用相关控制。多窗并发、已认领claim取消的完整浏览器专项未重跑。
- R3控件通过后，文件选择器超时（多流程专业工具栏遮挡）；保留失败日志，不宣称R3整轮PASS。原toolbar增加限高及滚动，R4真实鼠标命中，原文件选择器上传既有WAR-159 R2 MP4，标题 Historical reference - Wait R2 - not a new Take.mp4；1454132 bytes，SHA256 36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb。普通N/F/M/IT原CAS，真实浏览器播放时间推进、1024x576解码，刷新后可解码及SHA保持，Take artifact数未变。不是新Take、不是正式选片，播放仅验证浏览器实际解码，未做声音主观审听。
- R4针对媒体/摘要/深验实际Chromium+HTTP/SSE 13/13 PASS；R3控制项PASS且DB独立回读，未累加重叠测试。Agent46/46、Agent/Web build/typecheck、git diff --check PASS，R3/R4 SQLite quick_check+FK共8库PASS。原canvas-lab.target active，p05 inactive，3000/17373/8190 HTTP200。旧正式数据/原始证据不动。
- 实验副本使用既有隔离夹具方法，独立R1-R4，N2c-2c3源102文件校验，V2→V5仅实验registry扩展及root metadata重绑，绝非生产迁移；不改原回执。实际控制副本和参考播放副本独立；R4测试profile /tmp/war164-original-id-wKm15z，端口临时、已停止，不为该隔离profile冒称正式用户画布。复现脚本 infinite-canvas/web/tests/original-product-closure-live.mjs（控制R3）和 original-product-reference-live.mjs（R4）；证据本实施树 docs/validation/WAR-164/r4b-minimum-product-evidence/。

## 决策与剩余
限定完成用户认可的最小收口：历史视频走普通参考，摘要与完整核验区分，恢复必要用户控制。不为旧复制后的模拟Take放宽终态绝对路径，不改历史事实。当前用户操作仍为隔离测试；实际真实Take正向播放/独立reviewer正式选择未在本轮验收，旧模拟A8不能充当可选成果。正常生产入口 src/index.ts 仍未装配可信IntegerDirectorRuntime（原启动仍startHttpServer()），原系统服务保持不动。正式接入需复用原服务入口/可信配置及明确新Workspace，不冒认原UUID数据、不复用replacement发布回执；检查原项目管理、资产/生成等保留的功能限制及必要调用方，不用另一套UI/服务。下一步只做原正常启动接入和集中原产品不退化验收，明确未证与用户日常Chrome验收，随后收口WAR-164→WAR-159 I4d。WAR-164仍In Progress，不提前Done。
## 证据 SHA256
- `agent-build-final.log`：`fb658beed7efe2665bc34f0b772d861e7550cb1fe653f736f12c10aad96a580b`
- `agent-http-r1.log`：`f7d49a039dd129a2b972a872ff751301ea7de9a7ee48c13dea50501a9f4003f5`
- `agent-http-r2.log`：`e011b28ac5f0efd30c4728d43cbd8e7c24596173d65e2d54c8f9d46683a34147`
- `agent-http-r4.log`：`cbbb700be3a30ffe78ef88a556ba6991c98ba1e8cdaaf107357ab4007eec95fb`
- `agent-tests-final.log`：`464dcd3885fec457f9a020b86d86295689bb5c89c3301e58a7d9b152cdcf53a2`
- `browser-r1.log`：`fdd5eadc56abac732226e31570bb0fc09ddd41f141c99a30c9a8a4efe9a34644`
- `browser-r2.log`：`bad018518d5c4aa973d5a8698e3665fa728549cf8d3d6c902c976ace18fe4ffe`
- `browser-r3.log`：`f083a22395c8c777db62494504d8bb9bb427610203a9bcb46a6b996df3b719e8`
- `browser-r4.log`：`ac27805c7806bad239c6075f0280398af794fdac04ddb8f677182bcf3d4e7f16`
- `clone-fixture-r2.py`：`d61737771e1c22849afb3da7a27dd7340c9fef51ff0b60515bcc12bdaa41e2bb`
- `clone-fixture-r3.py`：`7647104c16f55db657383f7ffef734acb41b0e2a636b6a81510c4853e2f8a556`
- `clone-fixture-r4.py`：`8281ac236403205ccf5be12b77b20fdb17f185a3f859bfa0535d3bdcc7247e81`
- `clone-fixture.py`：`f3d61744148537aa79c121a7ee9926cf67889306fb4f8c8aa984b46b35b0f512`
- `clone-r2.json`：`adc5727b37f0d2c4ef44914a93e75b6f6932c9082e368280c1574758f9f77e44`
- `clone-r3.json`：`d6049b1ecd8b5d670b07424feeace0633fcd71d8990933e937c7573eecc14370`
- `clone-r4.json`：`650d8cf7f4b3a2c1217e67ffead5cce16b6b62d7641222c693b55c6db5180e31`
- `clone.json`：`16bf3213ac2ce8098f51fbf9d96c7433caf439c95e7539514a6db61ef8926640`
- `extend-fixture-r2.log`：`adc2e07945e78a912097a89b7c874803028ad68bdc7b2ec14cde794bb7c0929d`
- `extend-fixture-r2.mjs`：`fb0a33465e5cbf58906ee9875460ad5c1678d52c9b8a29b3cd4d1b01fdc429dc`
- `extend-fixture-r3.log`：`adc2e07945e78a912097a89b7c874803028ad68bdc7b2ec14cde794bb7c0929d`
- `extend-fixture-r3.mjs`：`cb290bc832ddd551915e4892f523b60060a8dc4a5ac5c64cd26e60abafd9597f`
- `extend-fixture-r4.log`：`adc2e07945e78a912097a89b7c874803028ad68bdc7b2ec14cde794bb7c0929d`
- `extend-fixture-r4.mjs`：`417e76d756f8093e1c65b3a59e543f58f53b55455c64cdb04dd8625d3cebb013`
- `extend-fixture.log`：`adc2e07945e78a912097a89b7c874803028ad68bdc7b2ec14cde794bb7c0929d`
- `extend-fixture.mjs`：`6654d66b2be40b47f9f86389bf375a89776ac949acb86d62d0e96e08be7a6dfa`
- `product-r4.png`：`debe89105c1d2561cca9755fb9c0ca0470879ae5ca8e0a87232e2f12ea2df635`
- `protection-final.json`：`05a6475b0130592605823de9b0808e1859573b8cf9f0ea3c86ec0fed1feca18a`
- `read-fixture-r2.mjs`：`d7dc34a70f34d934246fd0b3b07e5e249c4c8205f8f42b2305c25a9f3e00fdfd`
- `read-fixture-r3.mjs`：`ffd03b607b6f56b44716995cbd705d7d8ffac135263a9af2ecde793439911961`
- `read-fixture-r4.mjs`：`998323521f57aa26d9d8131313590096afb45594c0f649b04577649d8de073f0`
- `read-fixture.mjs`：`8414bc49301f2609029312903f47b9b445d994a24593c6428caa41d769bd342f`
- `sqlite-final.json`：`de86d03fced6b76dfe0b3dc848942b4c70dc539d49462945800ad0d48b761196`
- `web-build-final.log`：`7e819c47e75b1d3541bd59319e89a978b1cc952b5318b516e6abc014488ca07c`
- `web-typecheck-final.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
