# WAR-169 P5e-CS4b · Qwen Image 2.1 编辑体验
日期 2026-12-03。候选工作树 /home/sean/projects/canvas-lab-worktrees/war-169-v1-integration-20261202。
基线 b05e01c138653555f4c390a26e3d43f721fa3ec2；实施 c464eaa03fcc0a2daf9ab5afdfd4e1982c297359。限定 PASS，浏览器操作与实际工作流参数模拟，不是真实模型质量验收。
## 实现和取舍
- 复用官方 CanvasNodeMaskEditDialog 的画笔、擦除、撤销、缩放等交互；新增独立导出黑白蒙版按钮，不需要提示词、不调用模型。原 alpha selection 阈值转为白255/黑0不透明 PNG，通过通用 host action nodeExportImageMask 读取原件实际尺寸、nearest-neighbor 映射、prepareImage 原生保存；生成普通图片节点并连接原图，记录 maskSourceKey。保留原蓝色叠加图、导出/立刻生成的线上行为，不更改官方模型调用。
- NativePanel 选择 source+mask；浏览器执行前解码原始资产，检查蒙版来源（如有 maskSourceKey）、尺寸、灰度/不透明和非空，素材引用变动拒绝。此像素/比例检查目前是插件侧，不等价于 HTTP 任意客户端的服务器门禁；服务端仍验证角色、参数和冻结素材 hash。原蒙版输出适用于本地 inpaint，未自动创建或执行工作流。
- 接入原 outpaint graph：四方向整数 padding 0..4096，feathering，最终宽高 1..8192，至少一个方向扩展，encode resolution=0；megapixels=min(4,max(.1,width*height/1024²))，复用旧逻辑，最终 node18 ImageScale；保留原图中 mandatory outpaint LoRA。插件读取实际原图尺寸，默认输出跟随扩展画布，可指定等比缩放，比例错误在插件执行前拒绝。采用数字四边参数而非旧拖拽扩图 UI，未迁移整套旧界面。
- 多图编辑原图/参考图角色与旧编号重排复用；新增参考图上移控件，单一参考图的浏览器执行已验收，多于一张参考图时上移交互未专项验收。文生图显式宽高。
## 实际测试
Eric DCR 在线，工作树和 CS4a-2 报告 SHA 一致。隔离构建官方 CLI UI 到证据目录（不覆盖正式 dist），构建耗时12.13s。Playwright Chromium 禁 GPU、网络限制本地测试 origin，实际官方服务端与插件；Hive/ComfyUI 为随机端口 mock，输入是合成 PNG，结果为2x2 PNG；没有真实 GPU/租约/推理。
- outpaint browser 8.240s：2x2 原图，right64/bottom32，自动尺寸66x34，错误高度80触发比例拒绝且零提交，恢复自动尺寸后实际图节点2、4、10、18绑定断言通过；1 submit/1 mock acquire/1 release/1 upload，结果显示、插入原生素材并刷新恢复。尺寸小是测试 fixture，非真实模型可生成尺寸。
- edit browser 4.651s：2张不同参考图，修改图1参考图2重写为修改图片2参考图片1，实际绑定按原规则重排，2 uploads；1 submit/1 acquire/1 release，原生结果保存及刷新。
- t2i browser 4.543s：宽768高1024、seed42、无参考图，图中 latent 来源与尺寸正确；0 uploads，1 submit/1 acquire/1 release，原生结果保存及刷新。
- mask browser r4 6.361s：通过原图节点官方 hover toolbar 点击真实局部编辑器，原图256x256，画笔轨迹后导出黑白蒙版，原生素材尺寸256x256，白13597/黑51939/其他0，导出期间0 prompt。先选错误2x2蒙版被插件拒绝且0 prompt，再使用新蒙版，实际 inpaint source/mask、CFG2.5、seed42、LoRA 绑定；1 prompt/1 acquire/1 release/2 uploads，原生图片节点和结果预览刷新保留。前三轮浏览器失败是测试定位（工具实际 aria-label、隐藏标题重复），已保留日志，未改官方工具入口。大尺寸预览缩放与导出原件尺寸映射实现已接线，未做专项大图试验。
- 默认 server/plugin 回归12 PASS/7 opt-in skip，10.249s；本轮四项 opt-in 浏览器均 PASS，其余三项为前阶段 Qwen/Krea HTTP/browser 入口，本轮未重复。Workbench 原有221/221 PASS（1.463s）；插件 typecheck/build PASS；实际官方 UI Vite build PASS。server tsc 仍原有 TS2769（150行）；Workbench 全量 tsc 23错误，git archive HEAD 基线23、候选23、差集0，无新增错误；保留原问题，不扩大修复范围。git diff --check PASS。
## 下一步与限制
CS4b 限定完成。CS4c H3（t2v、frames、ref2va）及 typed 视频/音频素材、上传与结果契约，先模拟验证。仍不启用真实 provider verifier、GPU或正式切换；CS5 单独资源/部署门。真实 Qwen 效果、最终尺寸和遮罩边缘生成质量仍未证明；四边数字控制非拖拽编辑器；多参考排序和大图缩略图导出需后续按实际体验验证。保留旧 Gateway 与历史节点。
## 证据
目录：/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/evidence/P5e-CS4b-qwen-edit-20261203
- ui-build-r1.log SHA256 c809144ce3bb40fe2e8229ab870819338c34a093901873e8a8d782df5de08e05
- qwen-browser-modes-r1.log SHA256 c1ab10c672b62fa8b3d52f503097d412e762d5b55ccea74198e0bf1da05c2743
- mask-browser-r1.log SHA256 2d72782f88577c0f4b9aded97cb65734b72608788d3355311bd18b1339c1576d
- mask-browser-r2.log SHA256 c9a938b3be86648c3be8748664b9f01162162b5a1f241d046e4e946bff7a4d71
- mask-browser-r3.log SHA256 0fe19aa95f0e8e1ca2a9bc172ab2dcf1bcd0a68c926c90f35d8fd51007ce00f0
- mask-browser-r4.log SHA256 734ad3ef3fadff2230b563152df99abdf0fd6b4d0f0be4048be2de43fad5f5f2
- browser-Qwen-outpaint-result.png SHA256 ec1edb16bee2d824918372be56ea7ec6930b99fdcafe2a65620086add58ae768
- browser-Qwen-edit-result.png SHA256 e8216a98957b6f9b162505dd90729580f3336aa728c0df8f5c4790ae21ab1e91
- browser-Qwen-t2i-result.png SHA256 3b71e2cff03f1899dcfa41282949c67df320016d52a8fc6adea11ea33e119a94
- browser-Qwen-mask-export-layout.png SHA256 ac1495c0b9237cc9441ac923764d5a00ab863ebe2729ddbafa5d76a16eebd67a
- browser-Qwen-mask-export-result.png SHA256 c200dc70686ffa0a3ec3bd301dc700602f714f39cdefbfdb343b487c1f88dfd9
- server-final.log SHA256 ed99122b3e199ea5697454f72b9997d039a311cd0787ed026171e801c96c16da
- workbench-regression.log SHA256 65a8a4c5a08d18007d5454620023e58665cff066d588d61627b29958b9490840
- plugin-tsc.log SHA256 509af9785675ca6983c4659e0f1a0236c6c1c0b5de04688b86f7f2109e83d175
- server-tsc.log SHA256 d0e83f770006b290dc69eb3eb0a08831f0aa118d66fa16766165239293e534b1
- workbench-tsc.log SHA256 830c5af6e5994282834ac557bf619e2283bcff0ba58b138bdbc4a70e46a1fe3e
- workbench-tsc-baseline.log SHA256 b549227fb30460e1f29c99a468f9cc51c25319d88b9c5b6149c59914f8bc79ca
