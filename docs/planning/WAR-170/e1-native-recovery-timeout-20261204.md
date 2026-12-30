# WAR-170 E1 · 首轮主会话恢复、专业工具接线与超时整改
依据 e1-local-personal-checkpoint-20261204.md；用户继续 E1，不恢复 Gateway、不重新引入令牌、不进入 E2/E3。
## 整改 1
开发主线 c70405017e1421627250389ea02fe87236041f11，原 S@1 工具缺少已验收的 canvas_1 namespace；统一 script_skill/script_source 到同一 namespace。Host 对首次 script 已失败且无已提交聊天的主会话，在相同 role/model/channel/Skill、明确 prior run、不同 taskId 下允许新任务启动，原失败 run 存入 privateConfig 历史；不自动重放，不恢复 interrupted 或有不确定归档的状态。Adapter 同步接受这类显式恢复。增加有限 HTTP status / error class 诊断，不记录凭据或原始 provider body。Host 4/4、adapter 1/1 PASS；全 Server tsc 仍有此前 src/server/models.ts:153 HeadersInit 错误，未修改该文件。
## 真实 T02.A1
从正常免令牌画布 Process 发起一次，T01.A1 保留。T02.A1 run 8738fc65-44ec-40f0-9a61-8d0a91345d0e，同一专业主会话 fabe8217-b0cc-4bc5-8359-a97cc0ac39f1。gpt-6-luna Medium，真实读取 SKILL.md SHA256 429bc9f2833cf107578704c8e8cc93103a036a04df42bd805dc22479a5155ec5，S@1 SHA256 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465，两个工具回执。运行 120007ms 后 failed，日志 TimeoutError，N=null，T02/T02.A1 failed/disputed=false，未获得完整模型输出或 usage。浏览器验收退出1（没有候选），不可宣称 E1 PASS。首次 200ms 失败的具体 provider 原始错误未保留；工具命名空间修正后的真实工具读取已证，不倒推唯一根因。
## 整改 2
主线 33ac5fd84270b50177324d10d8c1760757baf84c，工作树干净。仅 S@1 剧本分析整体 timeout 120→300s，adapter 130→315s；普通文本时限保持，TimeoutError 标为 MODEL_TIMEOUT。Host 4/4、adapter 1/1 回归 PASS。修改前确认无活动 Director/managed text/ComfyUI 排队，重启相关聚合 Web/Director 服务，health ok、Gateway inactive。未改变模型渠道、权限或 GPU。实际长时限第三次运行另留独立证据，不覆盖 T01/T02。
## 证据
evidence/e1-native-recovery-20261204/ 的 SHA256SUMS、native-run.json、source.json、status-after.json、browser.log、host-test-r2.log、adapter-test.log、server-typecheck.log、host-timeout-test.log、adapter-timeout-test.log、health-timeout-fix.json。
