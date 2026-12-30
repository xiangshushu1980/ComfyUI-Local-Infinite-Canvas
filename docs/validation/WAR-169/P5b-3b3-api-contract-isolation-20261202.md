# WAR-169 P5b-3b3 实际 API 契约隔离整改（2026-12-02）

## 结论

**P5b-3b3 隔离门 PASS；P5b-3 整体真实能力门尚未签。** 保持方案 A、现有 Hive、Native H3 与官方宿主，不新建资源调度器。候选 commit 10fc57cc2ef208253b7e7db9f6d19195c346b8fb（父 fba0907，11 文件 336+/60-）。未执行真实租约、模型/GPU、实际取消/free、安装/下载、正式重启或切换。

## 实现和限定

- 新提交以预分配 canonical UUID、随机独立 clientId、receipt nonce 和原 JSON graph SHA256 确定身份；在持久化 intent 之后发送一次。真实 ComfyUI graph 在服务端可合法改写，独立保留首次确证的 acceptedGraphSha256，后续观察不允许漂移。仅证明请求来源与执行归属，不宣称图谱语义等价；信任同一确证本地 backend。已存在 v1/v2 账本仍严格旧 hash，不自动升级。ACK 错 ID、缺 receipt、图谱漂移、外来任务、未知提交不能释放或补发。
- 受门控的 cancel/interrupt 使用 POST /api/jobs/{id}/cancel，禁止使用旧 queue-delete + global interrupt。真实 provider 必须验证同一 backend invocation 的 receipt contract 才能申请租约；定向取消另需原子取消和独占/ID 不复用证明，同时核对精确队列回执。所有真实 verifier 默认 false，standalone 未注入任何实际启用 verifier。缺失能力禁止执行，不降级协议。取消布尔 ACK 不代表执行终态；pending 删除未形成历史继续阻断。/free 异步 ACK 未证完成，真实仍禁用。
- 源码前置验证：Eric ComfyUI HEAD 10cdd12609eb17e8a90f2a2dd811b1c82f6107e7，四源文件 SHA 与 P5b-3b2R 一致。AST 提取实际 /prompt、PromptQueue put/get/task_done、canonical UUID 验证及敏感字段裁剪函数，在 bwrap 中以 fake validator 归一化数值并演练从入队到历史回执保留。未导入真实 ComfyUI runtime 或请求实际服务，不能据此声称已验证实际模型或运行实例。
- 独立 Sol Medium r1 超时（exit124，未返回结论），r2 给出两个阻塞：receipt capability 不可无条件广告，取消必须有独占写入/ID 非复用证明。实施默认拒绝与同实例双重验证，r3 针对最终生产代码 diff 静态复核 PASS。未实现或启用生产 verifier，真实 cancel 非复用未证。

## 隔离验收

- 最终 144/144 定向测试 PASS（执行门与恢复80、资源/提示词64），此前 74/74、140/140 及资源首轮62/64日志均保留。五组 Chromium UI 真实宿主隔离回归 execution/free/lifecycle/ownership/special exit0（2/3/5/2/9 mock prompt），请求映射12例13 prompts/13 uploads及负向用例 PASS。共34 mock prompts，33账本全 released，逐 attempt 核实 graphHashVersion=3、expectedPromptId==promptId、acceptedGraphSha256、terminal。浏览器在最终默认能力拒绝补丁前运行，fake provider 通路未变化；最终144定向测试覆盖拒绝及验证门补丁。不是完整仓库全套测试，不是正式服务或实际 GPU 验收。
- H3 既存失败已在独立目录模型/bake sparse 文件和明确 fake Python runtime fixture 下解决：local catalog authoritative、旧远端调用0；安装VDN时四条保留，删VDN后四条消失、三条无VDN保持；保留 retired 下载禁止断言。旧 remote/cache 兼容性另有原测试。只修正 fixture 前提（实际缺 sage runtime），不放宽真实可用性。
- Qwen PE fixture 按当前 CLIPLoader T2I/I2I、参考图绑定、输出路由双模式验；旧 TE/gguf 断言为过时模板。资源总数76，明确额外3项，所有 ID 唯一；本地 PE 节点为唯一明确 bundled optional 例外，autoInstall=false；7文件冻结SHA 7/7 PASS（含 Benji MIT LICENSE）。第三方节点原 pin 规则不变。冻结 payload manifest 原始 index hash 保留，候选 catalog 单独 SHA 54b3861fcae5bdb8598a13b396adc3399d6b84d8245864d97715f0d19c4e3ec0。实际安装入口依旧拒绝。
- 冻结包五项缺件：默认真实模型根只读 stat 确认三份 H3 ONNX/数据实际文件存在、大小分别1609440/4847062144/361041889；两 LoRA 在默认根未找到（不推断其它配置目录不存在）。未计算大模型哈希、未安装；独立 payload 物化、各模型许可及真正运行资源检测仍放 P5e 部署核查，不误称完整离线包。

## 保护与接续

- 原和冻结 Gateway 各1655/1655 SHA 一致；正式根 d6b6731e44b21260885160bd9e6825a7ed274143、I4e 0d05520c44bd6c2547fa4a77cf081cce8c1f2b37 不变，正式三服务 active PID432/430/431及启动时间不变。现存未跟踪 plugin node_modules 不进入 Git。
- 下一停靠 P5b-3b4 真实能力最小验证前置与资源授权：先核实实际运行 instance、确切部署源码与当前资源状态，制定只针对 Gateway 实例的真实 receipt 能力验证；授权后才允许一次最小真实 Hive 租约 + 小型无模型工作流（优先 CPU，明确实际设备和工作流、不得并行外部工作），核对预分配 UUID/receipt/acceptedGraph/实际终态及同原租约释放。默认禁用真实 cancel/free；cancel 需要证明所有写入方尊重独占/ID 非复用，或原子按 receipt+ID 比较的后端能力；在没有证明时不启用，不扩架构。不得因测试真实能力自动启用正式候选、变更服务、正式切换或启动真实模型/GPU。若需另行验证真实 GPU、取消或其他共享写操作，先单独授权。P5b-3整体通过才进入 P5c，方案A无需再次选择。

证据目录：/home/sean/projects/canvas-lab-worktrees/war-169-gateway-maintenance-20261202/evidence/P5b-3b3
manifest SHA：7db6b69eafec1a8de685696484bdfaecb4ed0faa6405e810528c6305e85b8dc7
