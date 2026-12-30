## 2. 推荐保留的技术栈与职责
- Blender5.3 native Gaussian：场景/渲染。原文件和世界坐标绑定，尺度保留BU；不得默认实际米制。
- Florence-2文字定位、SAM2.1 Tiny分割与按需视觉提示：先为当前导演需求获得对象候选，不追求一次发现全场所有对象。
- segment-3gs SplatGrid/liftMask：复用上游空间索引及多视角回投；自有轻量层做同类实例去重、证据、版本、查询和补采。
- SceneMap：离线持久化只读空间认知，find/nearest/camera-target/structures。候选中心、可见支持范围、物理代理分开，结构未确认不填假Room/Portal。
- Blender Agent + WAR-116 AutoCam：导演意图转结构化参数，选择历史机位/可见性、按需生成局部候选路径、调用现有Curve/Rig/Bake，审阅实际画面；无需另造摄影机系统。语义中心/视觉关注/构图瞄准是不同字段。
- WAR-121负责几何/Collider与真实可用局部导航；WAR-108负责高斯画质修复/H3参考视频；WAR-35/36/37等负责导演计划和交互契约。研究本身不新增独立导演系统。

