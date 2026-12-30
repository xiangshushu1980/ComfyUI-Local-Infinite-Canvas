# WAR-186 · R2e-1 固定光心全景局部编辑离线验证
## 用户决定
当前只做固定光心全景任意朝向取景，不研究相机平移/新光心一致性；成果在独立新画布审阅，不修改WAR-184既有画布。GPU新批次仍须明确批准。
## 上游复用
冻结Panorama Stickers v2.2.4 的 README_ZH 和 example_workflows/qwen-image-2.1-panorama-cutout.json 明确 Camera截取→Qwen重绘→原位置回贴；新版PanoramaStudio示例以及旧PanoramaCutout/PanoramaStickers接口可作为后续参考。上游使用缺失普通非Turbo INT8，本批不精确复现，先复用既有Turbo和独立CPU球面投影以明确像素不变约束；不安装或改变共享节点，不把本地CPU实现称为上游实跑。
## CPU实证
B0源SHA c99e3261ca60e449c25ab25fcadf7ef59336422f0cd0e20f4c30b3cc189d0f61。固定 yaw65/pitch-25/HFOV112、1200x960透视截取，编辑掩码覆盖全部三把椅、桌及附近可用地面，羽化16px；初始较大掩码及缩小后的证据均保留。最终候选掩码支撑占ERP 11.2772%；无操作回贴字节像素一致，遮罩外完全一致。人工色块测试实际改变0.34375%像素，证实固定坐标回投；不代表生成修订效果。差分回贴避免无操作重采样破坏，可能造成边缘色差、残影、纹理变化；真实编辑须视觉门。
## GPU下一批（尚未授权）
C0：B0完整ERP参考→直接定向编辑，2048x1024。C1：B0指定透视截取→普通Qwen编辑1200x960→原球面CPU差分羽化回贴。两者同Turbo8步/CFG1 Euler/simple/seed421125，各一次，不换模型；路线对照而非严格消融。目标：移除远端多余椅，恰好两把相对，桌椅组合离窗墙、可辨空地；固定视角、墙窗门及蓝碟材质光照。C1必须先检查原裁图与实际新图尺寸、构图和遮罩覆盖，再合成；如物体超出掩码/相机漂移则不强贴，停止。对比改前后全景、多个方向的共享修改、接缝、极点、遮罩外差异；C0不假定保持其他区域。无真实几何度量。先重查Hive/队列/在线schema、取得真实独占租约；终态记录并释放，不干扰其他任务。最多2次GPU生成，暂无4K/8K、多seed、额外模型、生产集成。当前仅CPU及文件准备。
## Canvas审阅
现有规范Origin http://canvas.localhost/canvas，3000/health在线但clients=0、hasCanvas=false，浏览器IndexedDB项目需实际用户Origin导入；不绕过API改浏览器数据库，不启动退役Agent。按现行v3 ZIP格式及既有参考包构建独立 WAR-186-panorama-review-v1.zip，含22节点、18图片媒体；A0-A3实际结果及取景、原始/投影/历史负对照、B0/B1及桌椅问题、R2e裁图/遮罩（非AI结果）。含4个合并文字摘要，未使用未验证Markdown/全景插件写入；静态原图可手工用3D全景节点查看。ZIP CRC、所有媒体字节/SHA通过，Windows Downloads/WAR-186副本SHA一致。未实际导入用户浏览器，需用户在项目列表导入该ZIP，新项目ID由应用分配；不冒称画布已创建。后续实际生成成果追加至独立审阅项目或新版本ZIP。证据 docs/validation/WAR-186/r2e-prep/，prepared-sha256.txt。未提交Git。
