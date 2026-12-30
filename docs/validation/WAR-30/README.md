# WAR-30｜通用资产 Flag 隔离浏览器验收记录

- 日期：2026-11-20 19:27 +08:00
- 设备：Eric
- 项目：`/home/sean/projects/canvas-lab`
- 代码基线：`e1ac3b324d5d2f4a8f7f05f29edce838c588a8ed`
- Linear：[WAR-30](https://linear.app/xiangshushu/issue/WAR-30)
- 范围：Rebuild 资产库、画布素材侧栏的通用 Flag；不包含 Canvas Project Flag。
- 隔离策略：新建 Chrome headless 用户目录 `/tmp/war30-isolated-browser`，经 Eric 上既有 Web 服务 `http://127.0.0.1:3000` 验收。与用户实际浏览器的 IndexedDB/localforage 数据隔离；仅创建虚拟文本资产和测试画布。三项基础服务原先均为 active，未启动推理、未重启任何服务。
- 生产代码：本轮未修改。仓库已有其他任务的脏改，均未清理或覆盖。

## 结果

| 检查项 | 结果 | 实际依据 |
| --- | --- | --- |
| `npm run typecheck` | PASS / exit 0 | Eric 上直接执行；WAR-30 涉及代码不再有类型错误 |
| `git diff --check` | PASS | 本轮检查 |
| `npm run test` | 未能执行 | package.json 依赖 `bun test`，Eric 当前 PATH 找不到 `bun`（exit 127），不是测试失败 |
| 旧 tags→统一 Flag | PASS | 从旧持久化结构恢复旧 tags 与旧 flags ID：OldTag、LegacyFlag 被合并到统一 tags；旧 ID 字段移除，旧颜色 #aabbcc 保留；结果见 legacy-tags-migration.log |
| OR、AND、单层分组 | PASS | 3 件虚拟文本资产，OR=3、AND=1、双组 AND=1；资产页实际点击 AlphaNew 隐藏 Beta-only，追加 Beta 后 OR 恢复 |
| 资产页 Flag Manager 计数 | PASS | AlphaNew=2、Beta=2；实际弹出 Manager 查看 |
| Manager 创建/删除 | PASS | 通过真实页面创建 `WAR30UITemp`，删除确认显示影响 0 个资产，确认删除后 store 无此 Flag |
| store 改名、改色、删除 | PASS | Alpha→AlphaNew 批量改名保持两件关联、颜色 `#123456`、删除 Beta 后资产 tags 被同步去除 |
| 本地持久化 | PASS | 刷新并从 localforage 重新 hydrated，改名/颜色/关联仍存在 |
| 画布侧栏快速贴标 | PASS | 从画布项目进入“资产”，显示 Flag 快捷筛选；在 `WAR30-A` 卡片右键打开 Picker，勾选 Beta，资产 tags 由 `[AlphaNew]` 变为 `[AlphaNew, Beta]` |
| 资产包导入 | PASS | 构建 ZIP（PackFlag `#abcdef`），通过真实页面文件输入导入，资产关联及 Flag 颜色均保留 |
| 资产包导出 | PASS | 真实页面“导出资产”产生 ZIP；标准 `zipfile` 检验压缩包可解压，`assets.json` 含 4 个测试资产、3 个 Flag 定义及颜色、原始 tags 关联 |

说明：最早的试探脚本在应用 hydration 完成前触发按钮，出现“找不到按钮/按钮禁用”观察；不计为有效 UI 验收。后续脚本改为等待目标页面及资产 hydration，并在隔离浏览器中实际点击，以上 PASS 均来自有效复测。

## 冻结证据

- `evidence/flag-manager-isolated.png`：Flag Manager、名称、颜色、资产关联计数。
- `evidence/canvas-sidebar-picker-isolated.png`：画布素材侧栏右键 Picker。
- `evidence/asset-export-fixture.zip`：真实网页导出的样本包（仅虚拟文本资产，无真实素材）。
- `evidence/asset-page-filter-and-import.log`：筛选、Manager、资产包导入的操作输出。
- `evidence/legacy-tags-migration.log`：旧 tags 与旧 ID 型 flags 双路径迁移验证。
- `evidence/sidebar-picker-toggle.log`：画布侧栏卡片右键、Picker 与点击更新结果。
- `evidence/manager-create-delete.log`：Flag Manager 真实点击新建、删除与影响数确认。
- `scripts/01-seed-and-store.mjs`、`02-asset-page-and-import.mjs`、`03-canvas-sidebar-picker.mjs`、`04-flag-manager-crud.mjs`、`05-legacy-migration.mjs`：本轮用过的 CDP/Node 验证脚本。执行需先启动独立 Chrome CDP (9229)、且按序准备隔离测试数据。早期脚本中的准备性加载检查不代表 UI 通过，仅以后续重试记录为准。

重要证据 SHA-256：
- `evidence/asset-export-fixture.zip`：`2bed31cdbc96a3d06a74e0e7605ff495bd155332fe7adf388e5844a387c3a6fe`
- `evidence/flag-manager-isolated.png`：`93dc705df4d4d61be7b0fd87a19405728445cf35d2c65096bfa5f11d60d26c14`
- `evidence/canvas-sidebar-picker-isolated.png`：`c7aead19a3969f1fa155bf2e868856b7f99268c67f75324cf1727fc2f64ce717`

## 追加专项回归（2026-11-20 19:41 +08:00）

在同一隔离 Chrome 用户目录中追加真实 DOM 点击回归，未触碰用户日常画布或生产代码：

- **批量贴标：PASS。** 在资产页实际选中 `WAR30-FINAL-A/B` 两项，经“Set flags”弹窗勾选 `Unused` 后，A/B 的 `tags` 加入 `Unused`，未选中的 C 未变化；验证了页面的复选框、弹窗和 store 联动。
- **ZIP 实际下载及内容：PASS。** 点击“导出资产”收到浏览器下载完成事件；Python `zipfile` 解压 `assets.json`，确认含 `Stage`、`Review`、`Unused` 的定义、颜色（`Unused=#abcdef`）及各资产 tags 关联；ZIP SHA-256 为 `d51b971ae13ea3b6891653845968bcfddca01ce8694c710946df1d53748b038f`。
- **画布侧栏取消标记：PASS。** 创建隔离测试画布，从“资产”侧栏对 `WAR30-FINAL-A` 卡片右键打开 Flag Picker，取消 `Review` 后 store 标签为 `[Stage, Unused]`，验证侧栏实际修改生效。

补充证据：`evidence/batch-export-sidebar-smoke.log`、`evidence/asset-export-batch-20261120.zip`、`evidence/sidebar-flag-remove-20261120.png`；复跑脚本 `scripts/06-batch-export-sidebar-smoke.mjs`（仅面向隔离 Chrome，执行会创建测试资产及画布，运行前须自行准备 CDP 9229 环境）。该追加验证不改变先前已经满足的收口结论。

## 结论与限制

本轮确认已有 WAR-30 功能的核心交互、关联数据、迁移表现和资产 ZIP 双向流转可以正常使用，无需修改产品代码。可以按已确认的 WAR-30 范围收口。

未完成的是全仓 `bun test` 自动化回归（Eric 缺少 Bun）；这是环境缺口，后续安装/接入 Bun 的任务里复跑即可，不应将“没有运行”写成“已通过”。本次验收侧重 Flag，未扩大到非 WAR-30 的画布并发写入、资产包媒体 key 冲突等议题。

本地权威记录及证据保存在本目录；若后续需要异机备份，应提交该目录至 Git 并确认推送，不能仅凭本地保存声称远端已经备份。
