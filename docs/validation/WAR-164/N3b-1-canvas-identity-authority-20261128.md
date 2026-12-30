# WAR-164 · N3b-1 — Canvas 共享整数身份权威与创建预约验收

2026-11-28；N3b-1 scoped PASS / Ready for N3b-2。Eric DCR kshell；隔离工作树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128，HEAD 1af62f7281e4db99d7d4e225de80d911a5289067 + 累计补丁。依据 D2、N3a、N2c-3c。新代码5路径：canvas-agent/src/identity/canvas-identity-authority.ts、同名.test.ts、src/director-domain/integer-workspace-authority.ts、src/director-service/integer-runtime.ts、package.json。N2c累计source 4099/4099（3个改动文件用阶段前副本校验）；N2c累计patch仍为前置基线，不是本轮完整新树。未改Web、IDB、生产服务、正式数据。

## 1. 实现与契约
- Registry schema 2→3 fresh-only，新增 canvas_registry / canvas_creation_commands / canvas_allocations，唯一 C、CMD、(kind,id)；FK，整数范围，immutable guards、pending→ready、reserved→prepared→published 单调状态；cross-registry 关联和 allocator floor 校验。story_registry FK指向C。原reserveStory自动分配ST/C/CMD保留，并在同一Registry事务写ST/C，completeStory事务共同转ready；支持operator在已有ready普通C上预约唯一ST，不另分配C。普通C可独立存在。旧schema拒绝，不迁移已冻DB。
- Canvas创建预约由Workspace共享allocator一次分配精确实际CMD/C/N/L/M/F/IT/VW/G/CH/MSG需要数量（总数<=1024，无号段、无调用者指定业务ID），记录 namespace/C/operation/expectedRevision/intentSha/各类型ID集合。分配器先提交，Registry写入失败只允许gap。未收到预约不允许提交；拿到CMD可按scope读回，原命令保持不变。registry-level origin story READY表示Director绑定ready，**不等于浏览器graph已经持久化**，后续N3b-2验证。
- prepare绑定固定publicationSha、revision=expected+1及exact allocations，重复相同内容幂等，不同digest、namespace、C/CMD、预期revision/分配集合拒绝。ack仅允许operator in-process capability（owner仅预约/prepare/查询），必须先prepared，原确认精确重放；pending/未确认ID不可作为published provenance。新Runtime facade不开放HTTP ack或raw allocator。此处ack仅是可信adapter接入契约，测试用受控回执；**尚未验证IDB commit，不能将operator收到的proof本身当真实浏览器证据**。实际浏览器graph、receipt、CAS与publicationSha内容计算/校验在N3b-2；同预期revision多个预约可存在，只能由真实IDB CAS决定获胜者，不能将预约本身视为写成功。intentSha现由可信调用方提交，实际语义/graph digest待adapter校验。assertCanvasIdentity仅creation provenance，不证明现存对象或跨C共享M/F引用许可；N3b-2继续处理共享资产引用、删除/undo与旧窗口。
- 保留原WorkspaceLease、provision.lock、独立allocator、无新服务。旧N2恢复proof只认识Director历史，因此存在普通C或Canvas命令时拒绝旧beginRecovery与finishRecovery，显式fence仍可设置并保持，不用旧proof解除；N3c真实browser inventory/停写/fence闭合之前不提供完整恢复。纯Director既有恢复仍通过回归。未知/未发布预约保留，不因超时重用。

## 2. 实际实验
独立 HOME/XDG/TMP，CUDA_VISIBLE_DEVICES空、PYTHONDONTWRITEBYTECODE=1，WAR164_CANVAS_AUTH_EVIDENCE指定新fixtures。npm run test:canvas-identity-authority；第一次4/4 PASS 4215.086ms；增强普通C/Story关联、floor与旧恢复proof guard后新fixtures-final 4/4 PASS 3070.392ms（test-first.log/test-final.log）；first源码快照、原证据保留。最终测试严格TS PASS，npm run build PASS。
- 第一用例：普通C1/CMD1 pending时无ST、不可预约其objects/绑定ST/使用N；受控prepare+ack后ready、ST1/C2独立故事、ST2绑定原C1、C3 pending；C1的N不能在C2冒用，未登记C/ID、重复类型、错误类型/范围、不同capability、错误namespace/revision/intent/hash/allocations、超批均拒绝。runtime重开exact receipt；有效旧proof+完整最新floor也不能清除browser history fence；marker保留。保留两ST真实SQLite。
- 第二用例：SQLite trigger拒绝改ID、删allocation、reserved直接published；将专用测试Registry user_version置2，拒绝打开，文件bytes不变。此为版本门探针而非原V2完整migration测试；真实旧V2 frozen fixture未重开或改写。
- 第三用例：真实OS子进程于Registry reserve、prepare、ack的COMMIT前/后各SIGKILL，6个实际signal，捕获同CMD及状态；reserve-pre allocator已提交CMD2,N1/N2,L1,IT1/IT2但Registry回滚；下一CMD3,N3/N4,L2,IT3/IT4，gap不复用；reserve-post可读回；prepare-pre保持reserved、post prepared，ack-pre保持prepared且身份不可用、post published，原ack精确重放，allocator最终无额外分配。此为服务端SQLite事务切点，不是IDB端crash实验。
- 第四用例：4个实际子进程同步竞争同C1 expectedRevision1，各2N/1L/2IT，CMD2..5、8N、4L、8IT全部唯一；全部reserved，尚未发布，不能使用N。真实浏览器CAS获胜者/冲突待N3b-2。
- 最终npm test（加入新4专项）：376 tests / 374 pass / 0 fail / 2 gated skip，75648.750285ms。实际compiled隔离服务fresh HTTP回归1/1 pass（另1 gated skip）1944.255239ms。此前专业fixture registry schema2不再作为schema3运行基线，未重跑真实专业gated项；后续以新schema3 fixture重建必要N2联动验证，保留原冻结证据，不做自动迁移。未声称全部专业任务新schema已实测。
- 两轮8个fixture registry，全库SQLite quick_check/FK PASS（其中故意改version2的2个反例均完整）；保留未知预约及marker。原I4c source4045/4045，前序稳定保护1776/1776（含N2c-3c 109）；已知零byte WAL absent未变。原3000/8190/17373监听，隔离3324/17474未监听；实际生产未启动/重启/改写。真实GPU/H3/Codex推理=0。

## 3. 冻结与复现
证据根 /home/sean/.local/share/canvas-lab-validation/WAR-164/N3b-1/：
- N3b-1-source.patch SHA256 74bf6582912d8033f02b97cb9f036be5e5defd0443354b0a4e680df680f9a2ae（reverse-check PASS）
- source-manifest.json 5文件 SHA256 aae6759fa38931c3ce36c0fcc2ac1d0c00748ce7a80b045eea175ae9b1134409
- fixture-evidence-manifest.json 30文件/3063808 bytes SHA256 e46f3970df0d2fe5fa9d71e716e4ddaf1089a40d61c8a9e780359b8f980fb11b
- registry-states.json SHA256 0c887bc9ceaaccde735300319c69a31bb968748a0b19447e90ce4b720562a8ed
- protection-recheck.json SHA256 5617c7611f2eb627da37f90276277ec6e160050827dea323f8d5b94049720edc
复现从当前源码以新的空临时目录运行 npm run test:canvas-identity-authority，若保留证据设置WAR164_CANVAS_AUTH_EVIDENCE到新目录；不要重用带fence/反例版本/未知预约的fixtures-final。未提交/merge/deploy，未创建正式新Workspace。

## 4. 下一步
N3b-2：隔离真实Chrome、新namespace/IDB schema与严格图校验、创建预约 exact semantic payload及publication digest、同一IDB事务graph+CMD receipt、同revision竞争仅一成功、实际回执丢失重开确认、旧版拒绝、pending/未发布fail-closed、真实browser adapter与可信确认边界（无裸operator ack暴露）；同时验证M/F共享引用与VW/IT等存储契约，实际IDB恢复fence基础。若跨存储权威无法闭合，回到设计而非伪造proof。N3b-3才全面替换Web创建路径；N3c维护恢复与延迟；N4产品接线。WAR-164 In Progress、WAR-159阻塞保持。
