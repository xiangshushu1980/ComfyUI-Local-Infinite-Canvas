# WAR-164 · R4b 用户前端体验入口（非生产切换）

2026-11-30，Eric。用户要求继续并询问何时可以体验前端；调整推进顺序，先让用户体验已有原产品编辑及短ID能力，依据实际体验集中收口，不等待全部生成模式/插件恢复。此举不等于正式产品验收或WAR-164 Done。

- 唯一产品编辑器仍为原 project.tsx；复用 R4b 原正常 src/index.ts 和原 Web 生产构建，无 replacement editor。临时体验进程 3318 Web、17475 Agent（loopback，仅本机；未安装 systemd 单元、不改正式端口/Caddy/开机自启）。正常生产 3000/17373/8190 保持 HTTP200、target active、p05 inactive。
- 独立持久根 ~/.local/share/canvas-lab-validation/WAR-164/R4b/user-preview-20261130，明确初始化新ws/backend、单独Agent HOME/私有配置。新ST1/C1/SC1，使用仓库原有 war35/cross-shot-once.example.v0.1.0.json 作为**示例**离线提交 SC1.V1、S1/S2，未调用模型/真实生成，不写旧资料；当前Story待用户从原项目库打开并由真实Chrome完成bootstrap。普通Canvas可新建。
- 实际向Eric Windows Chrome发起新标签页打开 http://127.0.0.1:3318/canvas，私有凭据通过原fragment bootstrap在设备内部传入，未输出。体验Agent /health 已观测1个client，尚未进入具体画布时hasCanvas=false；不冒认用户已完成验收。入口需在Eric上访问。
- 构建时将体验默认Gateway指向本地非推理路径 /preview-disabled/v1，防止默认实际生成；真实模型/插件生成、外部任务恢复、部分项目/素材功能尚未收口。用户当前仅验收卡片/连线/拖动/缩放、Director视图和编辑、短ID、刷新与重开。独立HOME没有承诺真实Codex登录；不要求发送模型对话，不绕过GPU授权。未清理任何Chrome/旧IDB数据，不修改正式服务。
- 体验结束后仅核对本体验root及pid文件所属进程再停止两项临时进程，保留用户体验数据；不擅自清理浏览器数据。下一步根据用户实际反馈集中修复，并恢复主线必要的原生成/素材/Director功能；正式切换与正常Chrome验收尚未执行。此前R4b受控图像及正常入口专项不重复。
