# WAR-169 P6c C6 · 精简基础设施验收
用户确认旧Director不再主动拆分，C6复用已有成果，仅补必要现行底座回归及发行检查。
- 输入 02cf47c895ad38762e6a3fbdea66c87b79b91d20，候选 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1，branch war-169-p6-c6-20261213，复用独立候选worktree；新版main d721385未合并。
- C4-Core 16/16证据hash复核；组合326=309 pass+17历史skip，原295逐名保留+14；C5a 12/12证据hash复核，启动器10/10和适配18/18。以上是前序证据，不宣称在C6重新跑过。
- C6本轮 SIWC WS模拟9项及DPAPI临时fixture 1项合计10/10；存储/归档/项目删除/分叉/插件管理/同源/MCP 33/33，无fail/skip。无真实登录、凭据导出或推理。
- 发现当前正式发行还包含multi-format-renderer的dist及UI公开资产，旧构建脚本未明确构建；仅修改native/build-release.sh及README（6新增3删除），先构建现行renderer再构建CLI/UI、Director插件，同时将SIWC tracked脚本纳入校验清单，未改业务代码或加入可选插件。
- 固定SHA离线重建独立临时发行，392文件sha256验证通过；从发行路径重新运行launcher 10/10与SIWC WS模拟9/9；临时发行已删除。Vite既有chunk size warning。无正式部署或服务启停，未合并、未push、未真实GPU/模型调用、未迁移数据或外部Caller升级。
- 限定PASS：复用离线依赖，未重跑完整旧业务/浏览器套件，也未验证生产激活、实际迁移或真实GPU。迁移C5b方案保留，必须在授权窗口停写备份后再执行。旧Director保留，不再主动整改。
- 下一P6d：只读检查上游更新与当前底座差异，明确有价值的内容才单独采用；若无必要，直接准备P6e正式版本统一/迁移切换与历史清理审批。
证据：evidence/p6c-c6-20261213-iP0d4D/SHA256SUMS，SHA256 7c18a342b9ac63a9bb54130e3c0954b61d271910e3c3730809ec5392d4d35a98。
