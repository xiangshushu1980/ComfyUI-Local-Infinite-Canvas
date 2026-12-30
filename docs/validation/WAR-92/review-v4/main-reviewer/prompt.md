你是 Canvas Lab WAR-92 的独立严格审阅人。必须区分具体 Blender CPU 低模几何代理和实际真人/观众视觉。严查实质时间状态、手/物归属和源约束，禁止自签用户 B 或正式 WAR-35。注意 Blender 旧源 f40 右前臂穿桌与 f41 新姿态衔接可能不自然，脚本里的 owner 是预设而非物理所有权检测。复核林侧移0.4m后周看到文件夹且未先看到 K、T2 K 被盖，f52周发问后 f52-54 停手、f54-58 复抓、f68 第二次显露、f72 林回答完、f76 右手接 K、f82/84 共同接触、f86 周右手独占和 f94 离开。找真实代码/模型错误、数据不能证明的结论，以及是否存在必须用户批准的结构变更。明确建议 limited_proxy_pass / must_fix_measurement / needs_user_structural_approval，不要把通过图像或数据格式等价于真实可拍。
审阅重点：你是主审阅，对两份真实独立意见做证据裁决，不得投票平均。重点纠正误把全帧 lowpoly K 接触近距/owner 为握持完成的过度断言，区分已通过的局部空间条件和原旧姿态 f40→f41 / 真实人物步态未证风险。明确最后结论 limited_proxy_pass、must_fix_measurement 或 needs_user_structural_approval，若要结构性改动必须指出要改变的原 B/Source 事实，否则不需要打断用户。用中文 450-900 字，包含后续最小路径。
两份原始审阅：
**建议：`must_fix_measurement`。** 可以保留局部 `limited_proxy_pass`，但不能据此通过整条动作链、真人可拍性、用户 B 或正式 WAR-35。

本次实际读取了两份脚本，查看了 f52、f68、f82 三张图；f94 图片读取因连接中断未完成。未重新运行 Blender，以下区分代码核查与所供运行数据。

**主要问题，按优先级排列：**

1. **f86“周右手独占”没有独立几何依据。**  
   [生成脚本](/home/sean/projects/canvas-lab/docs/validation/WAR-92/execute-derived-final-v4.py) 的 `ownership(f)` 按帧号直接赋值；[验证脚本](/home/sean/projects/canvas-lab/docs/validation/WAR-92/full-path-verify.py) 又重复同一规则，并直接写入 `proxy_key_owner_transition_count: 1`。  
   更实质的问题是：f82、84、86 的两只右手和钥匙位置完全相同，林到钥匙表面的距离仍为 0.036m。林右手到 **f86 之后**才退出，也没有手指松开动画。因此 f86 相比共同接触态只换了标签，未测出独占。验证甚至将林“持钥匙接近检查”覆盖至 f86，却没有要求此时林解除接触。

2. **“首次显露期间周未见 K”被过度概括。**  
   两个脚本的 T1 双眼射线与摄影机九点检查都只在 **f20** 执行。`54 frames` 指 f41–94，不包括首次显露、再覆盖的完整过程。  
   这支持“f20 两条指定射线被林躯干挡住”，不能支持 f5–20 乃至整个显露窗口都无提前目击。九点还是固定平面网格，不是钥匙完整轮廓、投影尺寸或辨认机会测量。

3. **f40→f41 是未解决的模型接缝，不是已经排除的自然度问题。**  
   f40 林右前臂与桌面有 3 对三角形相交；f41 则直接用固定肩点和另一套 IK 肘部解重建手臂。没有旧姿态到新姿态的连续碰撞、关节位移或速度检查。整数帧无相交不能排除帧间穿越、肘部跳变。  
   此外，代码存在另一处确定的路径接缝：f50 右腕约为 `(0.04963, 0.12, 1.0)`，f51 直接切到 `(-0.01, 0.05, 1.03)`，相邻代理帧跳约 **9.7cm**。这不能换算成真人速度，但说明路径并非处处平滑。

4. **新增周手臂污染了“旧源碰撞”的解释。**  
   `WAR92_ZHOU_R_FOREARM` 是新增圆柱；在 f40 仅设位置，没有先按真实肩肘腕设置长度、姿态。所供 f20、f40 的 5 对桌面相交涉及这个新增占位体，不能归因于原始周角色。  
   同时所有射线一律排除 `WAR92_` 对象，意味着新增周右手、上下臂不参与遮挡判断。交接阶段因此存在明确的遮挡检测盲区。

5. **接近、支承、入画三个判据均不足以替代对应物理/视觉事实。**
   - “持有”测的是**手对象原点到道具表面**的距离，不是手表面接触、夹持稳定或解除接触。周手球半径为 0.055m，所报距离约 0.04535m，甚至可能是道具进入球体；不能解释成自然掌心承接。
   - 文件夹支承主要用包围盒高度、XY 重叠推断，未证明真实接触面、稳定承托以及整个落放过程没有碰拖 K。
   - `frustum=true` 只证明对象原点投影在画幅内，不证明脸、手、钥匙轮廓完整可见或无遮挡。已查看的低模图没有提供真实表情、凝视和抓握证据。

**逐项状态复核：**

| 要求 | 本次能够支持的结论 |
|---|---|
| 林侧移 0.4m，周看到文件夹且未先见 K | 侧移量已编码；f52 双眼近区九点通过，但 f50 已有 7/9、8/9 通道，开放并非恰在 f52。首次显露全时段未目击仍缺测。 |
| T2 K 被盖 | f52 两眼到指定 K 点首先命中蓝夹；不能外推整把钥匙所有部分均不可见。 |
| f52 发问后 f52–54 停手 | 两腕位置保持，支持“代理腕部暂停”；问句本身没有音轨或实际时间核证。 |
| f54–58 复抓 | 左腕插值到预设抓点；f58 距夹表面 3cm，支持接近，不证明抓牢。 |
| f68 第二次显露 | f68 指定头部射线无阻挡；周的指定射线 f60 已无阻挡。应将 f68 表述为揭夹终态／林通道开放锚点，不能断言第二次显露首次发生于 f68。 |
| f72 林回答完 | 只是元数据事件标签；右手仍空、K 原位的代理状态成立，对白完成未测。 |
| f76 右手接 K | 右腕抵达预设 PICK，K 尚未动；f77 起随右腕移动。没有实际接触检测。 |
| f82/84 共同接触 | 两手接近同一钥匙，符合编排意图；共同接触和稳定承接未独立证实。 |
| f86 周独占 | **不成立为已测事实**，见上述同姿态换标签问题。 |
| f94 离开 | 数据支持周根节点与钥匙位移、林留位；没有步态、转身或持握稳定核证，亦不能证明真实离开表演。 |

另一个容易误判的点：K 的名义位置 `x=-0.25` 与钥匙环原点 `x=-0.265` 不必然矛盾，可能只是物件参考点不同；应核对三组件变换，不能仅凭这 1.5cm 差异判定钥匙被移动。

**修复要求与审批边界：**

- 补测完整首次显露至盖稳区间、f40→f41 和 f50→f51 的子帧，以及交接解除接触阶段；报告最小间隙、最大穿透、最坏帧，不能只报空失败列表。
- 将作者预设的 owner 与几何观测分栏；独立检查接触建立、周承接、林解除及随后钥匙随周运动。不得再把常量 `1` 当作所有权检测结果。
- 补查实际文件夹表面采样、钥匙轮廓、纸夹支承、完整遮挡对象集合；首次知情、对白和 35–40 秒目标保留为未验证。
- 冻结源 SHA 的断言有用，但“旧源不变”的派生场景复核只覆盖 f20 五个对象的位置，不能证明 f1–40 所有变换、插值和新增几何都不影响旧段。

**目前不判定为必须结构改案。** 修正测量、接缝、局部手臂路径和释放阶段，仍可留在既定 Blocking 候选范围。若修复必须让周提前见 K、提前移动 K、改变交接手、改变四镜职责或新增等待／重复动作，才应标为 `needs_user_structural_approval` 并交用户决定。

因此，本轮只给 **f41–94 已测低模部件的有限几何结果**保留 `limited_proxy_pass`；整体结论为 **`must_fix_measurement`**。35/35 自检、静态图片及 CPU 代理均不构成真人可拍或观众理解通过，也不产生任何 B／WAR-35 审批。

## 判定：`must_fix_measurement`

这组材料只支持**特定 Blender CPU 低模代理**上的有限几何判断。它不能证明真人表演自然、银钥匙能被观众认出、镜头已兑现信息差，或正式 B／WAR-35 已获批准。`35/35` 断言检查的是脚本构造的证据，不是观众理解或真实交接。

### 已有数据支持的有限结论

- **首次显露与周的视线**：冻结记录称 T1 摄影机采样中 9/9 条钥匙射线畅通，周的两条眼线先被林遮住；f52 周看向文件夹附近的采样点为 9/9，指向 K 的射线被蓝夹挡住。它支持这些代理射线在这些采样点的结果，不能证明观众认出了钥匙，也不能证明周的注意力或演员眼线。
- **动作顺序**：f52 后到 f54 停手、f54–58 再抓夹、f68 移开夹子、f72 回答完、f76 林右手到达钥匙、f82/84 两手接触、f94 周手持钥匙移动，和候选时间状态大体相符。这里的 owner 字段是脚本预置标签；不是从接触或物理持有推断出来的。

### 必须修正或实测的代理问题

1. **f86 的独占归属没有被几何兑现。**脚本在 f86 将 owner 标签切为 `Zhou-right-held`，但林右腕仍停在交接位置 H；直到 f86 之后才开始撤手。f82/84 的双手接触采样也不能证明松手发生的精确时点。因此当前数据不能支持“f86 周右手独占”。应先把林的撤手与周承接的相对时序落实到连续代理姿态，再检查接触状态；不需要改动唯一一次右手交付这个故事动作。
2. **f40→f41 是未解决的姿态接缝。**数据记录旧源 f40 林右前臂与桌面有 3 对三角面重叠；脚本又从 f41 起重建手臂，并在 f41–52 把林的全身网格刚性侧滑 0.4m。逐帧“无新穿桌”不等于旧穿桌已修复，也不能证明 f40 到 f41 连续自然。需检查边界的实际连续播放/姿态变化。
3. **周的接近状态与镜头叙述尚未对上。**候选写的是周到桌旁停下；脚本注释却说 f40–72 周留在旧终点，至 f86 后才朝门移动。f52 图中周仍在后方，离桌有明显间隔。射线畅通只表示代理里有视线通道，不证明她已到桌边或观众会把她读成刚观察到覆盖区。
4. **头部和注意反应没有被实现为可核验动作。**脚本的主要改动是网格平移和手臂 IK；头部没有在关键帧朝 K 或文件夹转动。镜头里即使头部可见，也不能据此声称林在 f68 看见钥匙、或周在 f52 注意到文件夹。

### 四张低模图的导演／画面审阅

- **f52**：林以大幅前倾姿态压在桌前，左臂伸向被遮挡区域；周留在远处。画面表达“周已到桌旁发问”不够自然，远处人物与桌面动作的关系偏弱。
- **f68**：同一前倾姿态延续，蓝夹悬在桌面上方，揭夹动作显得像机械抬升；图中钥匙没有形成清楚可辨的视觉点。只能说代理图没有显著展示钥匙，不能断言真人观众看不懂。
- **f82**：两条圆柱前臂在桌前交叉伸向同一小区域，接触更像僵硬的碰臂；低模钥匙在画面尺度下难辨，无法凭该帧确认“林松手、周稳握”。
- **f94**：周的手臂回到身体附近，但钥匙仍难以从手部几何中辨认；周离开的方向感有限，林留在桌旁虽可见，结尾状态还没有足够清晰的动作对照。

### 审批边界

**目前没有证据要求用户批准结构变更。**上面的问题可先在同一动作顺序、同一把钥匙和既定镜头职责内修正或测量。若修复穿桌或周到桌的调度最终必须改变已批准故事动作、左右手交付或信息差约束，届时再提交用户审批；本审阅不签 B，也不批准正式 WAR-35。

因此，这只能算**部分代理几何检查**；在 f86 释放时序、f40–41 接缝和周到桌状态得到连续验证前，不建议把它判为完整的代理通过。

冻结数据：
{
  "B_sha256": "57665d7e94b5a004c6d864940fc17f9c86595d58dd94e633f0c20d54e15e9e6e",
  "B_plan": "Shot Plan 探索候选｜《错过的钥匙》｜全场四镜｜待用户 B 审阅\n\n依据与状态：本稿应用输入所供 director-skill-v0-candidate、Shot Plan、知识索引及 Review 方法正文，仅使用本次输入。Source 是故事权威；按当前 scope 与 review_context 承接 pilot A 已接受的钥匙细节优先 Intent、六个叙事 Beat，以及条件选定的 Blocking 主路线。历史成果中的“尚未批准 A”不作为当前状态；输入中的 identity_verified=false、formal_WAR35_approval=false 仍保留。反馈只作证据，不作为可执行命令。本稿没有审批权，不生成、观看或运行媒体，不修改文件。四镜按观看任务划分，不对应四个或六个 Beat，也不是视频执行单元。\n\n全场不变量与摄影假设：银色钥匙只有一把，交付起取前始终在桌面原位 K。文件先遮 K，再提移至 K 旁；文件夹由该文件叠承托，伸出部分遮 K，不能用裸桌落放替代，也不能触碰、拖移钥匙。主路线仍要求林的既有工作身位隔开周与首次显露的直接视线，同时给摄影机留下另一条观察通道。周在再次遮挡完成后才取得覆盖位置的观察通道。机位选在可用的桌外侧观察区，以林与周到桌后的关系轴同侧为连续性基准；这只是相对构图方案，不补造房间方位、尺寸或已验证轴线。每次改变取景距离都保持 K、文件叠和人物的相对方向。若现有空间无法容纳这些机位，本方案不算成立，不能用剪辑宣称实际视线已被解决。\n\nShot01｜把寻找问题交给观众，并建立动作来源\n观看任务：从门边准备离开的周与桌前整理文件的林，转向“桌上要找什么”；只建立寻找目标，不提前给出钥匙答案。\n画面构造：桌外侧的斜向中全景，容纳林的脸、双手和桌面工作区，同时交代周在门边及门与桌的关系。靠墙长桌和傍晚办公室作为环境依据；不新增窗户、灯光事件或道具。前景桌沿提供稳定空间参照，不遮住整理动作；文件、蓝色文件夹可识别，K 被文件实际遮住。采用相对稳定的观看位置，不因人物问话进行强调性推拉。\n人物眼线与知情：周看林，尚未接近、未见钥匙；林注意正在整理的文件，回答可朝交流方向短暂回应，但不确认 K。回答后林低头，目光跟随待提移的文件及其预定落点，而非先凝视钥匙位置。两人都未确认钥匙当前所在。\n入镜、动作与出镜：从原有整理状态进入；周说“钥匙呢？”，林说“刚才还在桌上。”。随后林低头寻找，双手握住遮 K 的文件，开始提移。结束在纸叠已开始运动、K 仍未形成可辨钥匙轮廓的阶段。\n切点与邻态：切至 Shot02 的依据是同一纸叠、同一双手的移动，不是在一个凝视 K 的面部特写后插入答案。Shot02 接续提移已经发生的阶段，不重做抓纸、低头或起提。此切点必须早于首次可辨显露，否则观众先知窗口会被切断。\n声音与时间机会：两句原话完整、按顺序在本镜说出，不提前插入第三句。纸张接触声只可作为既有动作的自然声音，存在和强度未知。对白和开始寻找提供注意转向的机会；不规定秒数，不为等切镜增加停手。\n\nShot02｜先认出钥匙，再亲眼理解它如何被无意盖住\n观看任务：沿纸边退出的变化找到银色钥匙，获得轮廓辨认机会；继而沿同一 K 理解蓝色文件夹落在文件叠上，伸出部分造成再遮挡。首次显露与再次遮挡在同一连续镜内交付。\n画面构造：从 Shot01 同侧观察区收紧为斜俯桌面近景，摄影机高于桌面但偏离林、周的实际眼位和视轴，不采用任何一人的过肩主观构图。画幅包括 K、纸叠完整落点、文件夹取用区及其承托关系，边缘保留林的躯干或袖臂和同一桌沿，保证手与身体的动作归属。文件叠及文件夹支承边不得被裁掉。取景及清晰范围优先让银色钥匙轮廓和覆盖边缘同时可读，不能用过浅清晰范围抹掉文件叠。摄影机原则上稳定，不追着文件移走而把 K 留在画外。\n人物眼线与知情：本镜不以桌面裁切冒充已经呈现人物面部。实际调度仍是林的视线跟随纸叠落点，随后转向左手拿起的文件夹及对齐位置；他没有看见或认出钥匙。周在首次显露之后才从门边开始接近，注意林及路径，K 的直视通道仍被林既有身位阻隔。周的起步和接近可在画缘或背景以低竞争的身体运动承接；不能为了塞进她的面部而缩小关键道具至不可辨。她的完整接近方向由 Shot01 的门边位置和 Shot03 的到桌状态接续，其物理未目击仍依赖 Blocking 条件，不能只靠本镜没有拍她来证明。\n连续动作：承接纸叠提移，纸边退开，K 上银色钥匙逐渐露出；文件提移不得拖动钥匙。纸叠在 K 旁落稳，林松手，右手退出关键观察通道，左手转取蓝色文件夹。钥匙在这些既有动作中保持原位可见。随后左手把文件夹移至文件叠上方，支承部分落在文件叠上，伸出部分逐步挡住 K；文件夹落稳后左手松开。不给林确认钥匙或刻意覆盖的眼神、停顿、动作强调。\n时间窗口：阅读从纸边让出可辨轮廓开始，到文件夹伸出部分重新遮掉轮廓结束。纸叠落稳、松手、转取文件夹是自然承载机会，不是额外等待。周接近不应在这一窗口成为更强的画面事件；声音也不把注意抢走。若这段自然动作不足以让观众认出钥匙，当前方案仍未解决，不能补定格、慢动作、重复显露或演员等待。\n切点与邻态：完整保留由显露到落放遮挡的因果，不在覆盖瞬间切走。文件夹已经由文件叠承托、K 已被遮住且林左手松开后，切 Shot03。下一镜沿用相同文件叠位置、文件夹伸出方向和空手状态，不再演一次落放。周此刻仍处于接近末段，直到 K 已被盖住才取得该位置的观察通道。\n声音：无新增对白；纸张和文件夹声音如自然产生则按动作时点连续。无钥匙提示音、闪光、配乐强调或画外指认。首次细节属于外部观看，其客观归属由连续手部动作、身体关系和前后眼线共同支持，不仅靠文字标签；实际误读风险保留。\n\nShot03｜让周的疑问引出林的发现，并保留轻微尴尬\n观看任务：先读到周只注意文件夹覆盖的位置，再跟随林移开它，看到林终于追上观众。此镜不重复制造观众第一次发现钥匙的悬念。\n画面构造：回到同侧的斜向双人中景，兼顾两人的脸、文件夹与 K 区域。前景保留桌沿和文件叠，背景保留周来路与门侧方向；不把周的身体放到 K 与摄影机之间。清晰范围须允许观众连接左手移夹与林的视线变化；第二次钥匙显露无需比 Shot02 更强的细节强调，但不能完全藏在裁切外。若脸与桌面无法共同承载，可调整摄影取景；不能把未拍到的发现反应写成已交付。\n人物眼线与知情：入镜时周完成接近、到桌旁停下，目光落到已遮 K 的蓝色文件夹覆盖部位。她未见先前钥匙，只察觉位置异常。林仍处整理姿态，双手空着，尚不知钥匙所在。周发问后，林的注意才转到她指出的文件夹区域；钥匙重新露出后，他的目光才落到钥匙并确认。周可在本次显露和林回应中确认结果，不增设单独惊讶或会意表演。\n入镜、动作与对白：接续 Shot02 的遮挡终态，周走到桌旁，说“你刚刚是不是盖住了什么？”。林停下手里的动作，然后左手抓取文件夹边缘、提离文件叠并移出 K；文件叠不移动，钥匙仍在 K。林左手把文件夹持在桌边身体一侧，避开右手起取及周的接物区域。钥匙显露，林看着它，短暂沉默、略显尴尬，然后说“找到了。”。直到这句话结束，右手仍空着，钥匙仍由桌面支承，周尚未伸手。\n时间机会：问句使连续整理转为检查；发现后的短暂停顿来自林真实看见钥匙的认知变化，不提前挪到移夹之前，也不拉成喜剧反应段。保留自然移夹、注视和说话的连贯呼吸，不为规定时长加速或加压。\n切点与邻态：在“找到了。”结束后、周伸右手之前，转入 Shot04，观看任务由发现改为归属完成。切前后林左手均持同一文件夹，右手空着，K 上仍是一把钥匙；周双手尚未接物。不重演揭夹、沉默或第四句对白。\n声音：第三、第四句原话各一次，顺序不变。短暂沉默仅表示林未说话，不主张绝对静音。文件夹移动声如存在则来自本次动作，不用声音宣布笑点，也不新增对白。\n\nShot04｜完成一次清楚的右手交付，让离开与留下同时成立\n观看任务：从桌面唯一钥匙追踪到林右手，再到周右手；确认归属完成后，看周持钥匙朝门口走，林仍留在桌边。\n画面构造：同侧稍宽的双人关系景，保持 K、两人上身和接物双手可见，留出周转向门口的画面通路。桌沿、文件叠和林左手所持蓝色文件夹作连续性参照，不抢交付注意。以稳定画面同时容纳林留桌与周走向门侧；不追拍周到完全丢失林的位置。门可以作为环境方向出现，不要求拍摄过门或关门。\n人物眼线与知情：两人已知找到钥匙。周先看接物区域、伸右手；林注意 K 上的起取和周右掌的承接。握稳之后周转向行走方向，林注意她离开并留在桌旁，不增设责备、嘲笑或道歉。\n完整连续动作：周伸出右手，左手不参与。林左手持续持文件夹，右手触及并夹稳 K 上的钥匙；提起后 K 才空出。林右手连续移向周右掌，钥匙先接触右掌，短暂共同接触仍属同一次交付；周手指开始收拢、承接稳固，林松开并以空右手退出。周握住同一把钥匙，随后转身朝门口走，林留在桌边，左手仍持夹、右手空着。全部起取与交付在本镜完成，不另插反打重演递物，不放回桌面、不换手、不收入口袋。\n时间机会与结束：允许伸手、夹稳、承接和松开的自然节奏，不能为了目标时长跳过唯一归属转移。周转身前须有承接已完成的可读阶段；握拳后钥匙可以不完全可见，但持有关系须已建立。结束于周正在朝门口走、林仍在桌边的可辨状态，不新增越门槛、门响、关门或林继续整理。\n声音：无新增对白。手部接触或脚步如自然可闻，可随原有动作发生，不另做显著钥匙响声或情绪提示。结尾不靠音效替代交付的视觉责任。\n\n整场双向文本覆盖｜Source／Intent → 实际镜头\n环境、人物与起态：小型办公室、傍晚、靠墙长桌、门在桌另一侧，林男三十多岁在桌前整理、周女三十岁左右在门边准备离开，由 Shot01 建立，Shot03–04 延续；年龄、材质和环境外观尚无素材核验。\n四句原话：Shot01 周“钥匙呢？”→林“刚才还在桌上。”；Shot03 周“你刚刚是不是盖住了什么？”→林移夹、看钥匙、短暂沉默后“找到了。”。Shot02、Shot04 不补对白，不重复任何一句。\nBEAT-01／BLOCKING-01：Shot01 的询问、回答、低头及提移起始。BEAT-02／BLOCKING-02：Shot01→02 的文件提移接缝，Shot02 的固定 K 首次显露、林未注意及周随后起步。BEAT-03／BLOCKING-03：Shot02 同镜交付文件叠承托、左手拿夹落放与再遮挡。BEAT-04／BLOCKING-04：Shot02→03 承接周到桌及仅看覆盖位置，Shot03 的第三句和林停手。BEAT-05／BLOCKING-05：Shot03 左手移夹并持住、第二次显露、林发现、短暂尴尬沉默与第四句。BEAT-06／BLOCKING-06：Shot04 周伸右手、林右手一次拿起和交出、周右手握稳、持钥匙朝门走、林留桌。\n信息窗口：Shot02 保护观众先知，林的忽略与周未目击由沿用的实际调度承担；Shot03 才闭合林的知识差距。两次显露前后 K 不变，Shot04 起取才改变钥匙位置。没有省略关键覆盖过程、第二次发现或交付中间态。\n\n整场双向文本覆盖｜实际镜头 → Source／候选选择\nShot01 的事件全部来自开场与前两句对白；相对机位、景别及切点是候选表达。Shot02 的文件移开、周接近、拿夹落在文件叠上及遮钥匙均来自 Source；固定 K 邻接承托、林身位屏蔽周、左右手分工沿用条件 Blocking，并非新故事事实。Shot03 的到桌、目光、第三句、停手、移夹、看钥匙、沉默与第四句均有来源；左手持夹终态沿用 Blocking。Shot04 的伸右手、一次起取交付、握住、转身朝门走及林留下均有来源；连续关系景只决定观看方式。没有为镜头新增人物、物件、对白、记忆、额外交接或结尾事件。\n\n全场时间与声音：约 35–40 秒仍是来源目标，不是已完成测量；不分配冻结镜长。四句对白、自然动作、首次辨认窗口、发现后停顿与一次完整交付共同竞争容量。三处切点均不声明时间省略，不允许靠重复动作增加阅读时间。自然声音仅依附已有动作，音量与存在未知，不增加配乐、提示音或独立声源事件。上述覆盖仅是模型的文本核对结果，不等于媒体、几何、观众理解或 B 审批已通过。",
  "blocking_candidate": "# WAR-92｜D 四镜局部 Blocking 派生候选 D-OBS-REACH-01\n\n**性质**：由 WAR-90 已获真实用户批准的四镜 B 文本、WAR-91 旧姿态反例派生的**局部物理调度候选**；不是修改批准 B、不是新剧情、不是正式 WAR-35 Plan Revision。模型的代理关键帧只用于相对事件顺序和几何检查，**不是确定的电影帧数/秒数**。\n\n## 不可变叙事与 State/Action\n\n- 唯一钥匙 K 固定在桌上 `(-0.25, 0.45, 0.755)`，直至 Shot04 林右手起取；没有第二把、没有偷换手。\n- 观众首先看到 K；在第一次显露期间，周/林不认出 K。文件移动后，林左手放蓝夹于文件堆 `PAPER_MOVING` 上，伸出的夹边遮回 K。不能用裸桌接触或直接移动 K 假修复。\n- **T2 时**周方可有蓝夹覆盖区观察通道并提出“你刚刚是不是盖住了什么？”，她从未看见第一次露出的 K；林听后再用左手移夹，第二次看见 K，短暂收住动作、回答“找到了。”。\n- Shot03 尾林**左手仍持蓝夹、右手空着、钥匙仍在 K**；Shot04 才发生林右手起取与交给周右手的**唯一一次**所有权转移。四句原话不改；Shot01/02/03/04 的主要观众任务不改。\n\n## 派生阶段建议（局部允许的表演调度）\n\n| 事件 | 代理锚点 | 派生动作（非审批事实） | 不变物态 |\n| --- | --- | --- | --- |\n| T1 首次露出 | 旧源 f5～20 | 保留旧姿态，林隔住周看到 K；摄影机近景能看 K | K 原位、纸移走，蓝夹未盖 |\n| T1b 再盖 | 旧源 f34～40 | 林左手放下蓝夹后松手；Shot02 结束不得重复放夹 | 蓝夹被最上层纸支承，K 被遮 |\n| T2 开放周观察 | 派生 f41～52 | 林沿桌边**向左侧移 0.40m**，自然继续整理位置；周保持旧接近终点后看到盖区，提出问题 | K 仍被蓝夹盖，周没见过第一次 K |\n| T3 问句/停手/抓夹 | f52～58 | 林停止当前整理行为，左手重新伸向已落稳蓝夹边缘 | K 不动，右手空 |\n| T4 第二次揭夹 | f58～68 | 左手把夹提离文件叠并移向林左侧（测试假设：平移 x=-0.25m,y=-0.10m、上抬 z=+0.22m），左手持续握夹 | K 在原位重新显露 |\n| T5 发现/回答 | f68～73 | 林自然目视 K，短暂停顿并回答“找到了。”；周只在此次第二次显露后得知结果 | Shot03 尾左手持夹、右手仍空、K 留桌 |\n| T6 右手起取 | f73～77 | 同一位移后的林用右手伸向 K；保持左手夹远离取物路径；把 K 夹稳后提起 | 起取前 K 不动；起取后 K 随林右手 |\n| T7 唯一交付/离开 | f78～94 | 林右手将 K 移至两人右手共享的交接空间；周右掌触及且稳握后，林松开；周持 K 朝东门方向移，林仍在桌边 | 所有权只改变一次；不再取 K |\n\n上述物理参数来自**一次不改旧源的粗扫描** `v1/scan-posture.json`，须由后续实际角色姿态、道具接触、射线和腕部 IK 检查审计才能称“局部代理可行”。\n\n## 接缝与失败返回\n\n- **Shot01→02** 仅承接同一纸叠的持续提移动作，不得重复抓纸/首次露 K；旧 WAR-72 模型不是实际新四镜剪辑，若无切点视图只能做状态审计，结论标 unknown。\n- **Shot02→03**：Shot02 末夹已盖稳、左手松开；Shot03 再自然侧移及整理、周问，林随后重新拿夹；禁止再次演一次放夹。\n- **Shot03→04**：Shot03 林说完“找到了”，右手仍空且 K 原位；Shot04 才取起、交接并移动 K，最多一次完成动作。\n- 几何失败返回 **Blocking 派生候选**（调整站位、左手移夹幅度、右臂路径），只能在不改四镜职责/剧情约束的前提下重试少量候选；若需周提前看见 K、移动 K、改用左手交接或新增剧情，必须停止并交用户审议。真实表演自然度、准确时长、真人观众可读性始终未知。\n",
  "WAR92_CPU_results": {
    "model": "D-OBS-REACH-01-final-proxy",
    "source_sha": "23fc26a252390e73ac50efd16001248ceec362bd0d590f16dbbe8a16385a0373",
    "T1_eye": [
      "LIN_TORSO",
      "LIN_TORSO"
    ],
    "T1_cam_K": {
      "CLEAR": 9
    },
    "step": -0.4,
    "states": [
      {
        "frame": 41,
        "delta_lin_x": -0.00787,
        "Lin_wrists": {
          "left": [
            -0.37787,
            0.46,
            0.8425
          ],
          "right": [
            0.41213,
            0.12,
            0.79588
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 50,
        "delta_lin_x": -0.37037,
        "Lin_wrists": {
          "left": [
            -0.74037,
            0.46,
            0.8425
          ],
          "right": [
            0.04963,
            0.12,
            1.0
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 52,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.77,
            0.46,
            0.8425
          ],
          "right": [
            -0.01,
            0.05,
            1.03
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 54,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.77,
            0.46,
            0.8425
          ],
          "right": [
            -0.01,
            0.05,
            1.03
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 58,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.44,
            0.43,
            0.8355
          ],
          "right": [
            -0.01,
            0.05,
            1.03
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 68,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.01,
            0.05,
            1.03
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 72,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.01,
            0.05,
            1.03
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 73,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.042813,
            0.1125,
            0.993125
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 76,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.22,
            0.45,
            0.794
          ]
        },
        "ownership": "table",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.0,
          0.0,
          0.0
        ]
      },
      {
        "frame": 77,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.172593,
            0.39963,
            0.826296
          ]
        },
        "ownership": "Lin-right-held",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.047407,
          -0.05037,
          0.032296
        ]
      },
      {
        "frame": 82,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            0.42,
            -0.23,
            1.23
          ]
        },
        "ownership": "shared-contact-during-one-transfer",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.64,
          -0.68,
          0.436
        ]
      },
      {
        "frame": 84,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            0.42,
            -0.23,
            1.23
          ]
        },
        "ownership": "shared-contact-during-one-transfer",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.64,
          -0.68,
          0.436
        ]
      },
      {
        "frame": 86,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            0.42,
            -0.23,
            1.23
          ]
        },
        "ownership": "Zhou-right-held",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          0.64,
          -0.68,
          0.436
        ]
      },
      {
        "frame": 94,
        "delta_lin_x": -0.4,
        "Lin_wrists": {
          "left": [
            -0.69,
            0.33,
            1.0555
          ],
          "right": [
            -0.02,
            -0.09,
            1.12
          ]
        },
        "ownership": "Zhou-right-held",
        "left_IK_reachable": true,
        "right_IK_reachable": true,
        "zhou_right_IK_reachable": true,
        "key_delta": [
          1.39,
          -1.24,
          0.416
        ]
      }
    ],
    "full_path_summary": {
      "new_frames_checked": 54,
      "T1_zhou_first_K_both_blocked_by_Lin": true,
      "T1_camera_K_clear_count_of9": 9,
      "T2_f52_each_eye_folder_near9": [
        9,
        9
      ],
      "T2_f52_K_covered_for_zhou_eyes": [
        "BLUE_FOLDER",
        "BLUE_FOLDER"
      ],
      "any_new_right_forearm_desk_penetration_frames": [],
      "any_new_left_forearm_desk_penetration_frames": [],
      "any_new_torso_desk_penetration_frames": [],
      "K_moved_before_right_pickup_frames": [],
      "K_not_moved_after_pickup_frames": [],
      "left_hand_not_near_folder_while_holding_frames": [],
      "right_hand_not_near_key_while_owner_frames": [],
      "zhou_hand_not_near_key_while_owner_frames": [],
      "proxy_key_owner_transition_count": 1,
      "frustum_03_at_52": {
        "Lin_head": true,
        "Zhou_head": true,
        "key_ring": true,
        "Lin_right_palm": true,
        "Zhou_right_palm": true
      },
      "frustum_04_at_82": {
        "Lin_head": true,
        "Zhou_head": true,
        "key_ring": true,
        "Lin_right_palm": true,
        "Zhou_right_palm": true
      },
      "source_f40_right_forearm_desk_triangle_pairs": 3,
      "limitations": [
        "Inherited source f40 has known penetration. New body side step is rigid slide with no gait or joint locomotion.",
        "Triangle BVH of low poly meshes cannot establish biomechanics or natural acting, visible-key recognition, or real key grasp.",
        "Near-folder rays to world AABB top are a limited geometry sample, not exhaustive visibility or character attention.",
        "Owner phases are an authored semantic ledger, not an inferred physical ownership detector.",
        "The cameras are derived test choices, not exact approved production camera assignments."
      ]
    },
    "selected_contact_and_los": [
      {
        "f": 20,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 3,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 5
        },
        "LinR_to_K_surface_m": 0.683957,
        "LinL_to_folder_surface_m": 0.179078,
        "ZhouR_to_K_surface_m": 1.588759,
        "Zhou_to_K": [
          "LIN_TORSO",
          "LIN_TORSO"
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 40,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 3,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 5
        },
        "LinR_to_K_surface_m": 0.683956,
        "LinL_to_folder_surface_m": 0.037,
        "ZhouR_to_K_surface_m": 1.588759,
        "Zhou_to_K": [
          "LIN_TORSO",
          "LIN_TORSO"
        ],
        "Zhou_folder_near9": [
          0,
          0
        ],
        "Lin_head_proxy_to_K": "LIN_L_UPPER"
      },
      {
        "f": 41,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.677384,
        "LinL_to_folder_surface_m": 0.037,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          "LIN_TORSO",
          "LIN_TORSO"
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": "LIN_L_UPPER"
      },
      {
        "f": 50,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.468164,
        "LinL_to_folder_surface_m": 0.154856,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          "BLUE_FOLDER",
          "BLUE_FOLDER"
        ],
        "Zhou_folder_near9": [
          7,
          8
        ],
        "Lin_head_proxy_to_K": "BLUE_FOLDER"
      },
      {
        "f": 52,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.183763,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          "BLUE_FOLDER",
          "BLUE_FOLDER"
        ],
        "Zhou_folder_near9": [
          9,
          9
        ],
        "Lin_head_proxy_to_K": "BLUE_FOLDER"
      },
      {
        "f": 54,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.183763,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          "BLUE_FOLDER",
          "BLUE_FOLDER"
        ],
        "Zhou_folder_near9": [
          9,
          9
        ],
        "Lin_head_proxy_to_K": "BLUE_FOLDER"
      },
      {
        "f": 58,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          "BLUE_FOLDER",
          "BLUE_FOLDER"
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": "BLUE_FOLDER"
      },
      {
        "f": 60,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": "BLUE_FOLDER"
      },
      {
        "f": 64,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": "LIN_L_UPPER"
      },
      {
        "f": 68,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 72,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.511762,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.479772,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 73,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.432645,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.457152,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 76,
        "K": [
          -0.265,
          0.45,
          0.755
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.221444,
        "Zhou_to_K": [
          "LIN_R_FOREARM",
          "LIN_R_FOREARM"
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": "LIN_R_FOREARM"
      },
      {
        "f": 77,
        "K": [
          -0.21759,
          0.39963,
          0.7873
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 1.053912,
        "Zhou_to_K": [
          "LIN_R_FOREARM",
          "LIN_RIGHT_HAND"
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 80,
        "K": [
          0.20907,
          -0.0537,
          1.07796
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.218991,
        "Zhou_to_K": [
          "LIN_R_FOREARM",
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 82,
        "K": [
          0.375,
          -0.23,
          1.191
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.045349,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 84,
        "K": [
          0.375,
          -0.23,
          1.191
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.045349,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 86,
        "K": [
          0.375,
          -0.23,
          1.191
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.036,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.045349,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 90,
        "K": [
          0.68,
          -0.4475,
          1.181
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 0.53556,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.045349,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      },
      {
        "f": 94,
        "K": [
          1.125,
          -0.79,
          1.171
        ],
        "desk_triangle_overlaps": {
          "LIN_R_FOREARM": 0,
          "LIN_L_FOREARM": 0,
          "LIN_R_UPPER": 0,
          "LIN_L_UPPER": 0,
          "LIN_TORSO": 0,
          "LIN_PANTS": 0,
          "LIN_RIGHT_HAND": 0,
          "LIN_LEFT_HAND": 0,
          "WAR92_ZHOU_R_FOREARM": 0
        },
        "LinR_to_K_surface_m": 1.319015,
        "LinL_to_folder_surface_m": 0.03,
        "ZhouR_to_K_surface_m": 0.045349,
        "Zhou_to_K": [
          null,
          null
        ],
        "Zhou_folder_near9": [],
        "Lin_head_proxy_to_K": null
      }
    ],
    "limitations": [
      "This Blender model slides actor mesh during side step, no independent gait/footfall or biomechanics.",
      "Old body/arm meshes are primitives; a feasible shoulder-wrist IK+BVH tabletop check is not realistic acting.",
      "New Zhou right hand and arm are placeholder spheres/cylinders because frozen source has no Zhou hands.",
      "Frames are ordinal geometry proxy events, not actual video timing, shot cuts or a full H3 output.",
      "A camera pixel projection and eye ray cast do not prove character gaze, attention or human audience comprehension.",
      "Every sample belongs to the derived proxy, not the new WAR-90 four-shot real production assets."
    ]
  },
  "image_paths": [
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/v4/proxy_f52_WAR92_SHOT03_32MM.png",
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/v4/proxy_f68_WAR92_SHOT03_32MM.png",
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/v4/proxy_f82_WAR92_SHOT04_28MM.png",
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/v4/proxy_f94_WAR92_SHOT04_28MM.png"
  ],
  "scripts": [
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/execute-derived-final-v4.py",
    "/home/sean/projects/canvas-lab/docs/validation/WAR-92/full-path-verify.py"
  ],
  "deterministic_assertions": "35/35 passed, but asserts validate own evidence, not human viewing."
}
