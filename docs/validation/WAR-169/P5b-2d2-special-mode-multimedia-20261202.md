# WAR-169 · P5b-2d2 专用 Qwen/H3 多模式与多媒体画布执行（2026-12-02）

**限定 PASS**：实际 CLI 浏览器九模式、图片/视频/音频宿主素材上传与按类型/顺序绑定、错误输入拒绝、原 Gateway 真实图谱比对及 SDK 结果附件保存。非真实模型或完整功能收口。

## 实现及证据

继承 cea675d98c335c9cfa4e642b99e6139a2f52f40a，隔离 v1 提交 cf42ed013f54ac5d8fc3815f3c086eaccadfc74b（2文件10增6删）。Qwen t2i/edit 增加可选成对宽高字段，正整数验证；inpaint/outpaint 去掉通用尺寸字段，outpaint 继续专属参数。保持原 mapper、Gateway 与宿主不变。执行面板说明 Qwen 目标图、蒙版以及 H3 首尾帧顺序。typecheck/build/离线打包通过，无新增依赖。

证据目录 /home/sean/projects/canvas-lab-worktrees/war-169-gateway-isolation-20261202/evidence/P5b-2d2/；命令 ./run-v1-browser-isolated.sh node /tmp/lab/real-workflow-mock/v1-special-harness.mjs r1；exit0，21.71s。官方 CLI 实际浏览器、原 Gateway、原 opt-in execute-fixture，9生成POST/9 mock prompt/13上传/0浏览器 pageerror/0真实模型GPU。项目 6QcptLRYONBsAp9u4i6ET；同节点顺序执行九次，保留九个附件，完整快照、图谱、上传及请求日志、截图归档。

## 实测表

| 模式 | 实际图谱及输入核查 | runId |
|---|---|---|
| Qwen t2i | node13 宽640高480，无素材 | 55f0ebdb-e30f-44a9-aaba-41ff4bdac5e2 |
| Qwen edit | A目标/B参考，服务端上传 B/A，node5 image1/image2 对应；prompt 目标图编号改写；node13 640x480 | fd371bf1-0e1f-4049-a2e1-b8cde2f02fc8 |
| Qwen inpaint | node1/2 A/B，无通用尺寸 | 854723a1-bf9d-4a9e-9911-d50813ce9196 |
| Qwen outpaint | A，node2 left64/right32 | 46f9bcd4-9b6d-40cc-be2a-8e5f1bb70b1d |
| H3 first | I2VA、A首帧、无尾帧、5秒124帧、seed123 | d12c386d-d7ae-4d35-ae80-6d7052fc3eba |
| H3 last | L2VA、B尾帧、无首帧、5秒124帧、seed123 | c647bd61-43a3-420b-9d37-8d0894580aa3 |
| H3 both | FL2VA、A/B首尾、5秒124帧、seed123 | 01a4fed7-9448-4d8f-abbd-bcc62e596404 |
| H3 mixed | U/A/V/B选择顺序；实际分类 A/B/V/U；node76 双图/视频/独立音频，视频音频 socket 2；3秒73帧，H3_fixture LoRA 0.8 | b6352d1e-3bcd-47ae-b700-cd86c6d6b95e |
| H3 text | T2VA，无素材 | 5e63b203-72be-42b4-b962-8e7bb35751cb |

H3 回执 taskId 完整记录于各项目快照。六个无POST拒绝：t2i 带图、inpaint缺蒙版、outpaint带视频、both缺尾帧、ref空素材、t2v带素材；宽高只填一项时 UI 禁用（额外检查）。A/B 为冻结合成 PNG，V 为预制 MP4，U 为 WAV。上传顺序 B/A/A/B/A/A/B/A/B/A/B/V/U，各 SHA 与冻结输入一致。结果预制 PNG 1901 bytes SHA ee2623f09ef37c3b6103f5a8a3ac6dc6d210018b2139ca5c6185e671d34b39df；MP4 2483 bytes SHA 2227c68f6499a5c58f0f79744dc65fa30fa0b74104fed1ea0360666f6516547e；九附件唯一 slot，非真实生成结果。
包 SHA 3300c41b3ba43428b4ebb27447740bad9ca2dfcce765f3458a70d86bae8530ad；证据清单 SHA 548bc1c65944eeaeac9fadf476b250f22d2afc7dfd133a5227c9dd33e4c1a467。

## 保护与限制

报告写入前正式根/I4e HEAD/status/diff 一致；正式三服务 PID/状态/启动时间不变；Gateway 原件与隔离副本各1655/1655 SHA通过，无隔离端口残留。仅本地提交、不 push、不切换生产。原 Gateway 根 HTTP 404 不等于完整健康检查。Qwen 遮罩为合成图非实际二值蒙版语义证明；真实质量、视频时长和声音不在本轮验证范围。快速 fixture 无 WS 服务，原预览 WebSocket 警告和 ffprobe 缺失/兼容转码跳过仍在（P5b-2c2另证模拟预览）。结果只验证附件落盘与 SHA，尚无多结果浏览、下游原生素材消费或复制配置体验。保留未知提交、跨标签页/撤销与附件竞争、图片长请求恢复、真实取消/租约、自由工作流版本非原子等已有边界。

## 接续

下一停靠点 **P5b-2d3 下游原生素材消费、多结果与复制配置/综合回归**。先检查官方 SDK nodeResources/媒体导入命令，优先复用现有接口；验证多个输出可选择、作为后续节点输入、复制只复用配置不继承任务身份，及原成功路径、配置、生命周期综合回归；逐批验收，不改宿主或重写 Gateway。P5b-3 资源租约与真实取消边界另验。禁止真实模型/GPU，正式切换另授权。
