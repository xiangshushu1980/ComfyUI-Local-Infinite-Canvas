# WAR-170 · 跨对话公共前缀缓存基准（2026-12-06）
基线 HEAD ba6848603915601d3008013ab6050a922a264e4f。复用既有剧本 Agent 真实验收快照脚本，生产订阅通道、Luna Medium、原始 SKILL/AGENTS、完整专业工具、同作品 S@1/N@6，使用原生 replace 新建主对话入口。快照独立存储、临时宿主；生产作品、聊天、服务、代码不改，无工具写入或 GPU。请求只要求回复不同短代号。第二组在临时宿主 fetch 层验证实际出站请求，HTTP 删除本地 WS session header，key 组仅附固定 prompt_cache_key。没有改正式通道。
## 结果
第一组 12:29：A fresh 0/6760；A follow 6656/6795 delta；B fresh 0/6760；C fresh 与 A 完全相同输入 0/6760；D fresh 不同用户尾部 6656/6760。生产 bridge 日志确认 A/B/C/D 各为新连接 full，D 无 previous_response_id 续链。证明跨新对话、新 WS 连接公共前缀缓存可命中，不依赖原连接。
第二组 12:30–12:31，各输入 6761：无 key HTTP H1/H2/H3 cached 0/0/6656，WS W1 6656；固定 key WS K1/K2 6656/0，HTTP K3/K4 6144/6656，WS K5/K6 0/0。所有 WS 新连接 full，无记录 fallback。工具、指令、配置（注入前）哈希一致；实际出站捕获的公共前两项哈希及工具哈希一致，用户消息为末项。固定 key 被接受但不能保证缓存命中。
合计 15 真实成功模型轮，14 新对话，6 非零命中（42.9%）；无 key 新对话 3/8；固定 key 新对话 3/6。顺序、样本量及潜在缓存路由混杂，不能推断 key 改善率或传输方式因果。同前缀有零有高命中，后端路由/缓存驻留策略未知。两批业务快照对比均不变。两个运行脚本均输出 DONE、保存完整结果，但外层进程退出码 1，原因未确定；事后确认临时端口及目录清理完成，正式 Web/SIWC active，主线跟踪文件干净。不要把模型轮成功误称整体脚本 exit 0。
## 下一步
目标是固定同角色/同作品公共前缀，保持新对话自然复用。当前前缀已稳定，不能通过扩大连接超时或固定 key 保证共享。先检查订阅路径实际支持的长期缓存/显式边界控制：现有本地 raw validator 仅允许 prompt_cache_key，其他字段需先验证真实支持，不直接改生产。随后做小规模对照并以新连接的实际命中为验收，不把传输续链和缓存混为一谈。尚未验证长时/关机后缓存、跨角色前缀、长剧本原文提前注入。多工具续链问题另行定位。
证据：evidence/d4-cross-chat-cache-20261206/（cross-chat.mts、product.log、results.json、progress.json、controls/control.mts、control.log、results.json、wire.json、progress.json、transport.log）。不保存认证材料。
