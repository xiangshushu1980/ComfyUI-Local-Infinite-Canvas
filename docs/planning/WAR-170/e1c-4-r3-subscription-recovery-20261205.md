# WAR-170 E1c-4-R3 · 认证恢复通知
2026-12-05，用户要求保留原401记录并在其后新增登录恢复信息。
实现：专业聊天面板检测当前失败401，使用同源 POST 绑定 project/thread/run 请求。服务器串行检查原生桥接的固定本地 session-status 接口，使用当前配置渠道密钥且只返回 ready；确认 SDK connected/sharing、登录服务 ready 后，利用原生 managed archive CAS 在末尾401后保存唯一 notice（固定错误消息ID派生）。不修改错误、模型消息、contextMessages、任务或run outcome。已确认恢复但用户先成功重试的情况由成功归档补齐尾部401通知。面板顶部区分上一轮失败和当前已恢复；恢复消息绿色显示。未认证、未知、服务不可用、归档或run变化时不新增成功通知。仅正在查看的专业失败对话自动检查，每5秒及窗口focus；不自动重新发送。已有恢复消息在后续认证失效时仍作为历史保留。未扩大到普通 Agent/Process 状态。
代码 3c0b56d2753c9a628321c1779a2ab0b1494724b0，工作树干净。
验收：Director/E1c 8/8 PASS，新增持久、去重、失败不误报、重开存储host、run/project绑定测试；首次fixture未建项目而失败，修正后通过。CLI build PASS（既有bundle警告）。确认两画布无运行任务后重启 SIWC，真实已授权OAuth会话无需人工操作恢复8个模型；重启Web时旧进程退出超过30秒被systemd终止，新服务成功启动，前后两画布、Agent/run、任务、知识目录一致。真实目标画布主会话401 recovery API重复调用同一通知ID，原错误和模型上下文保持不变。未执行真实模型生成、GPU、整机WSL再次重启或独立浏览器视觉验收。
证据 evidence/e1c-4-r3-subscription-recovery-20261205/。继续 E1c-4 人工验收；不进入E2。
