# WAR-164 · N4b1 — 默认创作投影与按需技术详情

2026-11-28 · scoped PASS / Ready for N4b2。Eric DCR kshell，隔离工作树 war-164-p05-20261128，当前ChatGPT直接实施。N4b尚未整体收口；不修改生产、不提交、不部署、无真实GPU/H3/Codex推理。

## 实现
- 统一14工具目录保持不变。canvas_read_objects、director_objects、director_professional 增可选 detail=creative|technical；默认creative，仅相应查询结果投影，原专业HTTP与持久权威内容不变。已知Plan、Shot、Segment、专业证据合同的投影保留创作字段、数值关系与版本；原始内容由detail=technical按需精确读回。原Plan编辑必须获取精确技术版，而不是用投影反向构造冻结数据。workflow_digest 明确要求 technical。自由文本/未知Entity内容不做通用哈希字符串替换，避免误删用户创作信息；实际例外只在已知 source:BLOCKING/source:ASSETS 的证据说明文字中以[digest]替换技术摘要，完整原文仍在技术版。普通Graph仅对mediaFile省去SHA，保留尺寸/MIME/bytes与links；不改变其他任意用户内容。
- Execution snapshot: Process/Task/Attempt明确投影，保留整数身份、状态、目标/父版本、任务参数创作内容、冻结输入/依赖及关键执行模式；不返回重复request_json、receipt_json、完整摘要与外部执行身份。新增现有权威store/runtime只读taskRelations，确保未执行任务也可读真实输入与固定依赖，不新建表或写权威。Attempt投影检查冻结原文SHA及task/attempt归属；此检查不替代实际执行验证。Segment保留完整prompt、dialogue、expectedMedia、compiled plan/units/references及camera evidence，省去引擎重复workflow原文件/校验字段。CameraPair保留镜头与焦距，技术证据可按需读取。
- 投影适用于显式工具返回；实际已验证下列五项，其他专业操作如Take/SceneMap/manifest/revision_state的投影接线存在，但未全部正向真实样本复验；不宣称所有默认输出均零SHA。运行时本机路由token仍由现有接口传递；Agent普通turn初始scope包含长namespace/client/connection等，真实compiler任务prompt仍待N4b2，不能混称已完成。

## 实验与度量
复用N2c-2c2冻结66文件 compiler-copy，沿已验fixture脚本只在新实验副本适配root与Registry5 schema，保留原身份及domain数据；未再次执行camera/compiler/模型。r1 9/10，发现Plan的BLOCKING/ASSETS说明内嵌SHA，定向修复后r2实际Chrome/HTTP/stdio MCP 25/25，28678ms。相同样本相同范围UTF-8 compact JSON，含返回envelope字段（不含HTTP头/MCP外包装）：

| 查询 | 原始技术字节 | 默认创作字节 | SHA次数前→后 |
|---|---:|---:|---:|
| execution snapshot | 12945 | 5890 | 57→0 |
| Director Plan V4 | 9473 | 8367 | 16→0 |
| Segment V7 | 34430 | 9187 | 66→0 |
| CameraPair | 1214 | 114 | 13→0 |
| Canvas media | 783 | 707 | 1→0 |
| 合计 | 58845 | 24265 | 153→0 |

样本减少58.77%，非真实模型token。实际SC1/V4、S5/S9、A1/A3/A7、SEG1/V7：状态/目标/父版本、固定A1/A3依赖和S9/V5输入保持，Plan所有intents/beats/actions/state/blockings/shots逐项一致，故事原文及素材角色保留，Segment prompt/dialogue/媒体参数/参考角色保持，A7原始技术SHA精确一致，CameraPair焦距44mm保留；任意Entity含64字符hex文本原样保留。实际新上传PNG经浏览器产生N1/F1，creative省去媒体摘要而技术版匹配真实字节SHA；无二进制进入工具JSON。HTTP/MCP投影一致、无效detail/错误版本/过期目标拒绝。协议78/78，Agent build通过；两个隔离副本SQLite 8/8 integrity/FK；4164前序路径中4159未改一致，5修改前版SHA一致，2新增，7路径补丁重建/反向检查通过。原I4c4045/4045、稳定前序4647/4647，已知历史空WAL缺失单列，无新增差异。测试凭据清理。

## 冻结入口
证据根 ~/.local/share/canvas-lab-validation/WAR-164/N4b1/
- N4b1-source.patch SHA256 0caf59ead5d460675e62b57a8d57d4027cae4643a1bf3961b8330b4745633df0
- source-manifest.json SHA256 9243e97a3d3b8ffc76c1bc56022b70740b882a049cf696691723bb79f1e58de8
- evidence-manifest.json 39文件 SHA256 6cbfbaa264e5f12c5efac4e599a289ec9bb912a81780c12ba0015eeb08daf683
- live-r2/comparison.json、evidence.json、editor.png、protocol.json、sqlite-check.json、protection-recheck.json；保留首轮失败证据。

## 下一步
N4b2：精简实际会话turn上下文、内部路由和Codex compiler任务prompt；以短C/ST/T/A引用替换默认路由噪音，同时仍从当前显式绑定验证实际目标、CAS和冻结请求。优先复用正式registry/transport，保持技术命令显式取证；旧冻结Codex context/prompt及回执不能被新算法重算破坏，必要时明确版本契约。受控实际prompt参数与相同冻结内容量化，重点核查未实证的投影边界（不重复专业执行、不调用真实模型）。之后N4c短ID展示复制及N3a105调用点核查；N5真实新故事闭环和量化；N6独立复核及用户批准切换。WAR-164 In Progress，WAR-159暂停。
