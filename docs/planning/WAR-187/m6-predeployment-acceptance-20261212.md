# M6a · 综合回归、独审及独立发行准备
日期 2026-12-12；用户批准进入 M6，未批准正式切换。M6a 限定 PASS，停靠部署授权门；M6b 正式切换与用户验收未执行。
## 最终候选与变更
独立维护树 /home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212，2203099 → 0d7064ab85b449fd67469b034720afe71e950379，9 文件，本地提交未推送、clean；diff --cached --check 通过（禁用本次 commit hooks）。
冻结原发布源码 1304/1304 与额外产物 759/759 SHA 完全一致；不混入原开发树 17871cf 的 WAR-174 实验实现。原正式 release 与服务不改动。
M6 新发现、复现、最小修复：
1. 既有正式打包 CLI 与候选均报 Dynamic require of "path" is not supported，Vite 构建本身成功。ESM bundle banner 使用 Node createRequire(import.meta.url)，生成的 tracked agent-instructions.md 与权威源同步。最终 CLI 实际 help、V4 验包通过。
2. Astra 首轮指出旧网页本地无 deletedAt 的低层 PUT 删除绕过 Coordinator。实际测试旧入口 200，修复为明确拒绝并提示刷新；直接 DELETE 亦拒绝，显式时间戳同步契约不改。普通旧页面可能先删普通聊天，仍须部署前关闭/刷新所有旧窗口。同步墓碑与协调式本地删除分开，未审计/重设计跨设备同步的整个任务保护。
3. 初次浏览器探针错误使用非实际状态 running，发现未知 task status 会放行。实际 domain task-schema 的 waiting/active/succeeded/failed/cancelled/superseded 六状态为权威；新 enum 对未知状态失败关闭。两项负例复现保留 m6-guard-before.log，修复后 17/17。
## 验收
- server-final-regression.log 52/52，22.68s；director-regression.log 52/52，15.48s（Director 域代码未变）；合计104/104。真实模型/GPU均未调用，实际临时 SQLite 及受控模型执行器。保留先前 M2–M5 测试；未宣称整个仓库测试全过。
- Astra High read-only, codex-cli 0.175.0：astra-review.md 对 2286707..2203099 为 CONDITIONAL（无新P0/P1，要求配对源/UI及刷新旧网页、固定回环地址和独立发行验证）；astra-delta-review.md 对 2203099..0d7064a 为 PASS（无新P0/P1）。reviewer 不执行测试、不改代码。最后构建另经 Chat 验证。
- build-cli-final.log：最终 Vite+esbuild 成功，仍有大 chunk warning；CLI help、WAR-186 V4 22节点/18资源及外部 SHA 验包通过。原正式 bundle 故障见 formal-bundled-cli-probe.log。实际 multi-format-renderer 和 canvas-lab-director 插件构建成功，源未改。原生产工作区插件不更新。
- built-browser-probe.log 与 staged-browser-probe.log：原生 TSX source host + built UI + 临时安装两个原生插件、真实临时 SQLite DirectorRuntime/read HTTP + controlled professionalText。V3拒绝无写入；V4导入22节点18素材SHA、刷新、导出18/18 SHA；实际活跃任务时UI拒删，两个会话完整保留；终态 failed 后同入口重试，专业/普通 tombstone 正确，其他画布保留。首次错误 fixture 探针及修正 mock PASS 均保留。
- 独立候选 /home/sean/.local/share/canvas-lab/releases/unified-0d7064a-war187（约1.1G），git archive + 独立依赖复制 + 构建产物 + 新 native launcher；1310 tracked 文件 SHA与可执行位一致，4518符号链接均存在且内部解析，无引用其他工作树。2058非node_modules文件 SHA manifest，独立目录 CLI help/验包、原生模块导入及 staged 实际浏览器复验通过；运行后 2058/2058 指纹重新核验。未执行新 native/launch.sh（它指向真实生产数据，只在部署批准后运行）。
- 未证：全量 tsc（既有 server 2、workbench 22、CLI 声明诊断）；实际用户订阅过期/登录恢复、真实外部 Codex/Pi MCP 客户端加载、真实纯Web IndexedDB及跨窗口即时一致性、突发崩溃期间跨存储原子性、跨设备同步与生产数据实际切换/回滚。原测试验证旧机制但不代表真实用户验收；用户实际 ChatGPT Project Settings v3 未应用。原生正式部署建议在这些已知限制下确认，纯Web/跨设备同步未宣称全面通过。
## 正式切换和回滚门（未执行）
- 原 release /home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1；正式 drop-in ~/.config/systemd/user/canvas-lab-web.service.d/90-d5-release.conf 保留。原始 drop-in 证据 rollback-dropin.conf SHA 1a9daa087d1845f9f34051f4a89669f138c130131304dfb249aa653dc8ae1665。正式 PID426/427、NRestarts0，health HTTP200 protocol12 clients0，M6开始/结束一致；原开发 HEAD17871cf 不变。
- 批准后先重查并行 WAR-184/186/169/174、所有 Agent/Coordinator 状态及本地媒体任务，不将 health clients0 当全部任务空闲；有任务先停靠。通知关闭/刷新旧页面，停止写入并取得一致备份。只停 Web（及其 Director 子进程），保留 SIWC、ComfyUI/Tela/GPU状态；在停写后备份实际 RUN_ROOT 工作区与 Director SQLite/业务文件、原 drop-in 和必要配置，检查备份完整性/路径权限。旧 release 不修改。核对候选 SHA/manifest、node 版本、实际宿主本地工作流/技能配置，安装插件数据不迁移、不猜 schema。
- 仅切换 Web drop-in 的 WorkingDirectory/ExecStart 指向候选 native/launch.sh，daemon-reload，启动 Web；验证新 PID、真实路径、Web 3000/health、Director17380、SIWC 状态、MCP tools/list、local-workflow/status/catalog，浏览器 canvas.localhost 重新加载、已存画布/标签/归档只读验证，按用户授权做可逆小规模验收。CLI 用候选发行绝对路径，不启动第二套服务；本机 API 127.0.0.1:3000。旧 Gateway/17373不启动，不使用 GPU。
- 失败则停止新 Web，恢复原 drop-in、daemon-reload、启动旧 Web，验证原路径/健康；只有确认新数据写入损坏才选择已验证备份恢复，绝不自动覆盖用户新写入。没有执行真实回滚演练；部署、备份和回滚由明确授权后进行。M6b 用户验收完成再决定 Git 推送/任务结项，保留实验分支与原发布。
## 证据
evidence/m6-20261212/。server-final-regression.log SHA 6b522f685fd684b321c522770c5426691c3dcf9d0a6e7ec2c37fba853aed3896；director-regression.log c00b0e85037a3a7268af6dfd639bb5268ab7f72429b07723fafebfeb87e65494；astra-review.md af359b8d4e45c3b5446532a3a83a03dbf63e826d742a32a0305c0154c35599bb；astra-delta-review.md 33f2dfe33068822118b6fd9f4cdfc4bffd408c8913cc849d11a597018f1f5141；staged-browser-probe.log 01e8605e66f98cc772e6f83fb04bfb65e3021192de9204461bfa3f5c3a86a142；staged-release-files.sha256 6750cd1ea9adcda6ef82204bc2b4333aabd303a7c72092120dd9586de91a301a；staged-release-verify.log 64f976cebc65ed0d1d15463975021c356eb1990a6c7409eed0e37364daaccca6。
