# WAR-156 · G6a-2c Eric 独立 Hindsight 实验实例无推理环境验收（2026-11-26）

## 授权与状态
用户明确授权在 Eric 部署独立实例并完成无模型推理环境验收，不修改生产服务。G6a-2b 方案：同目录 G6a-2b-test-environment-and-execution-20261126.md（SHA256 5328851845b6ce1401aea69ffcbf6d03a8df465c8c133cf7baa5ba14bd54fb7e）。本阶段仅实验基础设施，未创建 Bank、摄取文档、调用 Recall/Reflect/模型、使用 GPU 或接入 Provider 凭据。生产配置、服务、Bank、Ledger、Skill、CLI 均未修改；Terry 仅只读核实镜像/源码与模型资源信息。

## 1. 实际部署
Eric / DCR kshell，Docker 29.1.3 / Compose 2.40.3。实验根 /home/sean/projects/project-docs-cli-candidates/war-156-g6-hindsight-20261126，Compose 项目 war156-g6-hindsight，compose.yaml SHA256 0ba6fe4660697c476fd44108ed305e37482313c8b2d04f81c44ec61a0279bafb；独立 .env 0600 随机数据库密码，不保存/打印密码于报告，不复制生产凭据。已按 digest 拉取并现场核验 amd64：
- API ghcr.io/vectorize-io/hindsight-api@sha256:cdfeb26e92ad33d54a8a7e4cfe6e67b55d619f25ea5f5bba0a3281d701a82b36；
- DB tensorchord/vchord-suite@sha256:129a7f6bc03e3202643c72096d73b51a3fed47dc102bff3efafb534dda82568f。
两者与 Terry 生产镜像 digest 一致，API 显示 3.53GB、DB 685MB。拉取约数分钟，曾等待最后大层完成；最终实际完成，不将中途进度算成功。原有已停止 hindsight-local-db-1 未重用或启动。
独立 network war156-g6-hindsight_lab internal=true（bridge，2 containers）；volume war156-g6-hindsight_db-data 仅 DB 挂载 /var/lib/postgresql/data；API 无生产挂载。DB/API mem limit 3GiB/6GiB，CPU 2/4，restart:no；DB 不发布端口。API 配置申请 127.0.0.1:18998:8888，但 internal 网络下 Docker 未实际发布，宿主 curl 超时；不放开网络绕过。当前受控访问入口为在实验根执行 docker compose exec -T api python 等一次性容器内命令，容器内 http://127.0.0.1:8888；真实宿主/Agent 联网路由另验。API 与 DB 都已实际运行，DB healthy。

## 2. 无模型推理设置
从实际 1.1.0 源码与已有参考核实 LLM provider=none 强制 chunks 模式并禁用 observations/consolidation（Reflect 不可用）；Worker enabled=false；reranker=rrf 不调用神经模型；Embedding 为 OpenAI-compatible 客户端占位，model=text-embedding-3-small、显式 dimensions=1024、base_url=http://127.0.0.1:1/v1、无效占位 key，无真实远程凭据。源码 OpenAIEmbeddings.initialize 显式维度直接设置、不执行试探 embedding；启动日志实际确认 initialized dim=1024。HF_HUB_OFFLINE/TRANSFORMERS_OFFLINE=1；无默认 IPv4 路由、外部 IP 443 负向连接返回 OSError。没有下载或加载 bge-m3 权重，没有运行本地或远程模型。此配置仅为无推理基础设施验收，不能用于质量实验；真实 embedding/LLM/reranker 配置待授权，不能把当前占位当实际模型能力。更换真实 embedding 应核对实际 1024 维及空库迁移。

## 3. 实测证据
- DB 初次健康且 public 业务表0；API 启动后 schema migrations 完成、DB pool 初始化、application startup complete，实际版本1.1.0。
- 容器内 GET /health 200，status=healthy、database=connected、db_acquire_ms=0.7、pool waiting/in_use=0、idle=5。
- GET /openapi.json 200，info.version=1.1.0，SHA256 035e4d4908012d2c1ce9d77c8ab3d3b4c22a99be61dede4a3b8b4e40b9a4595f，与 G6a-2a 实际生产契约 SHA 完全一致。
- GET /v1/default/banks 200，banks=[]、total=0；coding-agent::canvas-lab、coding-agent::system-monitor-shushu、war-156-g6-e1-sm-20261126 的 stats 均404。SQL banks=0、async_operations=0；数据库 current_database/user 均 g6hindsight，PG17.6，extensions vchord 0.5.3、vector 0.8.1、btree_gin1.3、pg_trgm1.6。
- GET /metrics 200，实际未出现 LLM/embedding/rerank/model_call 计数样本；启动日志无推理调用；无对外路由、无真实凭据、Worker 关闭、LLM none。仅据该配置及观测判定本轮未执行模型推理，不将缺失指标样本泛化为所有运行状态均可计量。
- Docker network inspect internal=true、2 containers；API 无挂载；DB 专用卷；docker port API 无映射。宿主 127.0.0.1:18998 超时，容器内入口通过，不称宿主端口通过。
- 容器资源快照 DB 430MiB/3GiB、API 302.6MiB/6GiB，CPU 0.01%/0.17%；根盘 88GiB→84GiB 可用（92%使用，仍需注意真实模型资产下载成本）。无 GPU。
- Eric 原 Hindsight coding-agent.json 此时 SHA256 ca3a6726233b67621be2f69023cfd4eaed18c1da05fe3c17b76086b259baed61；仅读哈希，无写生产配置。Terry 没有执行任何变更指令；其生产服务不作为本实验写入端。
- 一次只读容器源码查询命令引号错误后改用其他已成功查询；Eric DCR 禁止 sudo 读取 ctr 进度，未绕过，不影响最终镜像/环境验收。

## 4. 结论与下一步
G6a-2c 无推理基础设施验收 PASS（容器内健康/版本/空库/网络/零推理边界），不等于完整 G6a Ready。宿主 API 受控访问、真实 Provider、embedding 权重、实际模型调用、Agent 只读工具权限仍待验；不要启动 G6b。下一步 G6a-2d：先讨论/授权真实模型接入与最小 smoke（Agent Sol Medium、Hindsight Luna 候选；成本及独立凭据待确认），为实验实例提供最小必要出网/受控入口，避免打开生产网络或泄漏宿主凭据；按实际条件决定是否采用仅控制器显式 API 调用。E1/E2 分 Bank，待启动前核验不存在。生产配置不变。没有创建任何 Bank 或执行真实推理。
本地管理入口：cd 实验根；docker compose ps；docker compose stop（仅本项目，保留卷）；docker compose start（仅本项目）；当前 API+DB 保持运行且 restart:no；不执行 down -v 或删除数据。记录尚未提交 Git/异机备份。
