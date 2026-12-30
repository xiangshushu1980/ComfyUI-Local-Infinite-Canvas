# WAR-170 E1 · 个人本地免令牌整改与真实任务检查点
2026-12-04。用户确认个人本地工具不需要手工令牌，直接整改。开发主线 war-159-i4e-v1-20261204，HEAD b154a79c4fcb2359067faf7ddd9a6acda322564e，工作树干净。
## 实施及运行验收
显式 localPersonal 模式取消服务端 read/owner/reviewer token 验证；仍限制 loopback、准确 Canvas Origin、POST、请求 schema、已绑定作品和原业务版本/任务规则。默认旧接口鉴权兼容保留但现有个人宿主不启用；未将 Agent 工具扩为可写。插件移除授权设置贡献、Process 不依赖授权；原隐藏调试侧栏未恢复。Eric ~/.config/canvas-lab/native/director.mts 与 launch.sh 按本地模式启动，不再生成或读取旧令牌文件，运行插件连接仅 endpoint；历史凭据文件未删除。修改前确认两作品 tasks/attempts 均空，ComfyUI queue running/pending=0；Director 与 Web 由同一个 launch.sh wait-n 监管，因此只重启相关 canvas-lab-web.service；SIWC 未重启，Gateway 服务/兼容插件保持关闭。Web health ok，真实本地 status 返回成功。
受影响 operator HTTP 测试 2/2 PASS（原契约、本地无令牌、缺少/错误 Origin 拒绝、未绑定画布拒绝）、投影回归 1/1 PASS、插件 typecheck/build/pack PASS。正式 package install generation 5ea29a28d35b99df55c8905f259ab990。真实浏览器打开 war170-e1-last-letter，Process 无密码框、Luna 可选、开始分析启用；成功提交一次，无需用户手工授权。
## E1 实际运行
通过正常画布 Process 首次导入 S@1，原文 SHA256 17d3cf19182393a1a827b6120c8264a49f4919912c44ee3cac56f62a9344a465，与冻结输入一致。创建 Process cb53a165-2921-4607-838d-a0c8a5c091fc、Task T01、Attempt T01.A1；真实 Coordinator 派发 native-professional-text。Native run e6a5a758-2708-4374-9c9c-e450a584299a，thread fabe8217-b0cc-4bc5-8359-a97cc0ac39f1，gpt-6-luna。宿主 run 200ms 后 failed，error MODEL_FAILED，toolCalls=[]、无 usage；domain task/attempt failed（native_text_failed），disputed=false。N latest=null，无专业候选或投影成果。浏览器脚本断言未产出候选而停，外层 tee 导致 shell exit 0，不视为 E1 PASS。未重复提交，未注入冻结答案。SIWC 服务 active 不证明模型调用成功，具体上游错误尚未定位。
## 接续
个人免令牌及正常 Process 提交已通过限定运行验收，无需用户额外授权。E1 尚未通过，先定位实际 native MODEL_FAILED 的具体错误及必要的失败后主会话恢复机制；保留失败原证据和既有 S@1，不重复无依据模型调用。修复后按现有 E1 验收继续，真实 N、作品总览、两章四场、分析依据和重开持久化，不提前 E2/E3、不恢复 Gateway。
## 证据
evidence/e1-local-personal-20261204/：SHA256SUMS、browser.log、process-ready.png、process-result.png、status-before/after.json、source.json、knowledge.json、native-run.json、operator-test.log、install.json 等。此前授权检查点保留为历史。
