# WAR-105｜Studio11 · 更大运镜与 H3 三组强编辑（2026-11-22）

## 用户目标与执行边界
用户审阅 Studio11 第一轮小幅推进 + 木质餐桌材质修改/白天→蓝调傍晚后，明确要求镜头运动更大、编辑更激进、可以整体变风格或替换成不同东西；已批准 A+B+C 三组一次推进。优先直接放 Canvas Lab，不另做 HTML。旧混元庭院修复暂停，旧 WAR-105/WAR-108 素材不覆盖。

## 资产、Blender 和真实数据
- 资产：Eric I:/Splat/Studio 11.zip，解包的 5,000,000 Gaussian PLY 保持原样；作者 Goce Milanoski，来源 https://superspl.at/scene/c37cb759 ，CC BY 4.0。
- 新工作目录：I:/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122；研究代码/证据：docs/validation/WAR-105/studio11-strong-edit-20261122/。
- 新 Blender 脚本 blender_strong.py 复用已通过的 Blender5.3 原生 PLY、EEVEE、Y-down→Z-up 的 X=-90°、22mm 镜头，141帧/24fps/960×540。
- 三个位置：frame1 cam (5.08,0.67,1.57) target (2.60,-1.32,1.47)；frame71 cam (4.25,0.03,1.54) target (2.34,-1.55,1.44)；frame141 cam (3.25,-0.62,1.50) target (1.96,-1.78,1.40)。侧移+前推约2.24坐标单位，上一轮仅0.55，四倍左右，非米制。
- 首中末三帧预检通过，截图 shotcheck_contact.jpg；全量141/141帧渲染 PASS，累计 66.07s，独立 render_full_report.json，未发现明显穿墙。
- 可编辑 Blend：I:/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/WAR105_Studio11_StrongTruckDolly_6s.blend，SHA256 dd36d4b053c2479513ac1537f8047740f5ad1ab8ac2eef74a748b250aa9a271b。
- 正式 Blender 输入视频：I:/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4，ffprobe 141帧/24fps/960x540/5.875s，SHA256 b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2。
- Blender Hive lease ea56619d-45b7-49dc-b170-07844c452728 已正常释放，且 occupancy 空。

## H3 三组固定条件与编辑要求
共同：以上 Blender 视频为唯一 Video1；141帧、5.875s、seed34001、8steps、1024×576、无图片参考、只变 Prompt。独立请求/Hive租约和实际 ComfyUI History；有异常不重复提交。
- A_wabisabi：全屋极明显改成日式侘寂，木/石/麻/土墙、低矮家具、墨画、手工陶器，保持门洞、窗户、镜头路径。
- B_coffee_bar：右侧餐厅全部餐桌餐椅改成专业咖啡吧台、意式咖啡机、磨豆机、杯具、糕点展示和吧椅；保留左侧客厅、门洞与连续运镜。
- C_cyberpunk：整屋未来赛博朋克客厅，全新的深色科技墙板、霓虹与全息屏、新家具、雨夜城市窗景，保持宽泛的房间拓扑和镜头路径。
- 三组完整 Prompt/Workflow/execution_freeze 分别冻结在同名子目录。prepare_h3.py 与 execute_h3_once.py 为复现入口。H3 结果以真实 History + 视觉抽帧验收，不以提交成功代替。

## 独立 Canvas 项目（不修改 Unity）
- Canvas Web 3000 / Agent 17373 / Gateway 8190 HTTP 200。为了避免写入仍在使用的 Unity WAR-113 项目 U9Eo7EWito0VsM0xKkhBR，新建不同项目 rfhwTAgLAH4xwzA71ryEU。
- 画布正式标题已回读：WAR-105 · Studio11 高斯大运镜与 H3 强编辑 A/B/C。
- URL：http://canvas.localhost/canvas/rfhwTAgLAH4xwzA71ryEU
- publish_canvas.py 在调用前确认 Canvas Agent 目标 projectId 与 connected clientId，稳定 nodeId，只追加缺少节点并回读。初次已发布标题 + 原生视频2节点，见 canvas_receipt.json；后续 A/B/C 成功后各追加视频。
- 不制作 HTML；不启动额外浏览器或多 Agent 修改同一个项目。使用 Chrome 已有 Context 通过 UI 创建项目，其余节点通过 Canvas Agent 正式 HTTP API 写入。

## 实际阶段状态（2026-11-22 14:50）
- 已完成：Eric/DCR/服务/GPU预检、Studio11 更大侧移+前推镜头的首中尾机位 QC、Blender 141/141 帧、编码与 SHA、独立 Canvas 新建/命名/源视频发布。
- 已提交 H3 A_wabisabi 唯一真实 POST，promptId 6de4abbb-5972-4f8e-be9a-751f9c5bd32b，14:50:03 +08，Hive lease a77ec923-6f18-4fa3-84ed-e58482d58c56。当前继续运行；真实结果按 A_wabisabi/outcome.json 判定。
- B、C 还未提交，不可写成已成功。将按顺序执行。

## 来源和归属
上轮已验证资料：docs/validation/WAR-105/studio11-h3-20261122/README.md。H3视频语义专项：docs/validation/WAR-108/README.md。本轮属于 WAR-105；WAR-108 只交叉记录新观察。用户要求更强视频编辑，不授权修复旧混元庭院 PLY。
## A_wabisabi · 真实执行与视觉验证（PASS）
- 2026-11-22 14:50:03 +08 唯一真 POST：ComfyUI promptId 6de4abbb-5972-4f8e-be9a-751f9c5bd32b；History success/completed，耗时276.1s，输出 A_wabisabi/A_wabisabi_H3.mp4，SHA256 4a608ac2468cd1f59545b8a917fcb66c188cb4f52f7f506b554a1611b78c36e4。原输入 SHA b440f6d74a4c19251bb2c24fa09feb7af89037bff44a15a26ee05599d081e6f2。
- Hive lease a77ec923-6f18-4fa3-84ed-e58482d58c56 已 release，leaseAbsentAfterRelease=true，未重试。真实 Prompt SHA d9787a2f11c02a2ea7f962ba79f692b0b374da8153949412b94571e50cf6906c；Workflow SHA a8dc73490c20b1792071c74e1bd53d71d3c7bdcdd10f2c417a95f388ebde48e6。
- 视频 QC：A_wabisabi_compare_5times.jpg，按0.2/1.4/2.6/3.8/5.4s同时间对照。墙面改成暖色土墙、深木柱/门框、障子门、水墨挂画、竹编吊灯和木质家具；沙发与餐厅功能分区仍可辨，视觉风格大幅改变，不只是调色。整体相机横移+前推趋势连续，不能宣称逐像素结构/窗口位置完全锁定（尤其部分开口/窗格被模型主动重建）。
- 已经通过 publish_canvas.py 真正发布到独立 Canvas Project rfhwTAgLAH4xwzA71ryEU，新增稳定 ID war105-strong-A_wabisabi，画布回读3节点（标题、Blender源视频、A视频）。

## B/C 当前顺序
- B_coffee_bar 于2026-11-22 14:54:58 +08一次正式 POST promptId a63ad2d6-8b5a-41ee-9a57-3b9658f8bbe2，等待真实 History；C_cyberpunk 尚未提交。不得报告这两组已完成。
## B_coffee_bar · 实际执行与视觉验收（PASS）
- 2026-11-22 14:54:58 +08 唯一真实 ComfyUI POST，promptId a63ad2d6-8b5a-41ee-9a57-3b9658f8bbe2；History success/completed，执行246.5s，真实输出 B_coffee_bar/B_coffee_bar_H3.mp4，SHA256 75555315850690352b2b56c54fcacb4fc5f978ad76ca13bda72f0e953627e9d6。
- Hive lease b8377dfa-e05a-486b-a8ab-5277df4f9686 已 release，leaseAbsentAfterRelease=true，工作流未重复提交。与 A 同一视频/seed/8step/141f，无图片参考。
- 视频视觉 QC：ABCD_3cols_5times.jpg，Blender/A/B 三列 × 0.2/1.4/2.6/3.8/5.4 秒；原来的深木色桌子与整套餐椅消失，右侧变成白色+木制吧台、三张高吧椅、真实双组咖啡机/磨豆机、杯架和菜单牌。所有时点吧台与设备位置连续、透视基本稳定；左前景沙发、墙画和开口保持大体一致。对象组合与功能性替换 PASS，但不是保证设备品牌/操作面板功能、绝对米制或逐帧零漂移。
- 已通过 Canvas Agent publish_canvas.py 增量发布稳定节点 war105-strong-B_coffee_bar，同项目 rfhwTAgLAH4xwzA71ryEU，回读四节点（标题+Blender源+A+B），未触碰 Unity WAR-113。

## C_cyberpunk 当前真实运行
- 2026-11-22 14:59:21 +08 已提交唯一 ComfyUI POST，promptId caf668d0-d99c-4bbb-8fc3-f5c8a2712f1a；Hive lease d058657e-8a22-4714-913a-d7a8e68ccf81。此时推理中，尚未视为成功；结束后按真实 History 和多时点 QC 收口。
## C_cyberpunk · 实际执行与视觉验收（PASS）
- 2026-11-22 14:59:21 +08 唯一真实 ComfyUI POST promptId caf668d0-d99c-4bbb-8fc3-f5c8a2712f1a；History success/completed，实际执行286.6s，输出 C_cyberpunk/C_cyberpunk_H3.mp4，SHA256 c855ee6c568455d8e0b7d37a76b4ec88177857f0f5fc9ab5e99d3e77f8f90d25。
- Hive lease d058657e-8a22-4714-913a-d7a8e68ccf81 正常 release、leaseAbsentAfterRelease=true，无二次POST。输入与 A/B 完全相同，seed34001/8steps/141f/无Picture。
- 同时点抽帧：ABCD_4cols_5times.jpg，原片/A/B/C四列 × 0.2/1.4/2.6/3.8/5.4秒。原白色现代公寓整体变为深黑科技面板、青/紫霓虹发光轮廓、全息屏、深色沙发、未来圆桌与雨夜城市窗景。五时点均能看到多景深推移和新世界空间；改动确实超越调色。但原本门框/窗的位置和家具形状被大幅重新设计，镜头空间运动基本跟随而非严格匹配源像素、真实3D几何/零闪烁尚未证明。
- 完整 MP4 1024x576、24fps、141帧、5.875s，音轨及声效不作为本轮验收重点。

## 总结｜同一 Video1 的三组强编辑实际结论
| 组别 | 激进改变是否发生 | 源空间/镜头保留观察 | 限制 |
| --- | --- | --- | --- |
| A 侘寂风 | PASS：整屋风格/结构材质和家具改变 | 一镜到底推进趋势保留、客厅/餐厅分区可辨 | 窗门框架存在再构造 |
| B 咖啡吧台 | PASS：原木桌椅整套替换为专业吧台、咖啡机、磨豆机、吧椅 | 左客厅和中间门洞保留较好，主要变更限定右餐厅 | 设备细节、空间绝对尺寸未经验证 |
| C 赛博未来风 | PASS：整屋世界观与家具建筑语言彻底变化 | 横移/前推趋势保留、分区空间变为相似功能的未来两区 | 原场景可识别性最低，几何漂移风险最高 |

- 三条 H3 各一次真实提交、同一 Video1、同 seed34001、8steps、141f/24fps；ComfyUI History success，H3执行分别 A 276.1s、B 246.5s、C 286.6s，合计 809.2s（约13.5分钟），不计 Blender 66.07s 与筹备/审阅。没有任何重新抽样或重复GPU。
- 最终通过 ffprobe：原 Blender 960x540、三条 H3 全是 1024x576，四条视频均 141f/24fps/5.875s。Hive Resource occupancy leases={}、occupied=[]，ComfyUI /queue running=0、pending=0。源 PLY 没有变；本实验改的是视频而非高斯点云。
- 所有输入输出、SHA、完整 Prompt、Workflow、/history、Hive租约和错误记录在本目录；ABCD_4cols_5times.jpg 为真实媒体的五时点多组 Agent QC，不能代表全文档逐帧0瑕疵，也不测跨seed的成功率。
- **正式 Canvas 已发布并回读 PASS**：http://canvas.localhost/canvas/rfhwTAgLAH4xwzA71ryEU 。标题、Blender源片、A/B/C 三条 H3、一一对应4个审阅文字节点，合计9节点；脚本 publish_canvas.py 与 canvas_receipt.json 记录稳定ID、projectId、节点数。独立新画布，不触碰 Unity WAR-113；未生成 HTML。
- 推荐下一轮研究：在相同强运镜中严格限定可编辑范围/几何锁定，或者让一个人物移动穿过被完整重新设计的空间，从 H3 的语义一致性跨到导演可控度。应先让用户观看四视频确认，不自动叠加新的 GPU 作业。