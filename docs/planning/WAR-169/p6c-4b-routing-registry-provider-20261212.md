# WAR-169 · P6c-C4b · 通用模型路由基础模块（2026-12-12）
状态：C4b PASS（隔离模块/真实SDK模拟协议）；下一 C4c 现行会话绑定与执行门接线。不合main、不启用真实执行。

## 固定输入和改动
输入C3 main d7213856e2c629769d042c7d01cc6cd39e2137f4，C4候选 cffca16edf83931e606a6d58baee1a9b69df4a26，tree 8f030f1f760e988b1142f591604a40f28502f974，10个新增文件637行（5生产模块、5测试），两树clean。C4a来源manifest 62/62。仅从4040b3f固定9份模块/测试blob按SHA提取并适配C3现有StrataResourceStatus，新增真实SDK模拟测试。未修改任何现行业务、host、UI、资源门、依赖、配置；不引入旧正式任务绑定或专业实验。最初来源回归15通过/5失败；5个组合反例真实复现后修复，raw logs保留。
- registry：ChatGPT现行Luna/Terra Medium默认；显式不匹配无fallback，Strata仅Script/Entity交互、8083精确127.0.0.1 origin、512K XHigh、文本能力，8082禁用。重复channel/group/model（含跨capability同名）及显式本地profile漂移拒绝；无URL凭据/query/hash、仅HTTP(S)回环；禁止将ChatGPT名映射到Strata保留端口。保留现行ChatGPT合法loopback地址/路径，不擅自升级模型。旧vision=false是角色能力上限，实际images=true不作为配置错误。
- provider：现AI SDK Responses适配，保留SIWC headers/Medium、store=false，Strata不发送SIWC headers；实际请求固定选中endpoint、redirect:error、无provider fallback。SDK caller必须maxRetries:0（现DirectorTextRuns已有）。Strata实际wire校验model、effort、store、完整input、拒绝previous_response_id/conversation及已知多模态/远程item reference；不改变真实模型profile。空本地key只用SDK占位字符串；已配置key仅发精确端点。
- candidates：执行身份独立健康和密钥、无baseURL/凭据外泄。仅已知健康端点探针；缺凭据/非法地址/模型或context/显式effort漂移、image_generation=true拒绝；loaded需自有resident lease事实才ready，busy/faulted明确busy。可信host本地status回调缺失或异常不admit；回调异常不隐藏ChatGPT候选。admitted是策略接线存在/可观测，不是资源租约或执行授权，真正准入仍C2/C3 gate；未接任何生产host。健康未返回的effort/其他配置不能推断实际已验证，须C4c真实运行契约校验，不签发激活。
- SSE：UTF8碎片/双表示逐item去重，工具/正文/usage保留，缺终态、裸DONE、DONE后事件、冲突终态及传输错误fail closed；明确failed/incomplete原样交SDK，C4c需正确处理SDK最终失败/不完整，不以仅有terminal当业务成功。错误码限制HTTP 400..599、Strata 401不映射订阅登录，不泄露provider body。取消传播、无重试由caller控制。

## 证据
来源15项通过、5新增反例失败（重复身份、配置漂移/协议地址、status回调异常、非法探针/凭据、DONE/冲突终态）。修复后26/26；扩展29/29，包括真实固定AI SDK模拟请求/推理去重/usage/Medium SIWC headers、提前DONE、两步工具完整回放、图像输入/previousResponseId/effort覆盖拒绝、真实SDK 401分类、零回退零重复。最终使用SDK非deprecated file输入，定向15文件179/179、0fail/skip/cancel、10.46s；逐名原C4a21/21、来源15/15、C4b 29/29全部保留（其中新增14项）；其他既有150项通过。tsc exit2三旧诊断逐字节相同。无真实模型/GPU/PI、无服务启停、Hive写入、部署、合main/push。现场五服务及PI文件指纹前后一致（见services-delta）。当前仍继承C3累计510通过+17skip；C4b定向回归不替代C4e全量/Workbench/插件/独审，未宣称真模型/正式资源验收。
下一C4c：适配当前DirectorTextRuns会话绑定/主会话显式切换、Side/Node继承、旧记录和配置漂移拒绝、CAS/工具对/归档/停止/订阅恢复/affinity-v2；以已有激活的C2/C3 gate可信注入，不恢复旧Host自动gate、不签发激活。正式Process维持原远程路径，不扩大到Strata；独立脱敏诊断。C4d UI/status/release，C4e累计回归、Astra Medium独审及用户合并审批。
证据 evidence/p6c-4b-20261212-ojRjsv/SHA256SUMS。
