# WAR-172 · Edit Message 统一会话分叉实施与限定验收
2026-12-06。用户已授权实施，同时推进 Agent 主线；本轮因此采用独立 Git 工作树，未修改正式服务、生产数据或并行开发工作树。实现基线 f3ea890；源码分支 war-172-message-edit-20261206，commit 9076cfe384164191899919ce48c9be548c08f177；本地提交未推送。

## 实施契约
- 原逻辑主会话 ID 与 Side Talk 子会话 ID 不变。新归档用户 item 持久化精确 messages/contextMessages 边界；失败轮记录实际已提交前缀长度。旧历史仅在模型字符串用户序列与成功界面用户序列严格对应时回溯（排除保留初始化/运行模式消息和 UI-only 失败轮），不靠重复文本搜索。未证边界拒绝编辑。
- professional-chat-fork.ts 统一完整前缀检查、末端截取和历史截取，保留完整 tool call/result；Side Talk 只继承当前路径，不带其他分支。Edit Message 在原线程先 CAS 提交分叉归档，再用现有 ToolLoopAgent 重新生成；旧路径保存在同一 archive 的非递归 branches 中，按需交换当前路径。每次分叉保存被替代路径，不按每轮建立快照。branches 绝不进入 model messages。存储代价是每次分叉保留完整旧路径，普通归档写入会重新序列化这些路径，未做前缀去重。
- 新分支保存与切换通过现有 queue、expectedRunId、updatedAt、managed chat CAS、任务交付检查；不改变权限、业务数据或执行 Coordinator。停止/失败保留已提交前缀；未自动重试。旧主对话归档后为只读，目前不提供在只读历史中切换分支。
- Workbench 用户消息铅笔入口、内联编辑、保存并重新生成、顶部对话分支选择、刷新恢复及明确错误提示。只在专业 Agent 管理会话启用；原生非专业聊天保持不变。
- 复用基础配置 hash 和 affinity，不增加缓存 ID，不改 SIWC WS/HTTP；同一逻辑 thread 的传输 key 不变，分叉后严格前缀不一致时 full，不沿用错误 previous_response_id。

## 自动化验收
- 14/14 定向（原测试扩展 + 3 项纯分叉测试），Server 全量 69 项：50 PASS、19 SKIP、0 FAIL。覆盖重复文本、完整工具对、未知边界、失败轮、多个分支、原路恢复、Side Talk、过期 run/归档时间拒绝、重启回读、模拟画布副作用不变。
- CLI Vite UI build PASS；Server tsc 仍有既存 professional-usage.ts:10 和 server/models.ts:153 两处错误，无新增。未改这两处。
- 真实 Luna Medium：临时复制作品 S@1/N@6 和订阅 channel（不输出凭据），隔离本地 transport key，实际生产 SIWC 17390，不安装第三方插件；独立测试宿主端口 17597/17598，使用本分支实际构建 UI。7 轮真实模型回复精确命中代号断言；浏览器编辑最近及较早消息、切回原路、刷新重开、恢复后继续均通过，0 pageerror，最终 4 条路径。测试结束端口已释放，脚本 exit 0。原文、知识、目录、创作决定快照不变。真实试验是只读短文本，不覆盖长上下文极限、真实工具写入后回滚、所有角色及实际旧归档迁移；这些不以 mock 代替实测。

| 轮次 | input | cached | 命中率 | WS | TTFT ms | 总耗时 ms |
|---|---:|---:|---:|---|---:|---:|
| main-init | 6769 | 6656 | 98.3% | full | 1166 | 3583 |
| main-set | 6814 | 6656 | 97.7% | delta | 743 | 1028 |
| main-recall | 6870 | 6656 | 96.9% | delta | 1985 | 2544 |
| edit-recent | 6875 | 6656 | 96.8% | full | 1245 | 3266 |
| edit-earlier | 6814 | 0 | 0.0% | full | 1167 | 3457 |
| restore-recall | 6926 | 6784 | 97.9% | full | 3839 | 5068 |
| edit-first | 6771 | 6656 | 98.3% | full | 894 | 2040 |

模型输入摘要逐项精确比较：最近编辑 6/7、较早编辑 4/5、首条编辑 2/3 项共同前缀，正是被编辑 user message 之前的全部输入项；tools、developer、affinity 与 logical session 均保持一致。WS 5 full/2 delta，三次编辑及从另一分支切回后续聊均 full，未出现错误 delta；实测缓存仍有一次零命中，命中率/TTL 不保证。真实历史前缀很短，未证明更长历史的额外 token 缓存收益。

## 集成停点
源码及证据已保存；WAR-172 功能和隔离验收完成，暂不标 Done。用户正在并行开发 Agent 主线，当前主线已有其他未提交工作，不 cherry-pick、不重启服务、不发布。后续待主线工作提交后，在实际最新 HEAD 上整合本 commit，解决可能的重叠修改，重跑定向/构建及必要正式浏览器验收后部署；无需重做全部模型实验。证据目录 evidence/war-172-message-edit-20261206/，含 real-edit.mts、results.json、wire.json、progress.json、两张浏览器截图、构建/回归/bridge 原始日志和 SHA256SUMS。
