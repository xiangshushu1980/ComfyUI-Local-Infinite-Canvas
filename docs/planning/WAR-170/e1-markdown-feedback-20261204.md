# E1 用户反馈：Markdown 节点及当前插件核查（2026-12-04）
用户希望剧本节点考虑 Markdown，在合适时机改造。当前不是要求立即切换原文节点。
现场：Web active，WorkingDirectory=war-159-i4e-v1-20261204，HEAD fb91b43，工作树干净，54585ec 是祖先，health protocolVersion=12、clients=1/hasCanvas=true。实际 /api/plugins 已启用 Canvas Lab AI Director 0.1.0（generation 6fba2e8f303bbcd2ba934777e776312e）、Canvas Lab Gateway 0.1.0、官方 3D 导演台 1.0.0；Gateway 插件存在符合整合方向，不意味着旧版宿主，也不证明实际推理启用。未重新执行 GPU 或 Gateway 验收。
发现实际插件列表无 multi-format-renderer；开发主线存在其源码但无 dist。E1 的 script-projection.ts 已指定 multi-format-renderer:document Markdown 节点，故必须在实际成果投影前补齐现有渲染器构建/安装/浏览器核验，不能以源码存在冒充运行支持。当前 operator.tsx 导入仅接受原生 text，暂保留源节点确保当前流程；后续最小改造兼容 Markdown 剧本输入，保留 S@1 内容/SHA/原文范围，不将 Markdown 展示转换视为剧本修订。成果 Markdown 优先，避免纯文本堆叠，结合 E1 人工体验调整。不扩大至 E2/E3，不新建渲染器。当前仅核查并记录反馈，未改代码/插件/服务；owner 阻塞仍在。
