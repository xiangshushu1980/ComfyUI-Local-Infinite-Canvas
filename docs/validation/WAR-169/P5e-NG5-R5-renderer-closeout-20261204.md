# WAR-169 · P5e-NG5 R5 多格式渲染恢复及画布阶段收口

2026-12-04 00:55–01:01 +08 / Eric。用户最后明确“完成多格式渲染恢复,就收口”；按这一缩窄范围冻结画布基础设施，不扩展UI或Qwen Edit。原视频交付环境顺带修复，不重新生成。没有额外 LLM 调用。

## 成果
官方 plugins/multi-format-renderer 1.0.0 用当前 SDK 本机构建（无新依赖），tgz SHA256 368a4c5a0d7f0ef987e39bc470cfaba082a22b999379128cd66ca50b147e16bf。通过官方 /api/plugins/package/inspect 和 package 接口安装至原隔离体验 workspace；仅此插件，enabled true，无 startupSkipped。安装前后的原项目/资产/任务文件 hash 校验一致。
发现 Agent add_node schema 原只接受五种内置节点，compactNodes 只返回 text 内容；最小改动允许已注册的 multi-format-renderer:document，metadata.format/content 可创建、更新、读取、类型/关键词筛选，插件未启用拒绝创建。没有通用扩展所有插件类型，不改渲染器本身。实际本地提交 54585ececfee25c9b81483a42b8f3cbb3127bb8e（父 d813d29），三文件；原 untracked gateway node_modules 保留。
CLI UI build PASS 15.03s；独立临时 workspace 无实际模型配置的 Chromium + Agent HTTP /api/tools 实际验证：创建 Markdown/SVG/HTML 3节点，MD 标题、表格、加粗修改、get_nodes 原文/format、get_state 筛选、reload 后持久化 PASS；SVG 渲染元素及 HTML iframe smoke PASS。非真实 LLM 对话、非人工编辑器完整验收。没有进行完整 Web build/全量回归，先前 R4 限定回归证据保留。

## 体验服务与视频
仅停止 R4 preview（退出较慢），同 workspace/端口17379启用 R5 unit war169-ng5-r5-preview.service PID110895，launcher preview-r5.mts，指定 FFMPEG_BIN/FFPROBE_BIN=/home/sean/.local/bin 对应可执行文件，skipThirdPartyPlugins:false（现场仅一个插件）。正式Web inactive，未合并/切换正式分支。health ok protocol12；插件重启后仍 enabled。
启动自动恢复原 H3 task a847cbf3-8fd0-4144-a221-68bbd8ae9d0e -> completed，output comfy-c212e63555f545158e0583aca5dc22ed5b49b92b79076230.mp4，SHA256 7998841a89b4d8b966b93b30b90de51508a140b60cc870b642d516ef07bf51f7 与原始/journal 一致；旧 raw、项目及其余原资产/任务文件均通过 pre-restart.sha256 检查，仅恢复任务 hash 变化、新增兼容交付文件；原 run cf51e6f3-fad0-46b1-a125-b9bba7b66e41 released，仍1 attempt、prompt 966468a2-4685-4536-aee4-6002923c1488。queue0/0、Hive无租约、10条 journal released。01:01 已连接1客户端，画布原7节点3连线保留；该节点仍显示旧错误，后台已完成，重新加载原画布/查询原任务即可，实际回填尚未独立验收，不强制接管用户客户端，不点击重新生成。
入口 http://127.0.0.1:17379/canvas/WAR169-NG4-native-real （Eric本机，刷新加载新版）。
证据目录 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG5-R5-renderer-20261204/，SHA256SUMS 67a2d5c6e881f983ce386384180a5b6f76dc3b11666204cba925b0112ab25f03（核验成功），含tgz、构建、测试脚本/log、截图、安装及重启核查。

## 收口与交接
多格式渲染恢复限定 PASS，画布基础设施阶段按用户要求停止扩展。Qwen Edit 原生输入角色/参数专项尚未实施、复杂参数UI/分辨率ratio/更多工作流后置，按 Director 创作实际需求处理；未重跑真实GPU进度样本。WAR-169 整体正式版本统一/Director迁移尚未完成，不虚标整个issue Done。下一主线为在此候选基线上接续既有 AI Director 能力迁移与 WAR-159 I4e，先对照正式仓库和隔离工作树及权威文档，保护导演/短ID/H3编译器成果，不重新开发画布，不提前正式部署。
