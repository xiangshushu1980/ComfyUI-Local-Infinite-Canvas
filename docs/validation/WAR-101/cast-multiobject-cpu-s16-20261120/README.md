# WAR-101｜S16：冻结 Qwen 参考图的三椅一桌共享相机与遮挡实证（2026-11-20）

**工作机器：Eric；Issue：WAR-101；阶段：S16 CPU 隔离验证完成，真实几何/新浏览器画布未验。**

> **实验不是 CAST 正式 ObjectGen/AlignGen**。仅使用本地已冻结的 Qwen RGB、YOLO11m 分割 Mask、DA3 自估计的共享相机 K 与地面 frame、S14 Blender 三种完整椅子 Mesh 和 S15 已拟合的前左椅。其余两把椅子与桌子只运行普通 CPU 的形状/位姿候选优化；Blender 5.2.3 Cycles **CPU** 用于真实 Mesh 原机位/侧机位渲染。**没有新 YOLO/DA3/ComfyUI/GPU/云推理、没有生产代码和旧实验修改，不把 YOLO 当独立 GT。**

## 1. 严格冻结输入和新资料入口

| 输入 | 路径/约定 |
|---|---|
| Qwen 源图 | `docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png`，1024×576，SHA256 `88ebcc6388fd08253058fb8f31d772df36a14914857b39addc4fe55b11f6fb28` |
| S7 YOLO11m Mask | `docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/yolo11m-seg/`：chair_00（前右 0.9667）、chair_01（前左 0.9583）、chair_05（后左 0.8922）、dining_table_02（0.9492） |
| S9 相机/地面 | `docs/validation/WAR-101/da3-chair-yolo-spatial-pose-20261120/result.json`；DA3 自估计 `fx=718.2027, fy=719.2975, cx=512.5010, cy=288.5017`，所有物体 **同一个 K**，地面坐标和 y/depth **非真实米制** |
| S14 候选 Mesh | `docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120/mesh_slats.json`、`mesh_panel.json`、`mesh_low.json`；真实 Blender Mesh 几何先验，不是重建出的隐藏面 |
| S15 前左椅 | `docs/validation/WAR-101/cast-real-image-cpu-s15-20261120/real_image_fit_result.json`；**复用已冻结 slats 姿态**，没有再训练/重拟合它 |

S7 的另一低置信 0.3719 chair_06 保持**排除**，不可偷偷补成“第四把椅子”。餐桌桌布由规则几何假设；不是图片还原出的可动画布。

## 2. S16a：另外两椅和餐桌的 CPU 原图候选匹配

`fit_multi_s16.py` 以统一 256×144 YOLO Mask/DA3 K、相同随机种子=1616、差分进化 `maxiter=62, popsize=7` + Powell 搜索物体 root XY、yaw、scale。四实体分别配准，所有 Mesh 共享一个相机 K。每个座椅备选 `S9_original_proxy/slats/panel/low`，餐桌备选 `bare_table/tablecloth`；**最终选择一把实际场景中的各个独立对象，而非同一椅子的多个版本**。

| 独立物体 | 最优 ShapeCandidate | 优化分辨率 256×144 IoU | 1024×576 CPU 投影对同一 YOLO Mask 的 IoU |
|---|---|---:|---:|
| 前左椅 chair_01 | slats (沿用 S15) | 0.8777 | **0.8672** |
| 前右椅 chair_00 | slats | 0.9135 | **0.8947** |
| 后左椅 chair_05 | panel | 0.8951 | **0.8598** |
| 餐桌 dining_table_02 | tablecloth (规则桌布) | 0.8033 | **0.7972** |

**注意所有 IoU 都是同源 S7 YOLO 模型预测伪标签，不是独立人工轮廓或物体 3D GT**。前后空间 root 位置与 yaw 的“数值”只是拟合假设，不能写成真实空间恢复。后左椅对应“遮挡高度高、真实腿部不可见”，多形态拟合尤其不唯一。

## 3. S16b：真实 Blender 三椅一桌可编辑工程与六张 CPU 渲染

- `S16_three_chairs_one_table_editable.blend`：**四个不同实体**（不是 S15 同一椅子的四个形状候选）：前左 slats **12 个部件 Mesh**、前右 slats **12**、后左 panel **8**、餐桌 tablecloth **6**，总共 **38 个真正 Blender Mesh 子对象**，分别带独立 root，可在 Blender 移动、旋转、缩放。只打包必要的源 Qwen 图作为相机背景，**不保存新的推理输出到 WAR-96/101 旧目录**。
- Blender 5.2.3 LTS，Cycles CPU、2 线程、8 samples、1024×576，默认共享 `CAM_SHARED_DA3_S16` 相机。4 张隔离对象真实源机位渲染，另有 `blender_joint_3chairs_1table.png` 和 `blender_joint_side_view.png`；侧视反映假设模型的隐藏面，不是原图证据。
- K 的 Blender screen projection 对独立 DA3 公式的 3 个采样点误差 **约 0.28–0.65 px**，小偏差来自非中央主点与像素比例的简化实现。这是**共享 DA3 自估计 K 的程序契约校验**，非图像摄像机标定。
- **第二独立 Blender 进程重新打开** `.blend`，四个 root、38 Mesh、相机与打包图核验 **REOPEN_PASS**。渲染/保存脚本内部约 **3.5 s**（不包含其它研究/工具/工程人工耗时）。

## 4. S16c：联合场景遮挡 VS 单独对象，严格对齐 Mask 约定

`audit_joint_s16.py` 读取 **实际 Blender RGBA 像素**：每个对象独立渲染后，联合场景用四组发行色编码统计真实可见对象；**对椅子评分时保持和 S15/S16 同样的冻结餐桌 YOLO Mask 排除规则**，防止“原图不可见椅腿”被直接算错；餐桌不排除自身。

| 物体 | 独立 Blender 同遮挡策略 IoU | 联合 Blender 同遮挡策略 IoU | 联合 Blender 不排除桌子 Mask 的全图 IoU |
|---|---:|---:|---:|
| 前左椅 | 0.8648 | **0.8687** | 0.8579 |
| 前右椅 | 0.8850 | **0.8849** | 0.8498 |
| 后左椅 | 0.8545 | **0.8545** | **0.7528** |
| 餐桌 | 0.7962 | **0.7879** | 0.7879 |

**最重要的风险在跨物体关系**：独立 CPU 代理的多物体投影共有 **14,954 像素**重叠；真实 Blender 四个独立 Mesh Alpha 渲染的多对象重叠有 **14,266 像素**（统计定义与抗锯齿不同，不能称前者改善到后者）。尤其**后左椅和桌子**的独立投影重叠约 **9,903 px**、但冻住的两个 YOLO 实例 Mask 仅重叠 **3 px**；联合 Blender 实际遮住后左椅约 **9,540 px**。这只是**在假定姿态和桌面几何之下模拟出来的遮挡顺序**，不是原图 3D 前后关系真值。需要人工视觉审阅是否像参考图、是否存在交叉穿透、隐形腿、过大布垂下。

餐桌的 0.788 IoU 仍弱于三把椅子，当前自建规则桌布只有完全规则几何，没有真实形变/桌上杯盘小道具。S16 没有解决场景层次真值，也未做真实 3D penetration/Ground Truth 测量，**不能宣称 scene complete 或 Game-ready**。

## 5. 新独立画布章节：已准备、未发布

用户要求「新内容放到一章新画布」。项目浏览器代码明确 `http://canvas.localhost/canvas?mode=new` 在**浏览器自身的 localforage/IndexedDB** 中创建新 project。Canvas Agent `/api/tools` 仅支持已连接画布的 `canvas_get_state/canvas_apply_ops` 等，不提供服务端创建 browser-local project 的 API。

- 当前远程尝试打开浏览器创建页面未获得执行许可；**没有绕过拦截去直接改用户浏览器持久化数据**。
- 最新只读 Agent 状态仍指向旧混合画布 `coD6mFizSohl4Bl0sx_mm`（已有其他研究节点；不可视为新空白画布），因此**未向旧画布追加任何 S16 节点，也不声称新画布已创建/成功发布**。
- 已生成新章正文 `new_canvas_chapter.md`、六宫格 `chapter_s16_six_panel_review.png`、原图/YOLO/联合渲染/侧视对照、`publish_new_canvas_chapter.py`。**发布脚本需要明确真实新画布 projectId**，核验 active projectId 一致且新画布为空，才会 add-only 六节点（2 Markdown+4 图片）并通过正式 Canvas Agent API 回读；任何非空画布、旧混合画布、版本冲突一律中止，不清理/刷新现有页面。
- 用户在 Eric/Windows 浏览器打开 `http://canvas.localhost/canvas?mode=new` 后由正常页面建立新 project；下次取得实际 ID 并核验连接后再发布和登记实际可点击画布 URL。**不要伪造项目 ID 或“已发布回执”。**

## 6. 复现、耗时与后续 Gate

- 主要脚本：`fit_multi_s16.py`、`build_blender_s16.py`、`audit_joint_s16.py`、`reopen_s16.py`，发布只读保护入口 `publish_new_canvas_chapter.py`。
- 结果：`multi_object_result.json`、`blender_build_manifest.json`、`joint_render_audit.json`、`reopen_s16_result.json`，以及同目录 4 个原相机物体叠图、4 个实际 Blender 隔离 PNG、1 张联合 PNG、1 张侧视 PNG、`chapter_s16_six_panel_review.png`。全部从冻结输入重新导出，未覆盖旧研究文档。相关日志保留。
- 普通 CPU 形态拟合总脚本内约 **8.18 s**；Blender 6 图、.blend 保存脚本内约 **3.50 s**；后续审阅/文档/连接/排错不包含在这些数值。
- **阶段结论**：`SHARED_DA3_K_4_OBJECTS_CPU_FIT_PASS / BLENDER_3CHAIR_1TABLE_EDITABLE_REOPEN_PASS / SAME_YOLO_MASK_IOU_IMPROVED_ONLY / JOINT_OCCLUSION_AMBIGUOUS / REAL_3D_GT_UNKNOWN / NEW_BROWSER_CANVAS_NOT_YET_CREATED`。
- **下一阶段 S17**：对当前联合作品优先审阅桌子/后左椅的遮挡层次、可能的穿透/接触关系，并把 camera K/尺度/形状候选不确定性显式呈现；只有跨多个不同图像/形态和独立外部证据后才能声称提升真实三维还原。P3 SDF/物理关系与新模型/GPU/付费推理继续后置；不得在未授权情况下切入生产代码。

**证据提交状态**：本 README 与 SHA 清单、Git commit/branch 在实际冻结后记录到 Linear 的“资料入口”；远端未推送不得声称异机备份。
