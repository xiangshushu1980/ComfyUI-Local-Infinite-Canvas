# WAR-164 · R3c 日常 Chrome 接续与发布
2026-11-29 Eric。用户确认日常Chrome退出，实际Windows tasklist.exe核查无chrome.exe，候选无SSE；目标Default的3318 origin无冲突，冻结备份12/12匹配。首次裸tasklist.exe不在PATH，使用标准Windows System32路径成功。关闭状态现场复核后仅停止独立候选unit。
将冻结目标origin两目录leveldb/blob完整复制到日常Chrome Default/IndexedDB，12/12 SHA一致。未复制其他站点、不删除源profile。私有product.json备份保留于候选根product.pre-R3c.json，0600，回读确认配置仅profile字段调整至日常Chrome User Data根，不改变origin、端口、token、namespace、workspace或业务对象。旧发布产物保留release/web-dist-before-R3c，R3b修复的Agent状态文案发布到release/web-dist，36/36实际文件、6个HTTP入口资源SHA匹配，initializeEmpty=false，externalDispatch=false。仅独立候选unit重新启动，旧三服务3000/17373/8190及17468健康200。
通过Windows标准Chrome程序 --profile-directory=Default 打开原C1/ST1 URL（不启用个人Chrome CDP）。现场17个Chrome进程、17468真实TCP连接已建立，候选健康ready。registry仍C1 ready、16 published、asset/contentItem/mediaFile/node各6、view9；领域7对象6版本，task/attempt/审批/授权/take choice全0。无GPU/H3/Codex/镜头修订。
限定：接续前目标字节完整匹配、日常Chrome已运行且控制连接建立；尚无日常Chrome完整逻辑Graph/回执/媒体实际读回，不将连接等同视觉及刷新验收。未删除专用profile/原证据。请用户确认日常Chrome可见9专业投影、6媒体、S2及Agent状态，刷新后恢复；如异常保留源和备份，先核对正式API可用性，不开启日常Chrome远程调试、不绕过权限、不清空数据、不重建。确认后最小清理专用测试Chrome及冗余测试产物，保留原始权威报告/备份/回滚，WAR-164再收口。
当前唯一日常入口 http://127.0.0.1:3318/integer-canvas.html?canvas=C1&story=ST1，旧生产canvas.localhost未切换。回滚必须先退出相关Chrome并保护新产生的用户数据，恢复候选原配置及对应旧产物，仅使用原专用profile；不启动双可写副本。证据根R3-release/R3c，源inventory与origin备份清单同前置报告。
新发布清单 SHA256 e99528277b913a12d20813229653f44663d8bc86822c62f0f40f232b3828f6c5.
