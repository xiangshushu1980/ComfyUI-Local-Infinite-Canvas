# WAR-164 · R4b 原正常启动接入（限定 PASS；正式产品切换 NOT READY）

Eric，2026-11-30。实施树 /home/sean/projects/canvas-lab-worktrees/war-164-r4b-original-20261129，HEAD 1af62f7 + 未提交变更。原编辑器唯一产品路线；不使用 integer-project.tsx、不启动p05、不调用GPU/H3/Codex推理、不修改生产工作树或systemd单元/环境，不合并提交。

## 完成
- src/index.ts 正常入口支持 CANVAS_ORIGINAL_INTEGER_CONFIG，显式私有本地 JSON 格式 original-canvas-integer/1（根目录固定相邻 ws/backend），只在命令 init-original-integer 且两根空目录时初始化。正常启动绝不隐式初始化，非规范私有配置、旧Director环境共存拒绝；无配置保持原 legacy HTTP 入口。仅复用P05可信professional配置形状及pins，不引入replacement HTTP/web server、独立token协议或新服务。启动reconcile仅本地既有sidecar，不自动执行worker、tick、远端查询或生成。真实professional配置读取与资源门保留，未验证真实执行。
- provision-original-story 显式operator CLI，需Runtime未占用，分配ST/C并创建空SC，不虚构Plan；原项目库查询未打开ready Story并用既有bootstrap CAS初始化同C，正常进入原project.tsx。普通画布创建独立C。新增Story查询期间禁用创建、展示创建错误；R1从Story返回后创建普通画布超时（无C2、库存busy记录）；R2复测通过。已有未发布回执、旧IDB和第二authority仍fail closed。初次CLI provision未实现失败后自动补齐空SC，需明确手工恢复；不重复创建历史Story。
- 正常 source index.ts + tsx，真实HTTP/SSE/原UI/stdio MCP联合R2 15/15（22.97s），显式init/重复init拒绝、ST1/C1/SC1、原库打开同C、MCP真实创建S1/S2并提交测试Plan、原VW，普通C2及N1 Agent写入，服务及浏览器重启精确同namespace/data，旧IDB sentinel完全不变。仅原Agent /agent/codex/* UI请求在浏览器测试中本地mock，真实stdio MCP未mock，未启动实际Codex模型。隔离root /tmp/war164-original-id-Ropsqz；测试进程已结束。脚本 infinite-canvas/web/tests/original-normal-entry-live.mjs。保留R1失败记录。
- 无配置legacy正常源码入口独立烟测HTTP200、/api/canvases 200、整数路由404，未切换正式服务，未在用户正常Chrome实际验证完整回退。正常整数MCP通过cfg继承fail closed；实际Codex app-server对话未验。Agent89/89、build/typecheck/diff check PASS，原I4c4280/4280和原专业102/102不变，实际原服务3000/17373/8190 HTTP200，canvas-lab.target active，p05 inactive。
- 证据目录实施树 docs/validation/WAR-164/r4b-normal-entry-evidence/。

## 正式切换门与回滚
**NO GO，不能把15/15当作产品不退化验收。** 当前整数flag切换整个原store命名空间；旧UUID库保留但不会显示于整数项目库。旧历史实验数据不强制迁移；用户正在使用的旧资料未授权删除或覆盖。原产品可用能力仍存在实质差距：
1. 原通用生成与插件生成（含Gateway调用/回执身份）被禁用；Agent catalog仅6个有限工具，真实Director执行、正式reviewer/owner选片入口未完整接入。核心创作闭环不能依赖绕过旧写入或直接恢复legacy生成路径。
2. 项目改名、删除、ZIP导入导出及素材库插入/自由卡库、PoseAtlas、部分外观/历史undo-redo、媒体工具仍存在显式禁用或未证（原project.tsx、canvas-top-bar、canvas-side-panel、canvas-toolbar、canvas-store及index）。不是用户已经接受的产品功能删除。
3. 正常Chrome仍未验。不要将当前开发副本设为默认服务而让用户再次看到功能退化。
正式候选采用已有 canvas-lab-web.service / canvas-lab-agent.service，现行3000/17373及原canvas.localhost，Gateway 8190原样。不另建service。待产品门通过后准备新独立持久化workspace配置（不是 /tmp 测试或历史replacement DB），以同名unit定向drop-in更改working directory/ExecStart及Web VITE_ORIGINAL_CANVAS_IDENTITY=1、Agent CANVAS_ORIGINAL_INTEGER_CONFIG 指向私有文件；保留原文件及原Chrome旧V2数据，不擅自调整开机自启。切换前确认当前用户/任务空闲、备份配置、原服务健康，验证两项入口一致，先仅停止/启动受影响Web+Agent，Gateway不动；失败删除本轮新增drop-in、daemon-reload并仅重启两项恢复原工作目录，再逐项health/原库核验。这里是待执行方案，尚未安装/实际systemd回滚。
下一步应一次性针对真实主线功能恢复做集中收口，优先实际可创作、恢复原项目和素材必要操作，不再开发身份架构或重复测试；明确不属于主线的次要工具可由用户决策延后。通过后正常Chrome验收，WAR-164 Done→WAR-159 I4d。Linear保持In Progress。
## 证据 SHA256
- `agent-build-final.log`：`fb658beed7efe2665bc34f0b772d861e7550cb1fe653f736f12c10aad96a580b`
- `agent-r1.log`：`134af99a793214cacd071f9ec6578f03c6fde16eff8ea5b517bfb51f224d7a07`
- `agent-r2.log`：`f2e4d27b1e2ecadd24d1b01a449b0d6529608278587435b4699d4bd873261dbf`
- `agent-tests-final.log`：`11c3f885753f90dda3e625688a14eef3cfc014d9cbe6b4896d2143b6544e2e76`
- `browser-r1.log`：`9623721ec36e96f9788f1c42d395dfdc84203dab1379d9c2cc25b8017d59b613`
- `browser-r2.log`：`b207c5f9a913998c6efc05323e942ade4e8a150ee43dd797841fdf693767bffd`
- `browser-r2.png`：`52477ac9637f5eb102394b5c7022c56a678cb45b158b025b23752d37a0ef0a86`
- `legacy-entry-smoke.log`：`4bc8fd84678381e80cfb50b4a4fd8fe32281b162950d763f3b42586197ca4140`
- `protection-final.json`：`9b1ef2da4d0227d36fed2525627934b453bb3a7d8807f41554cfd514b027f5f4`
- `web-build-final.log`：`f097035739ff747b92eb5f83bcf95d7730cce5c2af76b34c5e67ca92f9f5cc21`
- `web-typecheck-final.log`：`01cdb6ababf6b22f996d3de8ecec72eee4ed38e617b92d304c96413dbdecb85a`
