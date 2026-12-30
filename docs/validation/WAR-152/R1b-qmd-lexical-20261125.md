# WAR-152 · R1b QMD lexical 检索验收
日期：2026-11-25；状态：R1b 基础关键词与隔离增量通过；自然语言 lexical 失败；未最终选型。
## 1. 输入与环境
接续 R1a 12 个可用 worktree 清单（r1a-20261125-9JPFF9/worktree-inventory.json）。DCR Hotmail Eric 在线，WAR-152 无新增评论。同一对话已读取 Skill，不重复加载。源文件未改；忽略和嵌套上游仅元数据。临时目录 /tmp/war152-r1b-BABeYx；QMD 2.9.0 (aa247d0)，npm 官方包名 @tobilu/qmd，MIT，Node>=22；npm registry 返回 dist.integrity sha512-N17hfztXcM1/LlXpNgPKzyI3C+2+EoZO21YUTwR92YifF6guMK4Qfg/xzsSSWWLjLgZ1deRGvhv8sVxoakAqeQ==。实际 tar SHA256 436ce43f4dd9e64ee734c86964195aa049f0abc34ab9ed6d90608ad4b20665d4。npm install --ignore-scripts --no-audit --no-fund，独立 npm cache，159 packages/16s，runtime 936MiB；无全局安装。XDG_CACHE_HOME/XDG_CONFIG_HOME/QMD_CONFIG_DIR 隔离；QMD_FORCE_CPU=1 QMD_LLAMA_GPU=off CUDA_VISIBLE_DEVICES=''。只运行 search/status/collection add/update，未运行 embed/query/vsearch/MCP，GGUF 缓存无文件、最终 vectors=0。无 GPU、Hindsight 或生产服务修改。
## 2. 语料与方法
读取 R1a 已哈希5183实例，实际重算SHA无漂移，按完整hash合并698个文档（7745042字节）；复制到 hash前16位+原 docs 相对路径的隔离 corpus，manifest 保留全部实际来源/root/branch/HEAD/status/hash。不是生产索引机制；新增源发现、hash冲突、相同路径多版本筛选、忽略文件与嵌套仓库需 R2。qmd collection add corpus --name war152 --mask '**/*.md'；耗时1.95s、峰值RSS151920KiB，索引约23.7MB（QMD状态）。查询 qmd search TERM -n 5 --json --line-numbers，单次CLI端到端123–154ms、RSS73016–80012KiB（含 Node 启动，不含DCR/Agent）。QMD发布源码 dist/store.js:725–746 实现 CJK 字符间插空格、FTS短语，解决默认 unicode61 中文分词问题。QMD 提供 docid、file、line、title、snippet、score；line为匹配片段近似位置而非完整章节边界，回读需映射实际源路径并校验hash。
## 3. 检索验收
预选目标路径Top5: 光斑5/Picture5/去背景 Picture1/研究阶段收口1/文档系统现状1/Agent 工具整合2/WAR-151 2。7/7 命中，非盲测，不与R0不同语料/章节级结果直接等价比较。短中文可命中；Picture前两名为sample，仍需过滤研究阶段、来源和领域。未跟踪治理底稿可检索；WAR126 R3c-8两个相同来源折叠为一个结果。四个完整自然语言查询全部空：如何让高斯场景中摄影机避开障碍物/输入视频的白色瑕疵如何修复/移除图片背景后是否更容易控制设备外观/多个浏览器窗口修改同一个画布如何防止覆盖。第四个目标路径 docs/README.md 仅探索，非正确真值。
Agent手工改写10个关键词查询，原始 rewrites.json：碰撞 摄影机 -> WAR96 015碰撞路径证据、WAR121 P3真实空间导航；光斑 修复 -> WAR108 V4对照和缺陷定位；去背景 Picture -> WAR117 README；多窗口 覆盖 -> WAR98 A证据；revision CAS -> WAR98 B保护回归；四主题均找到相关候选，但不是独立真值验证/最终正确答案；仍要区分历史与现行，避免把旧实验结论当最新。R2需要对照无工具/rg+mdq/QMD lexical+Agent改写/语义方案的同样任务、盲评、耗时、返回量及来源准确性。没有验证QMD hybrid/embedding质量，不能宣称语义检索通过。
## 4. 增量更新（隔离副本）
新增 marker ALPHA -> update504.08ms、查询1；修改为BETA -> update359.03ms、查询1，旧ALPHA无结果；删除 -> update346.72ms、查询0。最终698文件、0 vectors、index25010176 bytes。只证单文件增删改后显式update；未证自动监控、跨worktree增量和并发。
## 5. 证据
r1b-20261125-PYdLtW/：probe.py SHA256 910562777dc8a55960ef02bd24c79e4a5475eae73c3e519fa839ffbdea41609c；qmd-results.json f267e9966477fe2ca95f5bd36ec3e3a4a8c2f7baf6e0893f3250228dad11f2ae；manifest.json cedb8ef9d10d34fa5ad596329ecb165a7eff5597a9c82f930c93a73e4376ad88；package-lock.json f2e3bcd028f3f30c3ae8a445c15d82fa60846830031146c2ec0071e81bb9826c；rewrites.json 7c666d5465dcd1b6adef21884a0030a7bf8e08eba4b26629af4b3c90a66c5096；index/install log、sample JSON。新增资料未提交Git。临时runtime保留供后续隔离测试，非生产安装。
## 6. 下一步
R1b暂定保留QMD lexical候选，中文关键词已通过，Recoll/Meilisearch不优先，若同条件测试或资源显示不足再比较。R2a 建立可重建的跨树来源、去重、真实文件变更与版本过滤验收（基于现有工具，不做产品化部署）；R2b 用代表性真实问题比较 Agent关键词改写与CPU多语语义，只有可证收益才考虑模型/服务；R2c独立Agent盲测，R3评审。Terry仍不部署、未核实数据库接口。无两套Skill修改。
