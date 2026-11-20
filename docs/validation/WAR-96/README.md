# WAR-96｜《错过的钥匙》Scene Layout B0/B1 基线验证

- 日期：2026-11-18；机器：Eric（WSL + Windows Blender 5.2.3 LTS）
- Linear：WAR-96；任务状态：执行基线完成，等待用户视觉审阅。
- 工作范围：B 结构化提案优先；A 单张图片仅后续选择性对照。无人物或人物代理、Rig、动作、H3、ComfyUI、付费 API、GPU、模型下载、生产源代码修改。
- **证据属性**：低模程序化代理技术验证，不是正式 Director Plan 或影片质量验收。

## 一、已接受的技术决策

B：剧本空间约束→Agent 结构化 Scene Proposal→复用 Eric 现有 production.layout.compile_layout→单一 Blender .blend→主视/反打/俯视+遮罩+轮廓。场景图与米制假设在批准前只是提案；所有相机从同一三维场景输出。

本次首测仅做房间、北墙长桌、东墙门洞、纸叠、蓝色文件夹、钥匙 K；不运行 A 图片参考路线。depth、normal、精细模型及角色留待后续，不能把独立 AI 正反打当作同一空间的证据。

## 二、输入和编译事实

- 提案：run1/proposal.json，SHA-256 c9fc07d58676b21cde3910dcb2bc510cbd607ff8a51de64ac5333587b5e8853f。
- **候选假设，不是剧本事实**：房间 5.0×4.0×2.8m、墙厚 0.12m；北墙桌 2.0×0.80×0.75m、中心 (0,1.40)；东墙门净宽 0.90m、高 2.05m、中心 Y=-0.55m，无门扇。X 东、Y 北、Z 上。
- 编译源：run1/layout.json，SHA-256 ad40d45fe3c2d6ea9eae4f9aa52a14b281ff2b537b4124da9d20590048484400。
- 编译结果：run1/compiled-scene.json，SHA-256 f9ce8cf9cb074098056736a4e7f166a94217454749d7c9f27fe7720f5815d748。
- 稳定实体 ID：north_table、paper_stack、blue_folder、key_K。桌用 ground support + world relative_to + rectangular lane clearance，三件静物用桌面 support_on 锚点。
- 房壳与东门洞由独立最薄参数化构建脚本添加；不属于现有 relation compiler 对物件的完整 mesh 几何检查。
- **重要工程边界**：本次 manifest、geometry profiles 仅绑定自行定义的程序化 proxy 几何，尚无 3D production ready manifest、经实际资产测量的 profile 或正式身份卡。只调用既有 Python 编译器和校验接口，没有把这种 proxy 伪装成可投产资产流程。

## 三、实际运行、失败和修订

使用现有 Blender MCP pool 私有租约执行 bpy 脚本，未直启 Blender executable、未改配置或用户前台场景。Cycles CPU，640×400，RGB 各 5 samples；遮罩色块各 1 sample。原始场景 run1/scene.blend 保存后在同一 MCP 会话中重开，成功核对实例 ID 和编译变换。

**B0 失败证据（保留）：**run1 的三张 RGB 过曝；近纯白像素比例主视 99.5414%、反打 100%、俯视 77.6887%。虽然遮罩可清晰区分桌、纸、蓝夹、钥匙，RGB 不能算视觉通过。

**B1 有界修订（独立版本）：**只调整 area light 700→80、world background strength 0.7→0.32、exposure 0→-2.1，反打机位移至 (0,1.86,2.54)，35→26mm 以改善看见桌面。所有物体 mesh 顶点签名、位置与旋转保持不变，复核成功。run2/main.png、reverse.png、top.png 的近纯白像素比例均为 0。实际人工观察：主视和反打能辨识三件静物并呈左右对应反转；俯视能看到房间、北桌、门洞与道具；但低采样噪声明显、钥匙小，不构成导演视觉质量 PASS。

| 检查 | 本案观测 | 判定 |
| --- | --- | --- |
| 实例与编译变换 | 四个编译实例与实际 Blender 变换一致 | 有限 PASS |
| 桌支撑地面 | AABB 底面距 Z=0 为 0m | 有限 PASS |
| 纸叠/蓝夹/钥匙支撑 | 三件 AABB 底部距桌面顶部 0m，XY 在桌面内 | 有限 PASS，不是 full-mesh 接触/物理稳定证明 |
| 东墙门洞 | 生成开口净宽 0.90m | 有限 PASS，无门扇 |
| 指定矩形 lane | 桌边缘和 lane 平面间隙 0.10m | 有限 PASS，不是全程路径连通证明 |
| 角色排除 | 无人物、代理或 Rig | PASS |
| B0 RGB 视觉可读性 | 严重过曝 | FAIL，完整保存 |
| B1 三视与色块遮罩 | 来自同一 .blend；RGB 可读，噪声明显 | 有限 PASS |
| B1 轮廓图 | 从遮罩做二维边缘提取 | 可用的轮廓预览，并非真实 hidden-edge |
| B1 保存重开 | 同一 MCP 会话重开后检查 mesh 签名 | 有限 PASS，不是独立新进程复核 |
| full-mesh 碰撞、真实资产身份、完整通路、depth/normal、真实用户审阅、A 图片效果 | 未验证 | UNKNOWN |

**技术告警：**两次成功执行的 MCP 会话在断开清理时都报告 Windows PowerShell SIGTERM 警告。B1 第一次客户端初始化卡住，终止自己的隔离会话后第二次成功。不得描述为“生命周期全绿”；未关闭或操作用户前台 Blender。

**遮罩精度边界：**semantic color mask 是 Blender 材质发光色预览，可能受色彩管理影响，不是可用于像素级检测的 integer Object ID AOV。outline 是从遮罩边缘推导的二维可见轮廓，不是隐藏面线框或独立图像模型。

## 四、证据与哈希

| 文件 | SHA-256 |
| --- | --- |
| run1/scene.blend | 7d6d00a9451c62e7657584dcfc2877cbea844a2fc355fd1f3b2be9a5e311b33b |
| run2/scene.blend | 4f1379486f678a5017a11ef0ca029f37ae6285f340a4830e14a575e626f72aa3 |
| run2/contact-sheet.png | 7669e1c846ae1325289853bc9255319b8ae63bea9c6a5a81f320a0cc02a9049e |
| run2/scene-report.json | d49766ec95447d6760ecbd9a32b1ab36c939246c2cc1be2e5d0ae34cbd99418e |

run1/scene-build-report.json、run1/image-qc.json、run2/image-qc.json、MCP 会话 JSON、日志、所有 RGB/遮罩/轮廓原图与两版 scene.blend 均留在 Eric 的 docs/validation/WAR-96/；scripts/ 下为原始 Python 执行/审计脚本。run2/contact-sheet.png 包含 3×3 九张图的单张审阅拼图。目录 .gitignore 排除本地二进制 PNG/blend/log（并未删除），文档/脚本仍在工作树，**没有 commit/push 或异机备份**。运行脚本拒绝覆盖旧 run1/run2，后续实验须新版本路径。

## 五、结论及审阅门控

第一版 **B 静态基线技术可行（限定）**：在不新增外部大型依赖的情况下，让现有关系编译器提供可追溯物体位置，再从同一 Blender 场景生成可编辑灰盒和多视角审阅材料。此结论仅涉及**从结构化约束进入 Blender 的能力**，并不说明 Agent 自主布局的美学合理性、图片理解或专业导演构图已通过。

下一步：用户先审阅 run2/contact-sheet.png 的比例、桌面布置和反打可读性；若同意，再择一张可用的场景创意参考图，单独执行可控 A 提案对照，比较与 B 相同身份/约束下的布局合理性、修订量与成本。不在本任务中自动改 production Schema、Director Skill、Canvas Agent，WAR-35/37/42 不受影响。


## 六、2026-11-18 · 已发布到真实 Canvas Lab 画布（用户请求）

用户要求直接把 WAR-96 结果放到画布，缺少专门节点时使用 TXT 和图片节点。按 Eric docs/agent/canvas-agent-remote-control-20261112.md 的正式入口，使用 Canvas Agent 已连接的网页画布与 `POST /api/tools` → `canvas_apply_ops`（不经模型生成工具）。

- 目标画布 Project ID：`BjDW-xgNb_3E5WpH1QZj3`，即已存 WAR-37／WAR-42 审阅节点的真实画布；本次未新建或覆盖项目。
- 只追加 **9 个 native image 节点**（三视：main/reverse/top × RGB/semantic_color_mask/outline）和 **2 个 native text 节点**（判定与局限），统一前缀 `war96-b1-review-20261118-`；布局在旧节点右侧 x≈3180–4300，y≈75–1700。
- 图片来源 `run2/*.png`，发布时转为 640×400 JPEG data URL 并记录原 PNG SHA-256 / 实际发布 JPEG SHA-256。此举是画布原生图片导入，**不是新图片生成**；Eric 原 PNG 和 .blend 保留不变。
- 写入前后调用 `canvas_get_state` 复核：节点 **12→23**，11 个新增 ID 均存在，原有 12 节点的 ID、类型、标题、位置、metadata 逐项保持不变，连接数不变。Canvas viewport 移到新审阅区域 `{x:-1400,y:-15,k:0.55}`。
- 所有新节点标记 `studyOnly=true`、`formalApproval=false`、`candidateVerdict=REVIEW_PENDING`。图像工具回读只保留 data URL 前缀并截断，**无法用 API 独立还原浏览器实际展示的完整 JPEG 字节**，所以不得称像素级 UI 展示复核通过。
- **原始调用、全部 ID、文件哈希与核对证明**：`canvas-publication.json`，SHA-256 `0e0cb97f77a2a28abd36d097e5f9a1584d7c58ff911f6d65dcf1a17340d1c8f5`；可复核脚本 `scripts/publish_to_canvas.py`。
- 未更新 WAR-37／42 原节点，未触碰其正式批准/候选状态，未修改 Canvas Agent 生产代码；研究文档和脚本仍仅 Eric 本地，尚未 Git commit/push。

**下一门控**：用户直接在 Canvas 上审阅真实三视、遮罩及物件比例与位置，提出局部修订；画布展示不意味着自动通过 Scene Layout 的美学、角色走位或导演质量验证。A 单图提案对照仍未获授权。


## 七、2026-11-18 · A1 单张图片引导布局（新增的真实能力检验）

用户批准进入「图片→Scene Proposal」下一轮；依据 `image-guided-a1/README.md`，使用现有本地 Qwen Image 2.1（`qwen-image-v1/general`）只生成 **1 张 1024×576 / seed 96111802** 的办公室参考图，PNG SHA-256 `ee02e80157f45940b6825a2c1ce89b3a13981095bc13ac9a47cf943e888846ca`，单次提交完成后 gpu:0 租约由执行 Codex 显式释放。另起只读 Codex **只附上图片，不给原提示词与剧本**，视觉提取为 **7 类物体、8 条候选关系**（含一条可能反向的前后关系）。

**可见进步**：桌、椅、柜、搁板、纸和蓝色平物构成比例较自然的办公室。**关键失败**：视觉 Agent 判断门与桌处在同一面后墙，不能证明《错过的钥匙》的北桌/东门；银色钥匙 K 无法从像素可靠识别。绝对方位、隐藏面和米制尺度未知，不能因原生成提示词提到了钥匙而将其写成「图片中观察到」。

后置判定：`image-guided-a1/scene-proposal-a1.json` SHA-256 `a61d730f6c1b27a5b42dc776cf3c1a4b3321a8ebed964f26333faf33af1c3d2e`；`image-guided-a1/comparison-a1.json` SHA-256 `5410682c8dd9c36d3d09800c6630f36c404da31f24e177f4e94a4fe098bcc9f6`。**`COMPOSITION_ONLY_NOT_APPROVED_FOR_BLENDER`**，不误将图片的创意合理性当作剧本空间真值，不再跑旧 B0 实验。

已按用户 Canvas 工作方式向同一画布追加 **1 图片 + 2 文本**（23→26 节点），原 B1 和 WAR-37/42 节点保持不变；发布凭据 `image-guided-a1/canvas-publication-a1.json` SHA-256 `9c4e593a972d3774c0c854a2041cd35c482cb4d04b65f3c528a5d48747a45673`。下一门控请用户在画布直接判断图片布局与东门/K 冲突后是**定向改一张图**，还是先由剧本约束纠偏得到融合版 Proposal；两者都尚未执行。当前未修改 Director Plan 及正式 Canvas 工具/3D 生产代码。


## 八、方案 X / X1 首轮一致性参考体（2026-11-18／19）

用户进一步确认：图像生粗三维模型的作用是提供**位置、体块比例及多视角几何一致性参照**，不要求直接成为 Blender 生产资产；三张独立生成的正反打/顶视不作为主线，而是从共享三维参考产生多个视角。详细执行记录及原始代码、截图、OBJ、SHA 见 **`consistency-x1/README.md`**。

结果分开判定：现成 DA3 Base 权重和 `depth-guided-scene-layout` Skill 已在 Eric，**不需要安装/再造**；但本轮 ComfyUI 当时只有约 7.9GiB GPU 空闲，DA3 新样本没有提交/输出。CPU 备选版本已利用 A1 图片可见物体与粗 ROI 估计，生成「原图同墙门、无钥匙」与「剧本纠偏东门、补 K」两套**假设的盒体 OBJ**；各套从同一体块输出四机位 RGB/8bit/16bit 深度。此为 CPU NumPy Ray-AABB 渲染，**既不是 DA3 图像深度，也不是 Blender 原生 Z 渲染**。Blender MCP 受 Blender 5.2 compositing 兼容和连接初始化影响未形成可验证 .blend。Canvas Lab 已追加 4 图 + 1 TXT（26→31），保留旧节点。最重要的缺口仍是**从原图自动恢复可信的尺寸、位置及可核验的 DA3 GLB 并让 Blender 摆位**，不能将本阶段算为方案 X 最终完成。

## 七、X2（2026-11-19）：布局约束的真实 Qwen 单图及 Canvas

本轮获得用户对 X2 的明确实验授权，沿 X1 结构化剧本融合布局制作 CPU 北上俯视/西南主透视控制图，实际核验 Qwen Image 2.1 `general` 双参考输入，通过 Eric 4090 上的真实 Hive 租约与原生 ComfyUI API **仅生成一张** 1024×576 / 8 step / seed 96111802 的图片。PNG SHA-256 `f1d7904f099b0d711d27d8c8566f04a61841a8e3bec07921c37e29087267e5f5`。前置 workflow wrapper 缺真实 Codex host ID 而在提交前退出；随后原生 API 一次成功，租约已释放，历史失败证据全部保存。未 H3、未改生产代码。

真实图像与先前 A1 逐项复核：北桌与东侧正交墙的唯一门可辨，桌面白纸/蓝夹/唯一银钥匙 K 可见，次要家具、通道基本可读；但 CG 感比 A1 强，单张图不证明 3D/米制/隐藏面与真反打，且两轮 prompt 发生变化，不是严格因果消融。**X2 图像级有限 PASS，用户正式审阅待办，WAR-96 仍 In Progress。**

新增 Canvas Lab 原画布控制图/说明 31→37、真实图与对照/说明 37→41，回读确认原全部节点及连线均未变，预览不是独立浏览器像素复核。**详细权威证据**：`controlled-x2/README.md`；原 workflow、权重 SHA、图片源和原始历史与 Canvas 发布清单均在同目录。仍仅 Eric 本地、没有 Git commit/push。

## 八、2026-11-19 · Canvas 实验编号与 X1 显存阻塞复盘

用户要求画布里每组测试有**唯一递增的数字**，能通过数字指代实验，并单独显示大号数字和标题。本轮使用正式 Canvas Agent API 仅追加 TXT，不改生产代码：**001–006 六组，原 41 节点 → 53 节点（12 张新 TXT）**；原节点/连接原位保留并经 API 回读核对。**007 预留给下一个独立实验**。权威注册表与发布脚本：`canvas-index/experiment-number-registry-v1.json`、`canvas-index/publish_index_v1.py`；背景与后续编号规则：`canvas-index/README.md`。编号仅在当前共用画布内唯一，不等同 Linear Issue ID。

同时复盘上一轮 DA3 Base“显存不足”：X1 **没有 DA3 推理 OOM**，是空闲显存约 7.9 GiB 小于保守的 15 GiB 门槛，于申请 Hive 租约和提交前主动停止。之后 X2 验证 ComfyUI 存在大量空闲模型缓存，队列空、Hive 无其他租约，持本任务 Hive gpu:0 租约使用正式 `POST /free` 后空闲显存恢复约 17.3 GiB、再到 22.3 GiB，Qwen 单张运行成功并释放租约。此前 X1 没做缓存清理，因此不能据 X1 的数值断言 DA3 Base 在 24GiB 4090 上无法运行。至于 X1 当时的实际显存组成，没有精确历史进程快照，不能宣称 100% 就是相同缓存。**应按模型实际显存需求评估，勿沿用对所有模型一刀切的 15 GiB 阈值**。ChatGPT→DCR 直接运行仍须使用真实 Hive 租约；旧 Comfy Skill runner 因缺 Codex/Pi host ID 曾在提交前失败，X2 经原生 API + Hive 真租约实现，不得伪造 host ID。详细证据保存在 `controlled-x2/README.md` 与上述编号索引文档。

## 九、007 / X3：真实 DA3 Base 深度/GLB → Blender（2026-11-19）

沿用 006/X2 冻结 Qwen 场景图（SHA `f1d7904f…e5f5`），不重新抽图、不运行 H3。经 Hive 真 `gpu:0` 租约、ComfyUI 0.44 与本机已有 DA3 Base fp16 mono 504px 单次提交成功，得到真实 `depth.png`、`confidence.png`、`surface.glb`；结束后 queue 空且 lease 确认释放。GLB 142,802 顶点/281,980 三角形，为 **单图可见表面**，非完整房间或米制尺度；手工 ROI 可见地板／北墙、东墙近垂直，桌面近水平（详见目录分析 JSON）。

Blender MCP 已实际导入 GLB，并在独立 `.blend` 中把其参考集合与 X1 冻结剧本融合白模分开，完成主视／反打／俯视双组 6 张实际渲染。前两版 GLB 预览坐标错误、一次 MCP 初始化超时与清理 SIGTERM 均保留；第三版修复后保存成功。白模的北桌、东门、纸／蓝夹／唯一 K 及支撑是 **X1 结构化脚本约束**，不是 DA3 对单图自主恢复的身份或可信米制几何。DA3 反打显现折面、缺面，隐藏面与同一物理 3D 布局一致性未通过；Blender 原生 Z/整数 ID 与独立摄像机重投影未测。

已通过正式 Canvas Agent 向同一画布追加 007 的 6 个图像节点（47→53），旧节点/连线完整保留；未新增独立编号/标题 TXT。**正式 Agent 尚不支持创建 Markdown 插件主节点**，用户可在浏览器手动创建后将 007 标题/摘要放进去；该展示阻塞不影响技术测试结果。实验编号注册表升级：007 已分配、下一个 008。完整 SHA、工作流、Hive/Comfy/Blender/Canvas 原始证据及最终评价：**`docs/validation/WAR-96/da3-blender-007/README.md`**；本轮仍保持 WAR-96 In Progress，无生产代码/Skill 修改。

## 十、2026-11-19 用户对 006／007 的正式审阅与后续验证设计

### 用户观察（不等于客观量化结论）

1. 在当前画布位置未看到 **Qwen 的两张参考输入图**。
2. 直观感觉**参考输入效果不理想，提示词生成可能更好**；此为重要候选结论，当前不能归因于参考输入机制，因为 A1 与 X2 的 prompt、reference 都有变化，不是同 prompt 消融。
3. **DA3 大块结构可辨，但小物体容易丢失；俯视略有形变**。这与 007 的大平面角度有限 PASS、单图 GLB 反打/俯视折面缺失相符；需再选独立案例，不把此次视觉判断扩展成所有图像的统计规律。
4. **椅子的朝向应朝向桌子，当前白模反了**；适合让 Agent 在冻结副本上提出候选修订并可视审阅，而非更改 007 原始证据。

### 本轮核查后的新增事实

- **两张真实输入已存在于 006**，而非未提交：节点 `war96-x2-controlled-20261119-perspective-input`（主透视）、`war96-x2-controlled-20261119-topdown-input`（北上俯视），原 PNG 为 `controlled-x2/references/perspective-control.png`（SHA `842a925d2b5d2797db6afdab5431db0c0954b8c9fb2945dbde94f9652ac919ea`）与 `topdown-control.png`（SHA `c7581d0423c3794abe947835528f4a0cf998446480c810e8aa3bda9cd5dc47d8`）。原 ComfyUI workflow 的 `TextEncodeQwenImage21.inputs['images.image_1/2']` 分别实际连接 `ref_0/ref_1 LoadImage`；**接入正常不等于参考约束有效**。两输入位于 006 布局 x≈8800、9730，而当前 007 发表后 viewport 在更右侧，因此用户不易看到；展示设计需要输入/输出在同一审阅视野可直接对应。
- **已发现控制图生成脚本的具体错误**：`controlled-x2/scripts/build_control_refs.py` 俯视图绘制椅子时写入 `if name=='visitor_chair' and o['box_min'][2]>.4:continue`；X1 两个 `visitor_chair` 盒体的 `box_min.z` 分别为 **0.43 与 0.48**，因此椅子两部分全部被排除，俯视参考根本没有椅子。原图/代码与 SHA 保持冻结，不回写、不篡改 006。
- **白模方向问题的可追溯来源**：X1 `reference-layout.json` 的椅子座面 Y≈0.02–0.54、靠背 Y≈0.48–0.54；北桌 Y≈1.22–1.98。靠背反而比座面靠北，模型面朝南、远离北桌。此结论针对**X1 剧本融合白模**，不能错误地归因于 DA3 从 Qwen 图推理的椅子朝向。正确关系：椅子座面在桌南侧，靠背在座面南侧，椅子面朝 **+Y 北**，目标是 `north_table`。
- Qwen X2 真实 prompt 含有强烈的北桌东门、唯一 K、访客椅在桌南侧约束，另附两张灰盒参考并明示不可复制灰盒外观。其 CG 感有多种可能原因，未经严格对照不能定论。

### 后续实验 008 候选方案（**设计，不自动占号／不提交生成**）

**P0：不使用 GPU，先修证据和交互。** 不删除或重建 006/007；在下一次 Canvas 整理时用现有主实验节点/媒体分组机制并排显示原参考①、②、真实输出及对照，避免重复标题 TXT。以 X1 JSON 复制一个候选版本：调整椅子靠背至座面**南侧**、保留桌/门/纸/蓝夹/钥匙冻结位置，按正面矢量朝向桌子校验（前向向量与 chair→table 连线正夹角接近 0），自动化检查「仅一个 K、支撑、东门与通道未破坏」，同一 Blender 相机渲染 before/after。用户可以在画布审阅并批准/拒绝局部修订；不改源白模、生产代码或原始 Skill。修复俯视图的椅子过滤错误仅在**新实验脚本**中做，冻结原控制图与结果不动。

**P1：Qwen 对照归因。** 先从已经写好的空间契约准备一份**完全相同、与是否使用参考图片无关**的主提示词，固定模型/采样/尺寸/seed；对同一场景比较 A **仅文字** vs B **同一文字 + 修正过的两张控制图**。不把附加 reference role 说明嵌入一组却不给另一组，防止混杂。两张图各只生成一次；检查北桌、东门唯一性、椅子功能方向、通道、纸/蓝夹/钥匙 K，以及照片自然度，明确主观项和硬约束。若参考图不能带来结构净收益或仍引入 CG 风格，则**默认采用文字提案优先**，参考图只做局部空间辅助而非默认必传。

**P2：至少另一独立场景验证泛化**。在 P1 通过/具有区分力后，才用另一组房间布局（例如桌/门相互位置变化、另有小物件）重复 A/B 两条件；不要以一次 X2 输出确定普遍规律。最多先做 2 个场景×2 条件，结果不清楚再讨论扩展 seed/案例。每次 GPU 调用先 Hive inspect/真租约、队列检查，保存原 request/workflow/seed/history/SHA，且不运行 H3。

**P3：DA3 按价值选择性复测**。仅对 P1/P2 有代表性的 1–2 张图做 DA3 2.5D 可见面，不需要对每个 Qwen 图重复。分开报告**大平面方向误差、桌椅尺度/相对前后顺序、俯视变形、道具 ROI 保留程度**；细小道具身份仍以 Scene Proposal 和用户审阅为准。若缺真实相机/尺度锚，必须称“假设单位”，不得声称跨视角真实 3D 一致性通过。

**决策准则**：保留「结构化关系约束 → 可编辑 Blender 白模 → 相机多视图」作为可靠几何骨架；Qwen 用于真实感与视觉创意，可由对照结果决定是否引入布局参考；DA3 用于可见面的几何提示和异常检测，不负责隐藏面、微小道具语义和完整门洞/通路拓扑；方向、支撑、身份、唯一性改用语义约束＋Agent 候选修订审阅。

本轮仅记录反馈与候选方案，**不运行新 Qwen/DA3/Blender，不更新生产代码，不占用 008 编号，不修改用户当前 Canvas 视角**。下一轮实际运行前复核 Canvas Markdown 主节点能力/替代展示方法。

## 十一、2026-11-19 · 用户确认 008 改为全链路画布实验（待新对话执行）

**新执行契约**：所有实际输入（prompt、参考图、结构化布局、workflow）与结果（Qwen A/B、DA3 深度/置信/GLB、Blender 多机位）、每次 Agent 修改前/后及理由、阶段开始/结束/真实耗时，都需可在同一画布完整追溯；源证据和 SHA 按 Eric 本地文件冻结，旧 006/007 不覆盖。008 先验证 Canvas Agent 能否按原要求维护主 Markdown 节点、依赖关系及过程可视化；展示能力阻塞时先记录，不为了编号另建标题 TXT，也不直接消耗 GPU。

**权威新实验设计与阶段时间契约**：`docs/validation/WAR-96/experiment-008-plan.md`；长期展示规范：`docs/agent/canvas-experiment-presentation.md`。新案例默认小型会议室、中央长桌、东门、四椅朝桌、红杯与小笔，包含 Qwen 同提示词 A/B、代表性 DA3 和 Blender Agent 候选修订，最终从输入、版本到时间完整展示。**这里只完成设计与接续文件保存；008 编号还未正式登记，未调用 Qwen/DA3/Blender 生成，WAR-96 继续 In Progress。**


## 十二、2026-11-19 · 008–012 真实实验与分层恢复 SOP v0.2（前述计划已执行）

**本节覆盖上方 §十一的历史“008 尚未执行”快照**：008 已完成 LC1/LC2 真实 Qwen 图对照与 DA3/Blender 初步验证；009 会议室、010 办公桌、011 客厅、012 餐厅均实际开展大结构/小道具分层恢复研究，当前实验编号注册表下一号 **013**。历史失败及用户未批准状态保持，不回填覆盖旧证据。

**长期操作手册的唯一权威入口**：`docs/agent/scene-layout-layered-recovery-playbook.md` **v0.2（研究级候选）**，S0–S8 阶段门槛和 O 图像直接观察 / D 相对深度 / A Agent 位置假设 / C 剧情硬约束；**经验账本** `docs/validation/WAR-96/layered-recovery-lessons.md`（L001–L010）。不将本文的状态摘要作为操作手册副本。模型/资源遵守 `docs/agent/hive-comfyui-dcr.md`，画布展示遵守 `docs/agent/canvas-experiment-presentation.md`。

**冻结试验入口**：
- 008：`experiment-008/layout-control-lc1-v2/`、`experiment-008/layout-control-lc2/`。
- 009：`experiment-009-meeting-props/README.md`；010：`experiment-010-office-props/README.md`；比较 `layered-recovery-009-010-review.md`。
- 011：`experiment-011-living-props/README.md`；012：`experiment-012-dining-props/README.md`；比较 `layered-recovery-011-012-review.md`。
- Canvas 实验号注册：`canvas-index/experiment-number-registry-v2.json`；阶段耗时、SHA、ComfyUI/Hive、Blender/canvas receipts 在各例目录。

**本阶段已确认**：两个新场景通过同一套 S4/S5/S6/S7 研究脚本复用；小道具稳定独立编辑与受控状态变化的功能性测试有限通过，真实多机位及 Canvas Agent API 发布回读通过。**没有通过的**：011 遥控器被杂志遮挡次序与 Prompt 相反，012 第四椅不能从像素确定（由 C+A 补建）；早期 009 椅子分组、010 关门偏差也已记录；公制几何恢复、真正 mesh/person Blocking、导演视觉批准及用户浏览器像素均未验证。011/012 的阶段发布为事后补齐，不是实时同步。当前 Canvas 实测 **146 节点、69 连接**，Hive 0 租约、ComfyUI 0 排队；无 H3 或生产代码修改。

**下一步优先**：013 验证边运行边发布、真实浏览器显示/互动审阅、关键道具遮挡标记与真实人物/摄影机 Blocking。当前研究文件及媒体仅 Eric 本地，Git/远端备份不得假定已完成；WAR-96 仍 In Progress。

## 十三、2026-11-20 · 013/014 分阶段实测与多窗口分叉风险（覆盖 §十二的旧状态快照）

**实际已完成**：013 客厅复用 011 的 Qwen/DA3 冻结媒体，S4/S5 分别建模、保存、发布；不同 Blender MCP 会话重开初始 .blend 并移动遥控器，静止物件矩阵不变。014 餐厅复用 012 冻结媒体，**S3 语义提案在 S4 Blender 运行前独立发布**，明确仅三把椅子 O+A，第四椅 chair_right_far 为剧情约束 C + Agent 假设 A；后续初始/移动版 Blender 与 S6 代理审核通过。014 的 S5 首次因脚本残留 013 编号断言失败，保留失败证据后修复，再独立重开成功。

**最新实验登记**：注册表已分配 014，下一号 **015**；WAR-96 共用 Canvas 项目 BjDW-xgNb_3E5WpH1QZj3。**014 在正式 Canvas Agent API 被激活的目标客户端中有 178 节点（本例 16 个）／83 连线**，browser-014/canonical-pwa-after014.png 的 Windows 独立窗口真实像素显示了 014 的 Markdown、Qwen、DA3、S3 来源与 Blender 视图；013 的正式域名画面也已补验。

**新发现的阻塞**：同一个 canvas.localhost 项目的另一 Chrome 客户端仍只有 **162 节点／75 连线**，看不到 014。两端独立状态由 experiment-014-dining-props/canvas-multiclient-divergence.json 证实，浏览器画面对照及 SHA 见 browser-observation-014.json。**这属于多客户端一致性未解决，不可将目标端发布成功等同于所有窗口同步；不得在未备份／比对时刷新或编辑 162 节点旧窗口。**

**权威新资料**：experiment-013-living-props/README.md、experiment-014-dining-props/README.md、layered-recovery-lessons.md（L001–L017）；v0.2 的操作规范仍在 docs/agent/scene-layout-layered-recovery-playbook.md。本轮未做新的 Qwen/DA3/H3，也未修改生产代码和共享 Agent/MCP 配置。**SOP 仍为 v0.2 研究候选，不能宣称端到端稳定或 Director Approved。**

**下一关**：解决正式 Origin 的同项目多客户端状态绑定／同步与旧状态覆盖风险，再做真实 mesh／人物与摄影机走位；必要时把 Canvas 工程缺陷另归 Canvas Lab Rebuild。媒体与两版 .blend 仍在 Eric，本地 Git 提交不能视作异机二进制备份。

**跨客户端一致性工程跟进**：Linear WAR-98（Canvas Lab Rebuild），本研究保持原始复现、客户端比对和画面证据；修复与生产代码回归不在 WAR-96 执行。

## 十四、2026-11-20 · 015 离线人物网格/摄影机检查（不覆盖 013/014）

**014 的真正源输入不变**：015 重用 014 的 14_initial.blend，新增独立研究目录 experiment-015-mesh-camera-blocking/；不运行 Qwen、DA3、H3，不写共享 Canvas，不修改生产代码。WAR-98 已在隔离浏览器证实旧页仅缩放就可能覆盖 178 节点的新数据，故 015 Canvas 发布延迟，不能将“文件产出”当作画布可见。

**实测结果**：隔离 Blender MCP 5.2.3 执行，38 个可编辑白模网格进入 BVH；程序人形 mesh 沿东门至餐桌 75 个离散姿态、摄影机小碰撞球沿单独路径 68 个姿态均未检测到网格表面相交；5 个 35mm 机位的餐巾顶部各 9 个 raycast 样本可见。已保存新 15_blocking_camera.blend、两张实际 Workbench 画面、逐项坐标和 SHA。**阳性对照另行通过**：故意撞桌/椅/东墙 3 次能检出，相应自由点能避让，北墙外看餐巾能检测遮挡。阳性对照 MCP 第一次初始化超时而未运行，原失败回执保留；重新建独立 MCP 会话后成功。

**有限结论**：证明 014 的白模可做真实三角网格的离散碰撞/遮挡检查，但人形是多椭球代理（非真实角色 Rig/走路动画），室内尺寸依然 A 假设，缺少连续时间碰撞、DA3 米制配准和导演视觉批准。014 第四椅的 C+A 证据缺口继续存在。SOP v0.2 研究版不升级；新增经验 L018/L019。

**权威来源**：experiment-015-mesh-camera-blocking/README.md、blocking-camera-plan.json、source-manifest.json、blender_run/mesh-camera-audit.json、blender_run/positive-control-audit.json、两次 MCP 回执和独立 .blend。015 为离线已执行编号，**尚未登记为 Canvas 已发布节点**；Canvas 注册表 nextSequence 暂停在 015，等 WAR-98 安全发布时从该离线编号接续，**不得再将 015 分配给另一案例**。

**下一步**：先完成 WAR-98 旧快照持久化保护及回归，再安全发布 015；随后用真实角色 mesh/动画、真实机位路径和用户导演审阅验证，使研究 SOP 有升级依据。
