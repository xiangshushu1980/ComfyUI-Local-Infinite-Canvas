# WAR-184 · E7a 剪辑工程工具第一轮筛选
2026-12-10，Chat公开资料初筛；不是源码全审、运行实测或最终选型。
## 需求
面向30–120秒原创短片。以真实源区间、排列、跨切点原音/独立音轨、音量/淡变、画幅适配、粗剪/成片输出、修订恢复和用户接管为最低验证目标。程序执行，Agent负责情绪/故事/节奏/视听表达；不把工具的QC或抽帧当专业感知。Canvas只需呈现/讨论/调用/保存版本关系，成熟外部编辑器可承担时间线，不默认自建NLE。
## 首轮筛选（公开资料）
- MLT/Melt：https://www.mltframework.org/docs/melt/ 、https://www.mltframework.org/docs/ 、https://github.com/mltframework/mlt/releases 。成熟多轨XML及CLI渲染引擎；项目页LGPL-2.1，具体模块/依赖授权另核。Kdenlive官方 https://docs.kdenlive.org/en/exporting/render.html 、https://docs.kdenlive.org/en/project_and_asset_management/file_management/project_files.html 、https://docs.kdenlive.org/en/user_interface/menu/file_menu.html 明确MLT渲染及OTIO导入导出；Shotcut亦为MLT应用。优先成熟底座对照；直接生成MLT XML不等于生成可无损编辑的Kdenlive工程。需要核实项目往返、音轨/增益/淡变及CLI适配成本。
- MakeMyClip Editor：https://github.com/MakeMyClip/editor 、https://github.com/MakeMyClip/editor/releases 、https://www.npmjs.com/package/@makemyclip/editor 。MIT；README描述v0.7.1，release记录12月7日；本次页面95 stars/28 forks/499 commits（不同缓存页数字变化，非使用人数）。CLI/MCP/UI共同操作非破坏性多轨composition，op log/undo/redo、FFmpeg渲染、Node24+、可覆盖FFmpeg路径；README称1684测试，非独立结果。重点核实轨道编辑、原音拆/静音、J/L、混音、精确时间区间及导出回读，不能用短视频/转写定位替代电影剪辑。当前第一直接Agent工具候选。
- Blender VSE：https://docs.blender.org/api/5.0/bpy.types.StripsMeta.html 、https://docs.blender.org/manual/en/latest/video_editing/edit/montage/strips/sound.html 、https://docs.blender.org/manual/en/latest/advanced/command_line/render.html 。原生Python添加movie/sound/effect strip，音量/淡变，.blend工程，background渲染。API随版本变化，锁实际Eric版本；现有Blender MCP是否支持VSE、可执行Python及Win/WSL路径待查，不默认安装新的MCP。候选官方API+薄CLI，而非自行开发编辑器；第三方Skill仅按缺口查。
- Cutscene：https://github.com/BryceOB13/cutscene 。MIT标记，当前页面5 stars/1 fork/68 commits。作者README称JSON EDL、FFmpeg6+、CLI/MCP、probe/contact_sheet/transcribe、逐帧源记录、QC、OTIO/FCP XML等导出，以及Codex/Claude实测日志；独立复现未核。macOS/Linux，Eric WSL候选。重点核实音轨自由编排、重叠/源区间、版本修订与可接管工程。轻量对照，不直接用于正式体系。
- OpenReelio：https://github.com/openreelio/openreelio 、https://github.com/openreelio/openreelio/blob/main/docs/AGENT_GUIDE.md 。MIT，95 stars/16 forks/2115 commits，项目明确Pre-Alpha；文档声明CLI/MCP、项目日志及快照、JSON输出、跨平台。观察候选，暂不优先运行。
- OpenTimelineIO：https://opentimelineio.readthedocs.io/en/latest/ 、https://opentimelineio.readthedocs.io/en/latest/tutorials/feature-matrix.html 。时间线/引用交换格式，非渲染器；adapter能力差异，效果不保证完整往返。不是必要的内部Schema，按互操作需要使用。
- DaVinci Resolve：专业人类接管/最终精修候选，第三方MCP及官方API/版本/外部脚本限制待核，不以GUI全功能推定API覆盖；当前非优先。
## Eric只读环境
DCR bash定位E6最新README；command -v仅发现 /home/sean/.local/bin/ffmpeg 和ffprobe，melt/kdenlive/blender不在WSL PATH；几个默认Windows安装目录未命中，不代表Windows或便携安装不存在。未启动软件，不安装，不调用MCP或GPU，不运行媒体合成。E4已证FFmpeg8.0及必要filters/encoders，仍为必要低成本对照。
## 下一步
新对话E7a-2详细核查限四条：MakeMyClip、MLT/Kdenlive或Shotcut、Blender VSE、Cutscene；OpenReelio及Resolve仅按实际缺口。固定版本/commit，核许可、源码入口、命令/工具实现、音频/剪辑数据语义、失败恢复、社区成熟度、真实样例及独立证据；先确认Eric既有Blender安装与MCP可用范围。不要默认遍历所有项目或历史。设一份相同素材/操作验证脚本：两段视频不同规格、独立音轨、实际in/out、J/L或跨镜声桥、音量淡变、播放粗剪、保存重开、局部替换与再渲染、用户编辑交接、无破坏源文件。比较正确性、CPU/GPU资源、集成与维护成本；区分官方能力、源码、作者测试、实际本机实测。安装或执行公开工具另需授权。Chat完成静态筛查后如有复杂取舍再用Astra审核；不在E7a-1选型或冻结。
