# WAR-171 E4c — LightX2V 统一与 Tela 性价比参考
用户决定：ComfyUI 改 LightX2V 8-step，Tela 以4090最佳性价比为目标，按分辨率MP与时长显示参考生成时间，超出推荐区间警告，积累实测用时。
- 两后端同 INT8 Ref2VA ConvRot 底模、同 LightX2V Turbo v1.0 768p LoRA strength1.0、8-step、Euler、12/3 shift；Comfy固定图改 LoraLoaderModelOnly + ManualSigmas（同 Tela 9个 shifted video sigma knots）、保留 Sage KJ Auto；Tela native FP8 Sage、Spark off。ComfyUI实际 object_info 确认 LoRA 和节点存在，当前正式目录动态读取已显示新名称且资源 ready；新图未做真实GPU生成，不能以历史PDD速度作为该工作流数据。原 h3-fast-v1 ID 保留，revision更新需确认。
- Tela原生 catalog v2，size=1024x576/1344x736（0.59/0.99MP），frame选择显示秒数；原参数默认保持1024x576/243帧。直出性价比边界243/141帧：T8 243f/50层，T9 260f/47层；T9c 141f/50层，158f/47层。超过警告、不在推荐边界强制拒绝；执行硬上限分别362/243帧，固定窗口仅开放已实测 481/345帧，窗口243/141，overlap39，0.99MP pin；未经验证的更大尺寸/更长时长暂不开放。参考图较多也提醒驻留风险。实际尺寸、帧数、24fps、音频均进入原冻结和成品验证。
- 参考时间基于T2/T3/T5–T9d实际response wall_ms与dit_ms，区别 render 与端到端；冷启动5.17s render约89s（热39–42s），0.59MP 243f约114s render/78s DiT，0.99MP 141f约107s/74s，158f 125s/89s，243f 221s/182s；固定窗口0.59MP481f276s，0.99MP345f264s。采样范围内插值明确标估算，范围外只提示邻近实测。非同参INT4历史不冒充自身数据。
- ModelTasks terminal snapshot generationTiming.elapsedMs（首次准入到服务端完成；Comfy含实例启动/CPU回执）、Tela实际 HTTP wall_ms/dit_ms入既有receipt并保存于task；恢复不伪造跨停机 elapsed；目录读最近100次Tela成功实际记录，按size/frames/mode/text/refs精确匹配，中位数作端到端参考。画布本地视频保存generationTiming，展示上次用时；回填后自动刷新目录。不新建统计库。参考估算仍受具体提示词/参考图内容、缓存、模型版本和GPU占用影响。
- 验证：15项服务端协议/任务回归PASS（含实际耗时落盘及样本读取），2项固定图/登记测试PASS，8项workbench测试PASS，Vite build PASS；server tsc仍只有既有 src/server/models.ts TS2769。未执行本次真实GPU，未做本次正式浏览器验收。同步 WAR-170 D4 I2 正在修改同一主线，存在未提交业务变更；只提交WAR-171文件，不重启或发布混合构建，待共同发布窗口重新构建。当前正式进程仍旧 E4b；Comfy动态工作流配置已变化，Tela新参数/用时记录须正式更新服务后生效。

## E4c-R1 参数界面反馈
用户要求推荐帧数代替时长作为选择依据，分辨率及枚举使用 Radio。Tela 分辨率/生成模式/帧数/文本编码器采用原生单选组，随机种子仍数字输入。帧数主显示，秒数仅括号辅助；0.59MP 直出选124/192/243/260/294/362，推荐243，后3项黄色；0.99MP 直出选141/158/243，推荐141，后2项黄色；固定窗口分别481/345。已合法的历史非预设值保留可见；切换分辨率或模式显式选对应推荐默认值；不在尺寸间暗示未经实测的质量/性能。保留原执行边界、耗时参考及节点记录。参考 modern-web-guidance brand-consistent-forms，使用原生 radio、fieldset/legend、独立 name。9项前端定向测试+3项服务端目录/协议测试通过。未执行真实GPU或新正式浏览器验收。WAR-170并行工作仍未收口，本次只提交相关4文件，未统一部署。

## E4c-R2 ComfyUI 参数统一
用户要求 ComfyUI 同样采用 Radio，后端不存在的选项不显示。Comfy H3 与 Tela 复用原生 WorkflowRadio，分辨率 0.59MP/0.99MP，原宽高参数原样映射，合法历史自定义尺寸保留；帧数采用同源 17k+5 预设但按 Comfy 当前 definition 96–355 请求范围过滤，首选124/141/158/192/243/260/294/345；保留旧请求（如121实际对齐124），显示实际帧数/片长，不重复同一输出帧数。分辨率切换不强改 Comfy 帧数；不显示 Tela 专属文本编码器/窗口模式或移植其性能推荐警告。种子仍数字输入，未来真实生成计时继续记录。没有修改服务端参数契约或 Qwen 工作流。11 项前端定向测试通过。D4 I3 已提交但仍待统一发布验收，因此未重启正式服务或覆盖正式静态资源；此次无需 GPU。

## E4c-R3 独立 MP / 长宽比选择
用户要求分辨率+原生常用长宽比。两 H3 复用同一个 H3SizeRadio；0.59/0.99 MP 两档与原生图片固定九比例（1:1/2:3/3:2/4:3/3:4/16:9/9:16/21:9/9:21）独立单选，18种具体尺寸，32像素对齐、面积不超过各档实测横屏预算，显示真实输出宽高及MP；比率为对齐后的近似值，默认16:9。Tela v3 size 枚举扩展、实际尺寸与冻结/回填验证一致，性能阈值按MP档位，非实测比例提示按横屏估算，成功样本仍按具体尺寸匹配；同档比例切换保持帧数，MP档位切换选择推荐帧数。Comfy宽高上限扩大至1536以支持竖屏及超宽，服务端保持旧总面积1344*768上限，保留合法旧尺寸；不新增不支持参数。原生图片/视频已有的通用比例配置不改，不增加auto比例。12前端+12 Tela服务端+2 Comfy固定图测试通过（含竖屏请求和面积拒绝）；新比例真实GPU与正式浏览器尚未验收。未统一部署，正式服务仍旧E4b；动态Comfy注册表可提前读到新配置，完整服务端面积校验随统一部署生效。

## E4c 正式部署（用户授权）
2026-12-05 23:42 CST，主线 f72238f（含已提交 WAR-170 修改），工作树干净，重建 Vite PASS；确认 Canvas 无运行任务、Comfy 队列0/0、Hive free 后发布静态资源并重启 Canvas，health PASS。正式目录 Qwen Image 2.1 · ComfyUI / H3 LightX2V 8-step · ComfyUI / Tela H3 Ref2VA v3（18尺寸）。真实浏览器验收画布 WAR171-E4C-PARAMETERS：Tela 9:16、0.99MP→736×1344、推荐141帧、158帧警告、文本编码器可见；Comfy 相同尺寸及243帧 Radio、无文本编码器/生成模式、保存宽736高1344 length243 PASS。证据 /home/sean/projects/tela-lab/WAR-171/v0.4.4/evidence/E4c-deploy-20261205/（含截图、目录、浏览器日志、旧静态资源副本）。Comfy active/空队列、Tela inactive、Hive free；未执行本轮GPU，LightX2V新图真实生成、非横屏性能、连续跨后端真实切换仍待验收。未单独安装或修改WAR-170插件，不宣称其业务验收完成。
