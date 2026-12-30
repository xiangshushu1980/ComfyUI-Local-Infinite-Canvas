# WAR-156 · G1-R2 三项 P2 定向整改与完整回归

状态：本机整改验证通过，待 Astra High 定向独立复核；G1 尚未 Ready。

依据：G1-R1-recheck-astra-X62MAp/review.md，SHA256 5a9d09b0bdccfa4fa9d2c953702da7743e3a8d61b04aaebf2354cd5b0a30c6ba。R1 冻结基线 84a7879d8dc13e3eb080ecf68f8901647d89a280；R2 冻结提交 ae9a7cf18ea5273a3519ca623d083e39e1e9521e。

## 整改与证据

- P2-1：显式跨文件章节比较先保留全局唯一的精确子树匹配，再对剩余项进行标题路径匹配。竞争的非唯一精确来源保留歧义，不靠同名标题强行配对；同文原匹配路径保留。新增反例验证唯一原样内容的旧、新路径、范围和 SHA，以及重复来源歧义。
- P2-2：ignored_paths 统一直接读取与 exact/regex 的逐字 Git index 成员及 check-ignore --no-index 判断；直接读取限定单路径，批量搜索每树列 index 一次，失去资格来源计入 stale_sources，不返回正文。新增方括号未跟踪路径、已跟踪对照、撤销忽略测试。
- P2-3：rg 私有捕获副本将 CRLF/CR 规范为 LF；原内容 SHA、原文 read/outline 保持原字节。扫描物理行计数与读取对齐。新增 LF、CRLF、CR、混合换行，Unicode 分隔符留在正文，exact/regex 命中与按 ID/source/行号回读验证。
- README 更新行为与限制；测试支持显式 PDOCS_TEST_QMD、PDOCS_TEST_LYCHEE，解决旧 /tmp 固定依赖路径在环境重启后不可用；保持旧测试默认路径，不改变生产依赖。

## 验收

章节 11/11、R2 检索新增 2/2 通过；首轮 74 项中 61 通过、13 因旧临时依赖缺失跳过，保留原始日志。随后使用 I4 固定发布目录中的 QMD 2.9.0 (aa247d0)、Lychee 0.24.2 与发布 bin PATH，禁用 GPU，python3 -B -m unittest discover -s tests -v 完整 74/74 PASS（44.339 秒），0 skipped。原 71 项与新增 3 项全部执行。py_compile 和 git diff --check 通过。证据哈希如下：

- G1-R2-outline-20261126.log: fa2914b41231a9478984be325325f151aad97aaa6e81af4cd906d5c2a3d11317
- G1-R2-search-20261126.log: dc722c9ca2c8a5f0d2c5c2d43b94404d3b6ebae185f2f87bf48e73fd07c8366b
- G1-R2-first-regression-20261126.log: 0bc22d17390d2523db60f09dc7c2018c961ffba8cdc60cf3ddd0eda077ea3b97
- G1-R2-full-regression-20261126.log: bf25b0203a5fa371f1cb831e2d73442df40118a777ebb29b75544d7fba9a61dd

## 下一步

对 R2 冻结提交开展定向独立复核，仅核对 R1 新发现的三个 P2、其相关回归及是否有实质阻断。使用上述发布依赖路径执行完整回归，确保 0 skipped。保留全部原始报告；未安装、未合并、未推送、未改生产 Skill 或 Ledger。G2 待独立 Ready。
