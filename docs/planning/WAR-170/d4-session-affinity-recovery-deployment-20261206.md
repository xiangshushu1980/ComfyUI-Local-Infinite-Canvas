# WAR-170 · SIWC Session-ID 自然超时、进程重启验证与正式接入
2026-12-06。基线 ba68486，实施提交 4b58f2cb23d497789151be4069e1b232b40f7362，开发主线 war-159-i4e-v1-20261204。承接 d4-session-affinity-validation-20261206；不改变 WAR-171/172、专业业务/画布/归档模型。

## 恢复专项
使用真实剧本 Agent S@1/N@6 快照捕获完整 Luna 请求，临时 SDK 副本按标准请求/握手 header 设置 session-id，正常订阅认证。冷前缀组在 developer 首部加入独立标识，工具相同，组内前缀稳定。两块各三种策略、每种3轮，共18次：无 session-id 6/6 非零、0/6 >=90%；每轮随机 ID 5/6非零、1/6高命中；固定 ID 5/6非零、3/6高命中。排除每组初轮后高命中0/4、1/4、3/4。累计缓存比例58.3%、55.2%、68.4%。第一次测试的随机代号多输出一位导致第12轮断言退出，保留 first-attempt 证据；重新捕获并采用简单代号重测，冷前缀缓存统计不依赖文字精确匹配，独立会话仍严格断言。完整重测35轮均成功，输出断言35/35；phase1/phase2 exit 0。
同一父历史派生 A/B 固定共享 affinity（独立 local pool key），C无 affinity 对照；各分支设置独立代号。无模型请求空闲125.005秒：
| 场景 | cached/input | 比例 |
|---|---:|---:|
| A warm delta | 6656/6916 |96.2%|
| B warm delta |6144/6916|88.8%|
| C warm delta |6656/6918|96.2%|
| A 超时后 full |6784/6993|97.0%|
| B 超时后 full |6144/7006|87.7%|
| C 超时后 full |6656/7009|95.0%|
| 新对话 full |6144/6802|90.3%|
进程63076退出、63351新进程恢复相同完整历史/affinity（间隔记录696ms），A full6912/7088 (97.5%)，B full6912/7083 (97.6%)，C full6656/7087 (93.9%)；新分叉6656/6841 (97.3%)，续聊6656/6919，全新对话6144/6802 (90.3%)。所有分支各自正确复述代号，新会话不继承分支状态。日志确认所有超时/进程恢复为新连接full，不跨连接使用 previous_response_id。对照也命中，因此不能将空闲恢复独立归因于 affinity；冷前缀对照和此前80轮仅支持短期优化，不能保证所有会话命中或长期保留。官方 SIWC preview 未承诺 session-id 缓存语义/TTL：https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations 。未测试物理关机或隔夜。

## 实施
主线7文件、76新增/24删除。沿用原专业 Agent 本地 WS key（project/thread/group/model/role）；新增本地 x-canvas-siwc-affinity，确定性哈希 UUID按 group/project/role/model，独立于真实对话，不需新DB。仅本地 SIWC origin 发送，bridge验证格式；可用 SIWC_CACHE_AFFINITY=off 关闭。标准 OpenAI SDK HTTP request header / WS handshake header session-id；不设置 prompt_cache_key，不改认证。相同 affinity 仍按 thread key 分离连接及 previous_response_id；变更 affinity 或不匹配历史重新开连接；HTTP fallback保持同 affinity，已出事件不自动重播。保留120s idle/25min maxAge/4连接。prepare-ws-runtime 从原验证版 HTTP DevKit 构建 v2，检查 index/raw hash 与SDK版本，原 HTTP及v1不改。定向测试 WS transport 9/9、Director host+E1c 10/10。git commit 4b58f2c，本地未推送。

## 产品验收及部署
临时真实宿主使用 v2 bridge、主/Side/replace/HTTP/关闭亲和提示共7轮全部正确；5个WS请求6656 cached，3 full/2 delta，HTTP 6144/6822、optout 6656/6868，前后业务快照相同。该脚本 DONE、完整数据，DCR 外层 exit1原因未定；临时端口清理。正式切换前没有活动专业/Coordinator/媒体任务或 SIWC活动请求；初次预检查因归档 tombstone value=null 退出，未改服务，修正后检查通过。保留旧90-websocket.conf，正式改 SIWC_DEPENDENCY_ROOT=siwc-ws-v2, SIWC_WS_MODE=ws, SIWC_CACHE_AFFINITY=on；重启原 Web/SIWC，启动窗口两次502后恢复，自动登录 CHANNEL_CONFIGURED model_count=8、两服务active、画布HTTP200。
正式生产 bridge smoke：临时真实专业宿主连接正式 SIWC服务，测试专用 local key 命名空间防止影响正式对话，实际 affinity保持不变，不写真实作品/聊天。4/4通过：主初轮6656/6781(98.2%)，Side6656以外实际6784/6878(98.6%)，主续聊6656/6837(97.4%)，新主对话6144/6781(90.6%)。生产日志3次新连接affinityHeader=true，3 full/1 delta，无fallback，业务快照不变，exit0。部署后未要求用户人工验收；现有用户对话保持。不是长期100%缓存承诺。
回退：90-websocket.conf中 SIWC_CACHE_AFFINITY=off + daemon-reload/restart SIWC；或恢复 evidence/implementation/90-websocket.before.conf 的v1运行库。两者先检查活动任务。本次未实际回退。继续 WAR-170 剧本Agent交互验收，WAR-172独立。
证据 evidence/d4-session-affinity-recovery-20261206/（first-attempt、capture、phase1/2、product、implementation、production）。
