# WAR-169 · P5e-NG1 资源目录并发整改（2026-12-03）
状态：候选源码与同实例只读验证限定 PASS；未部署 canonical。D1/D3 SHA 与 Linear 冻结值一致，D2 原报告回读。Eric kshell 在线，候选基线 6c0596c84e6ebc819173fcbd75be42717af64dd2；整改提交 8c7e107f30def1082deff8b226854c78dcda9c3a。
## 证据与原因
同实例 ComfyUI PID414、canonical PID19542，均 active。全量 object_info HTTP200、10.322378s、5763426 bytes、2115 classes；LoadImage 定向 HTTP200、0.055143s、70924 bytes。单次 canonical 目录 HTTP200、5.215560s，Qwen 四变体与 H3 fast ready、旧 H3 三项 missing；两个并发 canonical 目录请求 HTTP200、16.603552/16.604266s，均八项 unknown。与源码 15s metadata abort 及吞掉异常一致；历史单次 unknown 的具体请求未保留异常，不能逐次追溯。Hive eligible，queue running/pending=0/0。未提交 GPU。
## 最小改动与验收
仅合并重叠的 catalog metadata GET，不缓存已完成结果、不扩大超时、不重写 registry 或资源门。每次 resolve 独立新鲜读取，offline/timeout 仍 unknown，保留登记并显示诊断；既有插件可显示 missingResources。定向节点查询仅诊断，未采用以避免遗漏自由图/LoRA。
专项 unit 2/2 PASS（并发合并、超时后目录保留、提交校验独立、刷新恢复、既有 Qwen 变体参数/资源测试）。修改后直接加载候选 catalog，在实际同实例并发 list 两次：实际 metadata GET 1 次，HTTP200/5452ms/5763426 bytes，总5552ms，两结果完全相同，Qwen t2i/H3 fast ready，旧 H3 三项 missing，PASS。真实只读候选 catalog 验证，不是新 HTTP 宿主或人工界面验收。正式 Web/ComfyUI PID 不变，未部署/重启/推理；旧 Agent/Gateway 未恢复。
## 证据
隔离目录 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-NG1-20261203/；manifest.sha256 SHA256 962d9a00d09d784a4663e99afb191ee93e9cca1af7be8271a291b6459dddd16c。原始 JSON、timing、单元与 patched-live 日志保留。下一步 NG2 统一登记投影、参数演进；NG3 原生任务接口及 mock 全门；NG4/5 不可跳过。
