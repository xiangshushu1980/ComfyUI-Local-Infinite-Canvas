# WAR-164 · R4b 原 DirectorLayer 专业视图及 Plan 编辑（限定 PASS）

Eric 2026-11-30，实施工作树 `/home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129` HEAD 1af62f7，累计未提交。ChatGPT DCR直接实施，无Codex推理、GPU/H3、部署、提交、合并。原I4c 4280/4280保持，原target active、3000/17373/8190 HTTP200、替代service inactive。前阶段普通图/媒体/插件及MCP证据保留。

## 实现和真实验收
- 原project.tsx重新挂原DirectorLayer/CanvasNode/DirectorBlocks/活动层、原拖动与四角交互，未引入替代编辑器。原同一HTTP服务的director-snapshot/director-command受明确Canvas客户端generation及ST/C归属验证。通过实际整数Runtime读对象/父子/版本/任务/Attempt/Artifact/Take结构，短ref仅表现；原UI仍为单场次工作台，多场次不静默混合。原真实Plan与Shot内容、关系、Gate及当前修订观察由权威数据生成；无效来源失败关闭。
- 专业VW进入原IDB CAS receipt流。独立整数VW、持久数值ST和typed target.kind/id、object/frame projection及primary/copy role；主视图唯一，副本要求已有主视图，更新不能重绑定，host实际检查Story/Canvas/对象归属。非整数模式保留原布局机制。拖动/缩放/隐藏恢复不分配新ID；复制仅新增VW。只持久化布局、不将创作正文写入布局。
- UI初次打开通过单批事务创建缺少的primary，原Plan提交先reserve_edit得到CMD/V，写回实际Plan版本标识再CAS revise，hold策略；现有MCP修订在原卡片可见。复验时补齐原normalizeConnection允许Config作为source（仍拒config->config）；该项尚未独立实际DOM验收。
- R1 48/48（核心UI），R2缩放反例失败保留原日志：标题点击触发无变化布局提交。去除no-op提交，R3 53/53，实际右下角resize 350x290→410x332、CAS 8→9，VW不变，刷新保持。真实拖动、主/副本、隐藏恢复、SC1/S5/S9、2条真实父子语义连线、MCP Plan修订→原卡、原S9 UI正式修订→Runtime精确读取、全部VW保留；重复primary/错ST/rebind拒绝且revision不变。最终R3命令31.96s、退出0。Agent定向46/46、Agent/Web build/typecheck PASS，git diff --check（原CRLF口径）PASS。最终复现 `infinite-canvas/web/tests/original-director-view-live.mjs`。

## 未证、决策与下一步
当前真实UI为新隔离规划fixture C4/ST1、SC1与S5/S9，并非已冻结真实专业历史。原任务/证据/Take投影虽有映射，**未用真实专业配置及既有相机/SEG/TAKE历史实测**；不能宣称专业功能整体恢复。原Take技术评价命令及媒体读取后端有范围限制，前端媒体读取、选片/导演评价仍未接完整；原professional preparation、pause/cancel控制暂未恢复，避免越权或假成功。用户审批/实际执行与Agent权限继续隔离；真实GPU/H3不执行。原integer UI当前采用绑定后5s轮询+手动刷新，未恢复完整原事件失效机制/多标签布局并发和大历史读取性能；单场次、仅发布镜头投影是本阶段取舍。原视图定位活动任务未实际验，右下角已验，不宣称四角逐一测试。未测试正式生产启动、全量资产/生成/项目管理等前序剩余。编译有既有动态import分包提示，无构建失败。

**下一步优先复用已冻结P05专业证据/配置副本，在原DirectorLayer完成已有CPU evidence、SEG/TAKE、媒体播放、必要用户控制与专业准备验证（不重新生成）；然后正常启动接入、原产品不退化收口及用户验收。** 保持原编辑器，不重复底层矩阵。WAR-164 In Progress、WAR-159 I4d阻塞。禁止以本轮限定PASS宣布Done。

## 证据 SHA256
- `agent-build-final.log`：`fb658beed7efe2665bc34f0b772d861e7550cb1fe653f736f12c10aad96a580b`
- `agent-http-r1.log`：`2455831039865bec43b7b75c0379be6a00cafc857640960dddc893fcdab38432`
- `agent-http-r2.log`：`e2a7f01d15705d863a4b49c2de8949d681cff4bba927b6c3f4f7d486ec4938af`
- `agent-http-r3.log`：`3429dec78aa07d9d29c9dd9f91f8af299346752ca3e7dd6a18fc2ff381adac98`
- `agent-tests-final.log`：`0fffff96e26640fdad236451617514e805c7c547e01dbcaca8876f7b6e54447e`
- `browser-r1.log`：`6d478d51f3a019a582e0cce78958a57e8c37fe43407800734c5c2ed6a819e2bc`
- `browser-r2.log`：`a33db584b5af98752ee22c6b741042644ef55bceba6dbc84744bb6f8d8c9d0cb`
- `browser-r3.log`：`1e3b4a65ec0783ba4abee49c2864c84b06043faf9c9c878d6110baa532389bef`
- `director-r1.png`：`1b543ea97dc7fae29534a553b33c62e545c708de96494b27156d85d3bf532b66`
- `director-r3.png`：`60acdf52d491f5e04c92e298b3c955cde24a79db994f16ae5588db7548b7215b`
- `web-build-final.log`：`50b182f76cf1b520e974e3294192c8f45833970c6f25d93c1a7ec37edd51389f`
- `web-typecheck-final.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
