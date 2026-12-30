# WAR-164 · R3c 日常 Chrome 接续前置
2026-11-29 Eric。R3c前置 PASS，切换待日常Chrome完整退出。用户要求最终日常Chrome、清理测试环境。
日常 Chrome User Data 的 Local State 显示 last_used Default、last_active_profiles [Default]。Default 与 Profile 1 未发现3318目标origin目录；不读取其他站点内容。专用Chrome唯一候选页、实际CDP/SSE连接；源只读快照逐一读取完整Graph、16个回执正文、6媒体长度与SHA、viewport；与R3b rev18完整Graph及6媒体证据匹配。source-inventory.json SHA256 e3768c4d320b298569906f9c77dcecc71039844a33e60912e3cd7a19965ede2a。
已使用仅连接专用9228且核验唯一候选标签的Browser.close正常退出，后验9228不可达且17468无连接；未关闭日常Chrome。只复制专用目标origin两目录leveldb/blob到R3c/origin-backup；复制前后及源逐文件SHA一致，12文件5437448字节，origin-backup-manifest SHA256 63d12dd41aae6e1df9b8116d713491848b2f3b43b19808274518ce16cc3bf1d1。原专用profile未删除，候选及生产unit仍active，尚未写日常profile/调整候选配置。
下一步：用户退出Eric全部日常Chrome窗口并确认后台Chrome已退出，避免活动profile外部复制；后验目标Default仍无3318目录、候选无连接，复制完整备份origin两目录，验证SHA，保留源；仅候选profile绑定切换至日常User Data并发布R3b状态文案；同一origin/namespace/epoch/C1、initializeEmpty=false。重开日常Chrome并通过正式界面/服务端受控读回完整图和媒体，严禁开启默认profile远程调试或读取个人其他标签。若未能获得完整自动读回，明确限定证据和用户确认；未验证不得删除原profile或备份。用户视觉/恢复确认及清理后才Done。无GPU/H3/Codex/正式镜头修订。
证据 ~/.local/share/canvas-lab-validation/WAR-164/R3-release/R3c/。
