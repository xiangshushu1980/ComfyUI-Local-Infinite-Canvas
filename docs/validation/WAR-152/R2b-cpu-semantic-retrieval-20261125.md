# WAR-152 · R2b CPU 多语语义检索对照研究
日期：2026-11-25；状态：小样本语义收益成立，非最终选型。
## 1. 范围与输入
Eric Hotmail 在线，WAR-152 状态 In Progress；同对话沿用已读 Skill。先前较大一体化测试脚本未通过工具检查、未执行；改为独立精简小样本方法。固定R1b 698份去重副本与来源映射，预定义9个目标路径、9个自然问题与2个关键词查询、手工改写各一次；随机种子152，选9目标文档+20同任务干扰+20其他文档=49份/401176 bytes，每个副本重新校验SHA与R1b一致。不是盲评或全库测试，单目标路径不代表其他相关文档不正确。全部方法使用相同语料，排名以文件去重后第一命中目标路径为准。
## 2. 环境
复用Eric已安装 onnxruntime 1.30.0、tokenizers 0.23.2、numpy 2.5.3；无新增Python依赖。下载 Xenova/multilingual-e5-small 的量化ONNX及tokenizer/config，固定revision 761b726dd34fb83930e26aab4e9ac3899aa1fa78；模型118308185字节 SHA256 f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193；模型+tokenizer/config总135391573字节，23.79s下载；来源 https://huggingface.co/Xenova/multilingual-e5-small 。CPUExecutionProvider显式验证，8线程/16 batch/最大256 token，原始token窗口208/stride176、标题前缀、passage/query前缀、attention mask mean pool/L2 normalization、384维cosine，文档按最佳chunk得分去重。741 chunks，index矩阵1138304 bytes，模型load0.362s、embedding15.225s、进程峰值769748KiB（约752MiB），查询热态进程内包含encode+矩阵检索+候选片段约2ms中位，未包含冷启动/DCR。QMD 2.9.0独立lex索引49文件335.51ms/1691648 bytes；每次CLI启动包含在延迟中。融合以两路Top10 RRF k=60，不使用reranker；向量实验为独立ONNX和NumPy检索，不是QMD原生hybrid，不部署数据库。
## 3. 结果
全11题：原文lex Top1 2/11 Top5 2/11 MRR@10 .1818 median126.03ms；人工改写lex 9/11、10/11、.8364、130.67ms；vector 7/11、11/11、.7758、2.22ms；改写lex+vector RRF 9/11、11/11、.9091、133.69ms（相加，不含改写模型延迟）。自然语言9题：原文0/9；改写Top1 7/9 Top5 8/9 MRR .8；vector 6/9、9/9、.7815；融合7/9、9/9、.8889。两精确关键词均lex Top1；向量Top1 1/2 Top5 2/2；融合2/2 Top1。
关键增益Q8“怎样把空间研究已有能力交接给后续工具开发任务”改写“Agent 工具整合”目标未入Top10，向量第1（863c7edae46118ed/validation/WAR-126/WAR-151-integration-transfer-20261124.md 行1），融合第2。Q5镜头路径目标改写/向量均第5、融合第2。向量也在Q6/Q7/精确ID上排名低于改写，故不替代lex。完整逐题结果和候选见comparison.json，语义结果vector-results.json。暖向量与冷CLI不可直接用耗时比证明加速，改写生成时间未计。
## 4. 结论与下一步
保留轻量CPU Embedding作为可选补充；当前小样本证明额外召回而非全库准确率。优先R2c独立Agent盲测，任务包括未知术语、版本歧义、历史/现行、未跟踪来源、实际段落与原始引用准确性。比较rg/mdq、QMD lexical+Agent改写及融合；同条件计总耗时、读取量、正确性。可按需扩大固定语料测试，确认实际增量向量更新、过滤和全库资源；尚未验证语义索引增量或QMD native vector。Eric CPU 已能运行该小样本，不需要为此先部署Terry向量库；最终R3再决定。未动生产、GPU、Hindsight、Skill和源工作树。
## 5. 证据
r2b-20261125-hldLew/：prepare.py 13bb9f9c8fa0d5ae42540e7d91cee7ca88e6e2e288949895a4c2d5b3e6cfc537；vector.py fadf3c0f405f8ae4ab02fcecacdaf90502f3f34721f4edbb20027c47f899da63；compare.py 16f0d05335627194095ef4ad339018bc9dc89ef75c5ce0be6f6a7d0d2471bb18；fixture.json a47c1016c96a0e011ddc58be01c34335d2189f8a7af9428881e9359963e38618；model.json 812bf8ebc145d7cf050088784aed34a4e9f716cc8aaeb9268d367b6d6640506d；vector-results.json 85b4cff9e488fd9a15441fb2d6eb2c0c058d944def6a7d35815271c83e3b6968；comparison.json 021196dca576f0cd4b660b35d2bcc3d2c59fdac1d447240e9af65a2be64a5961。以上SHA256。临时模型及索引 /tmp/war152-r2b-d1cBBo，非永久部署；研究资料未提交Git。

