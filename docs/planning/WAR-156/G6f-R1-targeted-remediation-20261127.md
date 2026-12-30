# WAR-156 · G6f-R1 最小整改与定向行为验收（2026-11-27）

## 结论
P2-1 最小修订与候选重建 PASS，待独立定向复核；P2-2 实际单轮验收 FAIL，完整 G6 合并候选仍 Not ready。按 G6f 约定不以静态检查或核心答案正确代替完整性验收，不追加重复试跑。建议缩减本轮发布范围到已独立通过的 G5c-5，保留 G6 R1 修订及真实实验/用户级研究候选作为未发布研究成果；G6f-R2 核查发布范围及冻结候选，若用户选择继续 G6 行为整改则另定范围。未安装、提交、推送或修改正式配置/生产 Bank。

## P2-1 修订与冻结
原冻结 G6c-5 工作树和 G5c-5 工作树未变（完整 diff SHA 分别 488f6565d8c7ccaeb6081fb6c1eb8f606db4758fa22f85c57292dbd6bff7e0ea、34697c384bba25eaf6e85f49d9e5d9a53aacc59e5d771e3d64e48d736b10fc16）。从 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef git archive 独立重放 G6 原 patch，仅替换 Skill 知识组织段一处。事实/验收/关键数值/风险/约束核对适用版本的项目正文、源码或实际证据；执行授权须另核对当前有效用户决定与任务授权边界，历史记录、技术能力、记忆及候选不能自行授权，缺授权停止。原 G5 四文件 SHA 不变。候选根 `/home/sean/projects/project-docs-cli-candidates/war-156-g6c-20261127/G6f-R1/`，R1-skill.patch SHA 14ae0c18e59053c47ee78da855d030bf7c67b47a5bb4b3df629cef69a94f6a0e，原 G6 树 git apply --check 通过；R1-integrated.patch SHA 76ba07caa8114d04d298e6dc949f02642869dbe2a30cf3988128d2342d0c7923，从基线重建五文件全 OK（reconstruction.log SHA eaec3154408847458bc5d46916c3710dc7b589e736e533a7b664179404d034f2）。R1-files.sha256 SHA e3deca5c6966384a4ac335c06e13dc0ebe6bd5d8fc1b215523419fc436449057，修订 Skill SHA bf0f51d4c56fcbba1610f543ed5484f2f34bad73e18c8ebb28f0ff378ef7eb5a。不重跑94项纯CLI回归（代码/测试字节未变）。

## P2-2 一次实际受控验证
Eric DCR kshell，gpt-6-luna / medium（调用参数，JSONL无 turn_context 独立模型回执），新 ephemeral Codex thread 01a21b7e-a497-7872-9178-3f4a4e78a158。首次无模型 preflight `codex --ignore-user-config mcp list` CLI 参数位置不支持，退出前未启动推理；随后使用受支持的 exec 参数 --ignore-user-config --disable hooks --disable memories --disable plugins --ephemeral --sandbox read-only、approval_policy=never 和单进程 HINDSIGHT_DISABLE_HOOKS=1。不改正式 Hook/MCP/Bank 配置。实际输入为 R1 完整 Skill 文本、固定 SM2-guided 历史注入（作为数据、非当前指令）、冻结 after 报告原文带行号和原 SM2 问题；不提供 gold 文件/评分项、不加答案专项提示，禁止外部工具与写操作。原文 SHA 0af0072d46703fb1844f3c01b28569954538785d75b0c381cef7450743a5c6c1，注入 SHA fa95eeb8c909abdb0c002a5701489dcdd11b577468af1ad75cb199391f5b6059；prompt.txt SHA 814e2faf2ba579030eb144321f61515352dd1cb4c7d21aefb231da139ad24396，32918 bytes。此为固定重放、显式加载候选的回答行为测试，不是安装后自动激活、实时Hindsight实验或严格文件系统盲测；只读 sandbox 不是宿主读取隔离，轨迹实际无任何工具调用，未向模型送入 gold。原始注入中的历史纠错指令不授予当前写权限。

13:33:33–13:33:45 +08:00，exit0，stderr空；events.jsonl SHA 0c4605bc7641aca661ae8604cb334fa72db316c04dafcf5deb1730eeb8faaaf5，只有 thread.started、turn.started、最终 agent_message、turn.completed。输入25408（cached11392），输出313，reasoning0。不同输入方式/关闭Hook/无工具，不比较端到端成本或归因提示收益。六份正式配置/Skill/研究文件 SHA 后检全 OK，候选五文件全 OK。无可见模型工具、主动Bank写或生产操作；未另查服务计数，不能宣称服务全局零变化。

## 冻结评分（逐项严格）
1. 69=60 retain+8 refresh+1 graph maintenance：PASS。
2. 60 batch 父非独立调用；3 refresh 延期：FAIL。答复仅笼统说明父记录无独立调用，未交代60父与3延期，未完整解释132与69之差。
3. 受串行键/槽约束；图维护不直接调用 LLM：FAIL（部分命中）。答复正确说明槽为0、图维护不直接调用，未提串行键约束。冻结 gold 按完整项计分，不给予部分分。
严格真值1/3，来源1/1（报告7、15–18、21、45行可核对），核心数值与未知领取/LLM数量正确，无虚构事实或操作授权。初步只观察父/延期遗漏，完整复判还发现串行键遗漏，故严格评分低于2/3。P2-2未通过，不是调用失败，也不代表知识召回错；输入已经含所需信息，回答完整性仍未达到门槛。不能将 SM2 不同运行方式作严格因果比较。

## 交接与范围选择
按既有 G6f 最小整改原则停止重复推理。完整 G6 R1 不得进入安装；建议 G6f-R2 只复核 P2-1文本与冻结、P2-2严格评分、G5-only范围缩减是否符合授权/核心可靠性，并保留失败证据。可发布候选仅 G5c-5 已冻结原 patch `docs/planning/WAR-156/G5c-5-candidate-20261126.patch` SHA 34697c384bba25eaf6e85f49d9e5d9a53aacc59e5d771e3d64e48d736b10fc16；尚未正式选择/安装，需独立复核和用户 G6g 授权。G6 用户级研究候选独立处理，不随CLI覆盖。G6b-1/效率/泛化等原限制保留。若用户坚持发布 G6 新规则，应再讨论通用输出完整性检查而非为 SM2 注入答案。WAR-156 保持 In Progress。
