# WAR-169 P5e-NG2 — 原生生成登记投影

日期：2026-12-03。状态：服务端与共享契约限定 PASS；实际原生界面与任务回填尚待 NG3。

## 基线与边界

D1/D3 为权威，D3 优先。NG1 commit 8c7e107f30def1082deff8b226854c78dcda9c3a。
原 canonical 运行目录的 registry 是实时读取的，因此另建隔离工作树
/home/sean/projects/canvas-lab-worktrees/war-169-native-generation-20261203，
branch war-169-native-generation-20261203。复用已安装第三方依赖（只读共享 .pnpm），未安装依赖、未部署、未重启服务。
NG2 commits 53a2a3a4754018ec6004fcdf25c4c3229492948f、01f52d278e63b1859fe342dacdc8b7dc5301d692。

## 实现

- 复用 registry 的 Qwen t2i variant 与 H3 fixed definition，登记 nativeGeneration 启用、种类、标签，仅发布 image-qwen21:t2i / h3-fast-v1。
- 原生入口启用与资源 readiness 独立，原生请求 entryPoint=native 检查启用状态，保留旧插件执行路径。
- Qwen 文生图的基础分辨率文案与显式宽高区分，复制字段而非修改共享 registry 参数对象。
- H3 普通标量字段按登记定义动态枚举；新增测试 shift、变更 length 范围/默认值均无需专用参数绑定；禁止覆盖输出、模型、固定帧率和步数，禁止重复 target 与越界 Picture 序号；graph hash、固定 graph、24fps、PDD8 保留。
- 共享 localWorkflow 选择元数据（独立于线上 model）、描述符、按能力筛选、参数值校验、版本兼容迁移：保留兼容值，明确列出删除和不兼容字段；UI 显式重置及持久化验收转 NG3。
- 独立插件侧栏显示发布与版本。无第二份模型参数配置库、无新节点、无虚拟线上渠道。

## 实证

- 服务端专项 4/4 PASS，最后防共享对象变异补丁后复跑 4/4 PASS。
- 共享参数迁移/选择契约 2/2 PASS。
- 默认 server/plugin 回归 17 PASS / 17 opt-in skip / 0 fail；插件 tsc、build exit 0。
- server tsc 保留既有 models.ts(150,65) TS2769，未新增错误（该项不是全量 typecheck PASS）。
- 候选源码直接连当前真实 ComfyUI 只读 catalog：HTTP 200, 5688ms, 5763426 bytes；两个登记项均 ready，精确两项原生发布。Qwen revision 4d91a4d76625c984e1a321ee38789423ace07ad6bf037b3a32131531d48aaf8b；H3 revision bd24a42e72ee2088aeb623c094f1d8dbcbf8cbe59776ee7fac6508ed54457c8d。该探针在最后纯复制字段补丁之前，补丁后专项已复跑。
- 无真实 prompt、租约、GPU；未修改实际运行 registry、未部署候选。

原始日志：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG2-20261203/，manifest.sha256。

## 未证与下一步

NG3：原生 picker/panel、显式 local/online 隔离、image 真实 slot 与 video 整节点 target、save receipt 先于提交、admitted:false 与未知回执区分、原任务恢复、同资产 key 回填、线上 mock 及浏览器契约验收。当前 invalid fixed/schema 隔离已证；底层 registry 读取缺失 variant graph 的单项隔离仍需按需验证，不扩大首版范围。
NG4 真实 Qwen 单图和 H3 单视频仅在 NG3 门通过后执行；如需切换现行宿主/释放 shared journal lock，先停靠。
NG5 人工体验与正式部署另行确认。
