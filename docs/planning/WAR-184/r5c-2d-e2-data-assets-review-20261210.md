# WAR-184 · R5c-2d E2 · 创作数据与资产核查
2026-12-10，Chat直接只读核查，Conditional Pass（现有实现与缺口候选，非运行全验收或冻结）。E1用户确认继续；未委派Worker、不调用Astra/Strata、不改业务代码/Skill/部署。
## 1 版本与范围
执行部署来源preflight：systemd active MainPID440，发布R=/home/sean/.local/share/canvas-lab/releases/unified-90ae2b8-war174-i7r1；V1开发D=/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204 HEAD 0ce98ac。R与D逐字节抽查相同：packages/ai-director/src/director-domain/knowledge-documents.ts、revision-store.ts、packages/shared/src/sync-records.ts、resource-references.ts、packages/workbench/src/stores/use-asset-store.ts。store.ts、professional-identities.ts等有开发差异，未逐条确认其全部影响，不能把开发版本当已部署。研究旧checkout只写报告；本次未重读全部历史。
## 2 能力矩阵（路径相对R）
| 需求 | 实际源码/接口与证据 | 建议 |
|---|---|---|
| 作品原文、MD、来源与版本 | packages/ai-director/src/director-domain/knowledge-documents.ts:4–13,51–72，S/N/MD/WK/CP精确引用、来源SHA及区间quote，MD版本父链；store.ts:559–610检查actor、幂等command、expectedParent、来源hash及anchor，Blob存储；operator-http.ts:39–44目录、读取、提交 | 复用；A+不强制N，来源及引用扩展按真实消费需要 |
| 工作/候选/创作决定 | knowledge-documents.ts:15–40工作owner固定script，创作决定绑定N父版本、候选与target；store.ts:400–437要求script主会话、N对象和候选来源。当前目录实际WK/CP版本0、决定0 | 现有CD不是通用创作决定；简化/解耦，保留显式采用、来源、版本冲突与可追溯；不直接套用旧约束 |
| 实体、镜头及媒体身份 | store.ts:39–69对象种类entity/scene/shot/segment/take、对象ID/父对象/版本/Blob/发布；:613–669实体保存底层、CAS与不可变版本。已部署实现存在，但本次所读DB没有entity行，未证当前Agent到实体创建/视觉或音色参考完整链 | 复用身份、版本及存储原语，具体实体/参考关系待最小设计；不把所有对象强制分层 |
| 原生资产库及媒体历史 | packages/shared/src/sync-records.ts:9–39文本/图/视频/音频资产、metadata、storageKey，:96–128媒体引用与生成记录；:156–162生成资源追踪（引用默认images，音频输出media）；packages/server/src/storage/fs-storage.ts:27–30本地文件集合；packages/workbench/src/stores/use-asset-store.ts:57–64,122–123,208–221资产保存/更新/删除 | 直接复用真实媒体存储；资产记录可更新不等于不可变专业版本；源素材版本绑定/引用角色/文件可用性要明确 |
| 声音身份、音色与音效 | 原生音频资产/记录存在；workbench/src/components/audio-settings-panel.tsx:139–157账户音色选择；elevenlabs-voice-design.tsx:20–38设计/预览/保存供应商音色UI。专业实体稳定声音身份→参考音频/音色ID→生成请求消费及版本尚未找到完整链；未调用供应商 | 按需建立实体声音参考与媒体引用的薄连接，保留身份/表演/驱动轨/混音区别。不可假定已支持音色参考控制、声效或同步，E3继续 |
| 局部修订、依赖、素材替换 | revision-store.ts:113–251已有精确/未知依赖、影响传播及任务替代；:317–332输出失效传播；:372–381 take选择与父对象校验；operator-http.ts:67–73修订选择、take媒体、审核及选择。packages/shared/src/resource-references.ts:19–64已有存储引用扫描；两套引用不是同一语义依赖机制 | 保留旧实现作为能力候选，先复用显式依赖/版本及标记待复核；不强制完整任务图、自动重生成；A+的MD/媒体/决定跨类型依赖、替换后粗剪与语义复核未证 |
| 恢复及回收 | store.ts:474–510列回收及专业工作/知识版本回收恢复；MD历史父链；资产库更新/删除另有原生引用扫描 | 保留历史/恢复能力；未实测还原媒体/剪辑时间线或跨体系一致性 |
## 3 实际存储只读证据
native/host.mts:5–6绑定 workspace；director PID456 lsof显示stories及story内domain.sqlite在使用。以SQLite URI mode=ro + PRAGMA query_only检查 human-acceptance-20261202/stories/*/domain.sqlite及story/domain.sqlite，5库均schema19，0错误；合计projects5，objects17（scene5/segment5/take5/shot2/entity0），versions3，knowledge_document_versions4，professional_work_versions0，creative_decisions0，tasks19，output_invalidations0，take_choices0。workspace/library JSON元数据计数7资产（image4/video2/audio1）；assets/images 14文件，assets/media 12文件（含6 json、2 mp3、2 mp4、2 bin，不是12媒体）。这些是实际持久化记录，不验证所有文件可解码、正确关联或专业质量，也不推断其他历史/开发数据不存在。不读取私人正文/凭据，不写入业务数据。
## 4 候选最小工程方向
两套底座：专业知识与对象版本（SQLite+Blob）和原生Canvas资产文件/历史/引用。保持原始剧情与当前采用决定可定位；专业MD/创作产物可附必要依据，媒体资产通过稳定引用连到实体/镜头/生成请求/实际素材，区分设计基准、实际参考、首帧、采用区间；声音引用按需。不新建媒体库或全量图谱，不预设统一复杂Schema。复用明确来源/父版/CAS/幂等/历史，旧N绑定CD与script限定WK/CP需作为E5简化点。媒体资产与专业版本目前未证通用桥接，需核E3生成消费和E4时间线后才确定最小字段/连接，不在本轮冻结。局部修改先标记受影响产物、语义扫查再决定重做，保留旧素材；不默认自动重跑旧RevisionStore全任务图。
## 5 证据限制与下一步
源码、接口、服务部署及部分持久化有证，未新建实体/声音资产、未发送Agent turn、未实测替换/恢复/依赖失效、未观看/试听；没有专业质量证据。未全面比对V1所有后续改动。E2 Conditional Pass，待用户讨论后进入E3生成与真实媒体感知；E3需区分后端接受参考、工具注册、Agent调用、模型能感知什么；E4核粗剪/导出，E5再决定旧工程退役。
