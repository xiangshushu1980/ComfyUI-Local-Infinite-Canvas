# WAR-169 P5a-2 · 官方原生画布真实运行验收（2026-12-02）

结论：限定 PASS；P5a 原生基线验收完成，下一停靠点 P5b-0（用户授权后）。官方底座 a848b4694c81409992bff6950a188a8c97ec6e1b，测试专用提交 2ab48fd42e0c758e049c001af1fbec7a7cdcee65。锁 SHA d5bbc2d7ff2ae47461c7e95f36cc9fc2e5d7bd5b27c9cc68f0042e976f0a3692，CLI index.js SHA 4ce1d78dcb857bfedc0ed92e4d3ca924128f4ee8a6b0285c757a5626157dd123，均与前阶段一致。独立工作树 clean；未修改产品源码或依赖。隔离根 /home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202，证据 evidence/P5a-2/。

## 1. 运行环境
Node 24.18.0；env -i 白名单，独立 HOME/XDG/TMPDIR，未继承模型凭据；既有 CLI 运行 node apps/cli/dist/index.js serve --data-dir <iso>/workspace --port 17379 --skip-plugins。PID 23950，唯一监听 127.0.0.1:17379，首页 HTTP 200，health protocolVersion=12。独立 HOME/.infinite-canvas/canvas-mcp.json 实际生成，workspace 内有独立项目文件。未使用生产 origin、正式 Agent/Gateway、真实模型或 GPU 推理。
复用 Eric 已有 Playwright npm cache 与 Chromium 1234，不安装依赖；headless 独立 persistent profile，页面路由只允许 127.0.0.1:17379 与 blob/data/about。首次 Chromium 因隔离 TMPDIR 过长导致 Unix socket path too long，保留 browser-probe.log，改用 mktemp /tmp/w169-browser.* 0700 私有短路径（记录于 browser-tmp-path.txt），重试 exit 0。浏览器 --disable-gpu，3D 验收使用 ANGLE SwiftShader 软件渲染，不是生产 GPU 性能验证。

## 2. 原生画布
真实浏览器创建项目 c6hGX_2qeNf2YRsKGjoPG。两张文本节点 text-1796201402333-val4d 与 text-1796201435512-bof3e。鼠标拖动第一卡片 550,330 → 280,230 → 380,150；第二卡片 550,330。通过真实鼠标手柄连线 gaXN4tYbw7h2tcPP1YSRH。原始自动化两次遇到定位器重名及误读存储 key/value 包装，实际操作已发生；保留 interactions.log/interactions-retry.log，校正读回后重新打开、刷新、退出后重开，节点数=2，节点位置/ID 与连线完全一致，reopen-plugin.log 记录 health clients=1、hasCanvas=true。未把脚本错误当作产品缺陷。截图 reopened.png。

## 3. 官方 3D Director Desk
从冻结源码 pnpm --dir plugins/director-desk pack --pack-destination <evidence>，本地官方包 canvas-plugin-director-desk-1.0.0.tgz（484K，SHA256 e26643ec1c73417704c6aeea60771b1fdff9d561f14cfbd740741d63a685b048），未走公网插件市场。通过真实浏览器配置→插件安装→上传 tgz；安装成功，停用/再启用成功，扩展节点与工具入口出现。首次定位器因配置页加载时序与三个 file input 重名失败，保留日志；最终 plugin-ui-final.log exit 0。API /api/plugins 显示 uploaded=true、enabled=true。
创建 director-desk:studio-1796201566107-hy1is，打开独立 iframe 导演台，默认角色01、机位01。由于首次服务启动 --skip-plugins，新页面按设计点击启动插件。/api/tools/list 带实际 clientId/projectId 返回两项官方贡献：plugin_read_director-desk_scene-targets、plugin_call_director-desk_orbit。实际项目绑定 HTTP 工具调用 scene-targets 返回角色01（char_default_a）及正确 sceneId；无 LLM。再通过实际 orbit 命令，参数 targetObjectId=char_default_a、distance=4、height=1.6、count=3，HTTP 200、addedShots=3。初次点击保存定位误用可见文字“保存”而不是 aria-label“保存场景”，超时；业务已自动保存，现场项目 JSON 证实 4 台机位、5 个场景对象。重新启动隔离浏览器上下文、打开原项目及导演台，三个环绕机位全部可见，按真实 aria-label 点击保存场景后“已保存”，director-reopen.log exit 0，截图 director-orbit-reopened.png。未执行截图到画布/录制/真实渲染性能或复杂场景测试，也未验证其他官方插件实际 UI，不能外推全插件兼容或完整 Director 工作流。

## 4. 收口
隔离服务健康后已按 PID/命令行核实并仅终止该隔离 CLI，17379 无监听；保留 workspace/profile/日志/截图。正式三服务 MainPID/WorkingDirectory/ActiveEnterTimestampMonotonic/ActiveState 前后一致，3000/17373/8190 均 HTTP 200。正式根与 I4e HEAD、完整 porcelain status、tracked diff SHA 前后 cmp 一致（本报告与导航写入前）；未接触正式项目。final-evidence.sha256 保存关键截图/日志/项目/插件包 SHA；最终项目 SHA 89447174b6e3cad8ddb48fc73e82319ed9a471b5834f1dcca7e25801d3c8393e。截图 director-orbit-reopened.png SHA 9dd74a53fe742cb67eb5d36441b5318c95409305fcad6165b131e247c2187432；reopened.png SHA 7deff56742b18022b3db511b001e72a1215970631ac484ad93ce136ca73c0cdf。
P5a 原生底座已通过限定运行验收；P5b-0 按 P4b 先独立 Gateway 副本+既有 mock，冻结真实定义与请求/响应 fixture，阻断生产 ComfyUI/Hive/更新与正式 Gateway，不执行真实 GPU；不提前接入插件或改正式服务。
