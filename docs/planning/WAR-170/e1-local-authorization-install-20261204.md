# WAR-170 E1 · 本地授权插件安装与实际 UI 验证
2026-12-04 23:00 CST 接续。Eric kshell DCR 在线，旧 Hotmail 无设备；现有新版 Web 3000 health ok，Gateway inactive、兼容插件 disabled。未重启服务。
## 已验证
主线 war-159-i4e-v1-20261204，提交 70f9a2178429d32019a0a223bbd0c046545e0eee，三文件授权/UI 修改，工作树干净。上轮 typecheck/build PASS，本轮投影回归 1/1 PASS、pack 成功。通过正式 package inspect/install 接口更新 Director 0.1.0，generation ce5c3301a488247199a515febd204492 → 642db0addbfd31f3699480d619603ccc；包 SHA256 7315b9e19dc2734cc8db3487264c0bc28c159b1c102e1b254c3d522ba3171ce5。插件启用、multi-format-renderer 启用，Gateway 未恢复。
真实浏览器在 http://canvas.localhost/canvas/war170-e1-last-letter ：旧 AI Director 按钮数0、原文 Process 可见、Luna/Terra 模型可见、Process 内无密码框、未授权时开始分析禁用，配置→插件→Canvas Lab AI Director→设置 的本地创作授权可见。浏览器检查 5.45s，exit 0。未填写真实凭据、未验证真实授权保存或服务端权限、未导入 S@1 或提交真实模型；不宣称 E1 PASS。此前被拒绝的特权脚本未重试，未读取/输出 Owner 令牌。
## 接续
用户通过正常本地插件设置保存已有 Owner 令牌（不发到聊天），返回原文 Process，选择 Luna，开始分析一次。之后核验真实 S@1/N、Process/Task/Attempt/run、专业分析依据、作品总览/两章四场、投影及重开持久化。不得注入冻结答案、不提前 E2/E3、不恢复 Gateway。渐进发布及 @ 尚未验证。
## 证据
evidence/e1-local-authorization-20261204/，browser-result.json、owner-settings.png、process-awaiting-owner.png、install.json、projection-test.log、SHA256SUMS。上轮检查点原件保留。
