# WAR-156 · G3a 本地 Markdown 正反向引用关系

状态：ChatGPT 直接实现、本机及真实样本只读验收通过，未调用 Astra；G4 关键独立复核保留。冻结提交 ffa318615544a9a64f78b92a759ff3eac73f4b37，父基线 982ce98aa2f6445ffb5060c46259af4094b843a0。依据 G0d §5 与 G2 冻结成果。

## 实现与边界

新增 pdocs references，显式源 scope、默认根 worktree/--tree/--all-trees，按 --path、--direction incoming/outgoing/both 查询；--anchor 精确匹配已解码的目标片段，--section-line 定位来源 G1 ATX 标题行（直接归属，不含子章节）。输出 source ID、tree、path、原文 SHA、物理使用行范围、来源标题路径/行、引用定义行、目标路径/锚点与目标覆盖状态。来源和目标同一 worktree；目标可在 scope 外，覆盖不是有效性验证。共享 G2 verified capture、身份核验、范围/排除/诊断与 8 KiB 分页，页间 observation SHA 一致才继续。缺失、不可读/变化、无效 UTF-8、未核验指定源等明确 INCOMPLETE。只读、不刷新、不消费检查点。

Lychee --dump 实证只能输出目标 URI，不能给出所需逐条来源行号，故复用 Eric sources 环境已有 markdown-it-py 4.2.0（CommonMark + tables），在 inline rule 捕获来源跨度；新增依赖清单锁定 markdown-it-py 4.2.0、mdurl 0.1.2。引用命令按需 import，缺失 MISSING、版本不符 ERROR；原命令不引入此运行依赖。暂不安装、打包或修改生产安装器；G4 发布整合需明确提供固定解析器。使用解析库支持常见 inline/reference（全/折叠/快捷）语法、相对路径、转义括号、尖括号及百分号编码空格、URI fragment、表格/列表/引用、多行链接；排除 fenced/indented code 内链接、inline code 和图片作为活跃导航。HTML/MDX/wiki、extensionless、复杂外部关系不声称覆盖。--include-candidates 分开报告裸路径、URL、Issue-like ID 及其他链接，裸路径可能有源相对和仓相对两种解释。源章节沿用 G1 ATX，URL fragment 不自动推导标题 slug，Lychee 仍负责离线断链与锚点验证。README 已说明接口与限制。

## 验收

- 新增六组隔离测试 6/6 PASS（4.395s），G2 抽取共享捕获机制后 5/5 PASS（4.767s）。
- 固定 I4 QMD/Lychee 依赖、CPU 模式，完整 85/85 ok、0 skipped（51.002s），日志末尾 OK 与 UNITTEST_EXIT=0。DCR 外层回读显示 exit code 1 与测试自身退出码不一致，按完整日志及明确退出码裁定，不将外层状态冒充正常。
- System Monitor 原四 scope 45 份，指定 knowledge/terry-eric-egress.md：入链 4（1 页 4955 bytes，0.247s），出链 9、候选 9（3 页最大 8188 bytes，0.807s）。INDEX 第 11 行/标题 5，machines 第 20 行/标题 18；外部 WAR-139 第 16 行/标题 11，按源章节筛选也准确命中（3 本地链接、2 候选，0.271s）。四个原样历史证据链接确实没有 URI fragment，正文标签 §6.1 等并非锚点；首次实测断言误要求锚点导致失败，核对原文后修正测试预期，保留首次日志及重跑脚本。所有返回源 SHA 与原文范围验证通过；四份 G0b 文件 SHA 与原始记录一致且前后不变；独立缓存未写入数据。
- Lychee 0.24.2 离线原范围核验 COMPLETE、45/45 文件、0 broken、0 timeout，71 外链跳过（不代表有效），0.101s；无真实文档修改。py_compile、git diff --check 通过。

## 原始证据

- G3a-targeted-20261126.log SHA256 ee3dd3e43322f70a07ce0ef2cd5f1dcaa96c6cc07a5f591eab9456942cda6b9a
- G3a-g2-regression-20261126.log SHA256 44bcef2611739d043948fe7ac22abd35503edce0957aee82ea3b64609bfb8c88
- G3a-regression-20261126.log SHA256 675ad9aee3926e789f60a8e022ecd8e4e3830c08e7a6702d4583f0ecb5ad1c16
- G3a-real-sample-initial-20261126.log SHA256 9a54b0ef19d833d1f08d71dc4c93b8c2c9f8c37c2bd95e34dfb5d83161ed91c1
- G3a-real-sample-20261126.log SHA256 1ff472d78e762426639e51976ecece3a7bd74953cf3aa732bd5099b86f56a140
- G3a-real-audit-20261126.log SHA256 1c14868070adde32689767fea9df46879220382fc978ec11343d1d88113edf4d
- G3a-real-probe-20261126.py SHA256 a38bbb9c7909bd4442209ff28152d749610ca0fbc490b5df6e4a1333ec0eab0a

## 下一步

G3b：最小目录、标题层级、显式 INDEX/导航覆盖与孤立候选，复用 G3a 已解析本地引用和 G2/G3a 捕获；不强制模板，不自动删除。近似/语义重复和全局覆盖、性能按 G5 实证决定。G4 必须解决固定解析器发布接入并通过关键复核。生产 I4 不变，不合并、不推送、不安装、不改 Skill 或 Ledger。
