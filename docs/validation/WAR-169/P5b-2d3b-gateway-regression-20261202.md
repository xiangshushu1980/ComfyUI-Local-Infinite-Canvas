# WAR-169 · P5b-2d3b Gateway 插件综合回归（2026-12-02）

**限定 PASS，P5b-2 主要创作功能 mock 门收口。** 最新 v1 提交 a7b4e60eea1b9d58b217fcf6b456c21cb324773c；插件包 SHA 60b3d8ed8d4bf5852081cc56cf452f098308f7fd1d92545e637c758979727d38。使用 P5b-2d3a 已实际下游验收的包，原阶段脚本只替换运行路径、包路径及输出路径，断言不变；mapping 直接读同提交 mapper。新证据保留于 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2d3b/，run-regression.sh 逐项执行失败即停止；exit0，149.15s，11/11专项通过。

| 专项 | 结果 |
|---|---|
| mapping | 12 cases/13 mock prompts/13 uploads，前置拒绝与图谱断言通过 |
| config-positive | 21 workflows、6 models，导入/同步/参数重开/来源变化，0 prompt |
| config-missing-model | 4 models，拒绝不可用模型，0 prompt |
| config-missing-node | 1 model，缺节点拒绝，0 prompt |
| config-missing-variant | 6 models，禁用对应变体，0 prompt |
| config-missing-vdn | 3 models，VDN 门，0 prompt |
| execution | 双结果独立附件，Gateway断开后重开，不补发 |
| lifecycle | 5 mock prompts，恢复、失败、定向取消、显式重试、未知提交不补发 |
| ownership | 3 POST/2 prompts，跨项目隔离、复制/删除保护、WS 预览 |
| free | 3 POST/3 prompts/5 ordered uploads，版本门及重开 |
| special | 9 POST/9 prompts/13 ordered uploads，Qwen/H3九模式及错误输入拒绝 |

回归与 d3a 合计仍为隔离 mock，真实 GPU/LLM 调用为0。各套浏览器错误断言与具体结果见日志、快照及原脚本。证据清单 SHA 52498303d46e53ad914e25856be42b09a385b1167b8ba8333d0d50ec1bdabf70。正式根、I4e、v1 HEAD/status/diff 一致，正式三服务不变，原 Gateway 与隔离副本各1655 SHA一致；无隔离端口残留。仅根路径 HTTP 200/401/404 探测，不等同完整健康检查。

## 接续及条件

用户授权不遇实质问题连续推进自动测试。P5b-2 已证限定范围：实际 registry/工作流、mock、官方 SDK、多媒体、任务、预览与原生消费；非生产生成门。真实推理/音画质量/蒙版语义、真实取消与资源租约、多标签页/撤销/附件异步竞争、图像未知请求恢复、自由版本非原子、历史结果浏览仍受前述限定。不因综合回归签为生产可用。

下一门 P5b-3：自主维护与 Hive 资源边界。先核对旧更新器在 UPDATE_ENABLED=0 时的启动恢复/restore/check 及默认资源索引远端回退，保持原 Gateway 副本冻结；独立迁入并做最小维护整改，再以 fake lease 验证所有 GPU 副作用共享执行边界（runner/optimizer/interpolator、OOM/free、cancel），不复制 Hive 仲裁，不伪造会话身份，不对生产地址发请求。真实租约与 GPU 另授权。通过 P5b-3 才进入 P5c。
