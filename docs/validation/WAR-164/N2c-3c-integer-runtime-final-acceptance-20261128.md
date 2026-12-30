# WAR-164 · N2c-3c — Director 整数 Runtime 最终联合验收与冻结

2026-11-28；结论 N2c 限定 PASS / Ready for N3（不是 WAR-164 Done，不是 N6 独立复核或正式切换）。Eric / DCR kshell；隔离树 /home/sean/projects/canvas-lab-worktrees/war-164-p05-20261128；HEAD 1af62f7281e4db99d7d4e225de80d911a5289067；累计未提交变更。3b 2文件 hash/bytes 与 reverse-check PASS。当前阶段不改变业务源码。

## 1. 最终联合 clean 复验
证据 /home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-3c/。clone.py 从 d2 runtime-copy 核验99冻结文件后复制全新 joint-copy，重绑两个 Story/allocator/registry/backend 根，只对隔离副本操作，不改历史 sidecar、生产数据或原冻结。独立 HOME/XDG/TMP，CUDA_VISIBLE_DEVICES 空、PYTHONDONTWRITEBYTECODE=1。执行 npm run test:integer-runtime-joint，WAR164_JOINT_COPY=新副本，WAR164_COMPILER_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-164/N2c-2c2/test-tmp/compiler-copy/ws/stories/ST1，WAR164_BLOCKING_SOURCE=/home/sean/.local/share/canvas-lab-validation/WAR-159/I4c/story，WAR164_MEDIA_FIXTURE=该story/native-h3/4fe1e6e6-1423-4ab3-93a5-3906756423b1/output-00.mp4。
- joint-clean.log 单次 clean 1/1 PASS，80658.846082ms；修正3a测试在新副本完成整段，关闭3a分段验收遗留。
- ST1 SC1/V4、S5/A1与S9/A3、44mm local lens、SEG1/V7冻结 digest、A10实际离线编译与A9受控Codex证据；ST2 A11 CPU PAN 97帧复用，状态及结果不变。原Native A8路径绑定不符拒绝，未改写；新 T13/A12 受控 lost-ACK HTTP仅1 POST，复用原MP4。
- 实际technical PASS、director PASS 是受控评价 fixture，非新的用户审片。模拟 selected拒绝；CMD35 rejected exact replay及stale CAS；CMD37 SC1/V15 S9/V16，S5/V2/A1保留，A3/A7/A12失效；依赖未知时不自动重算。重开后完整历史，随后正式locked Backend API写入迟到external dispute，动态失效与原媒体SHA回读通过。A12 terminal success/external dispute故意保留，非干净恢复checkpoint。
- 3b 真实8次SIGKILL（camera BL、compiler version、native take、choice COMMIT各前后）单次1/1 PASS 136.789s，显式conflict status和跨ST unknown资源门禁均已实测，沿用冻结证据，不重跑昂贵步骤。

## 2. 结构、协议和授权审计
依据 N2c-1 / D2 契约及当前源码，编译后 TS AST 从 dist/index.js、dist/director-service/integer-runtime.js、dist/director-service/integer-service-cli.js 递归本地import/export与字面动态import，分别21/45/47 modules，legacy writer/schema/resolver/story-registry依赖0，非字面动态import 0。普通 Agent 仍独立无 Director writer；专用整数CLI为隔离入口，N4接正式API/MCP/Web而不是并存双writer。旧源码/测试和旧Web产物仍保留在累计树，未视为活动新Director；N3/N4继续退役非本阶段旧界面。AST证明限已扫描入口及本地模块，不声称所有外部依赖代码全量审计。
- integer-runtime/1 只loopback、显式init/reopen、operator与owner独立私有token、strict signed32bit JSON scope/CMD、角色隔离、唯一runtime、错误scope/legacy env/旧route拒绝，启动先reconcile、健康不披露业务、无外部dispatch/poll HTTP；d4 真实专业启动恢复、CPU在途SIGTERM drain证据保留。本轮实际 compiled fresh HTTP测试复验通过。真实生产API不在此隔离入口。
- Runtime operator/owner/reviewer对象capability不同，session从registry取ST/C/root；typed专业执行、风险/Gate、workflow/batch与资源权限分离，raw claim/receipt/store不由facade暴露。scheduler单exclusive；local tick只camera/offline，显式operator external dispatch；pollNative只既有history、无submit；stop drain不强杀worker。3a typed review/choice/revision facade已覆盖。
- integer业务identity由allocator正整数32bit、scope/registry/backend绑定授权，不凭高水位认定归属。schema实际业务键INTEGER；ordinal仅版本/attempt的对象内顺序，不是UUID映射、不用于分配业务id。FrozenRequest director-request/2拒绝requestId、使用ST/C/T/A及exact request hash。
- 允许例外：workspace/backend随机namespace持久权威及临时文件/provision stage随机名；sha256内容完整性；Codex RPC requestId/thread/turn与Comfy prompt/Hive lease等外部opaque ID；普通Canvas旧projectId/clientId/节点等留N3/N4。integer-camera读取历史SceneMap projectKey/S01/S02局部资产，localSlots仅瞬态两槽纯证明；BL2成员按真实shotId S5/S9，orderedShots从实际Plan解析且拒绝重复；integer-pan只适配历史资产键。共享legacy blocking/professional-frame helper保留其历史检验与worker hash，未启用旧writer；compiler显式传实际orderedShotIds和offline=true，不走默认S01/S02。扫描命中清单在三个import-graph JSON，未将字符串零命中当唯一门。
- 受信根/恢复floor、注册CAS、跨workspace共享backend、global reserve/intent/terminal断点及动态争议由N2c-2a/b及全量回归覆盖；无法仅凭已回滚DB检测同路径静默回滚，缺可信floor拒绝，不宣称自动灾备或迁移。真实Hive/实际Codex app-server/真实H3/生产资源状态查询未验；真实Take正式选择未用新模型执行，专用fixture正向CAS历史测试通过；长期卡死有界stop、生产上线与最终独立复核待后续。此次无生产改动，无真实GPU/H3/Codex推理。

## 3. 回归及证据
npm run build PASS；npm test 372 tests / 370 pass / 0 fail / 2 gated skip，75014.163675ms。额外独立 tsx 8个测试文件（integer-camera-store、integer-compiler-store、integer-external-store、integer-external-fence、evidence-read-scope、integer-native-fence、integer-runtime-professional、integer-service）：12 tests / 4 pass / 0 fail / 8 gated skip，1979.856468ms；通过ordered pair、operation-local evidence snapshot、blob reuse、compiled isolated fresh HTTP。所有跳过项是环境依赖，沿用c1/c2/c3/d2/d3/d4此前真实受控专项证据，不计本轮PASS；本轮不重复这些fixture，未将累计证据视为全套单次执行。联合1/1另计；严格TS针对joint/crash/service/recovery测试 PASS。所有新副本SQLite quick_check/FK PASS。原I4c源码4045/4045，前序稳定证据1667/1667，既有I4c零字节WAL absent保持。正式environment文件0，生产3000/17373/8190监听、3324/17474无监听，未重启或部署。

## 4. 可重建累计冻结
累计HEAD→当前隔离树包括继承的旧I4/short ID及本任务改动；119 changed paths，4099 tracked/nonignored files，共180673519 bytes（不含ignored运行环境依赖/实验数据）。使用单独GIT_INDEX_FILE read-tree HEAD + add -A，binary full-index patch；reverse-check PASS，第二临时index从HEAD实际cached apply，stage entries与冻结index byte-exact，原暂存区未改变，无commit/merge。补丁应用报告37行新增空白警告，保留原内容未为样式改动；非阻塞，重建一致。累计清单逐文件回读4099/4099。
- N2c-cumulative.patch SHA256 85437d51f455607a04783e0426ebe7efa209e0ddb40517ea864e099cc2eb1c20。
- cumulative-source-manifest.json SHA256 01d9d89c91c93061354c54a9e34e46810a6a2e9f1a1c607ff1d3b517c8ed532c。
- freeze-tree-entries.nul SHA256 858fea3a1d705bc7fee40530c19b0e54a87348975ff7fff1c1de48b4c0230623；reconstruct-tree-entries.nul一致。
- joint-evidence-manifest.json（109文件、289320603 bytes）SHA256 2caa0509e19c8f4b22c46a0a2d339e7772b526ae74653277ee6164270ff71b66。
- final-attempt-states.json SHA256 deb17e8d2a15a0afdc928b8a82db1797ad98255e58914bba65d71d9b032417f8。
- protection-recheck.json SHA256 6b5e8eead0385af1c16399d5fcd577ad62947979f166d29c4401bc139380f64a。
- import-graph-index.js.json 8e58c9ba829b4b43b7ea1df1c0736ad4bb8e2872edb2b1d8cdaca7e41849003c；import-graph-director-service-integer-runtime.js.json 097f56da7bd256964da306a1679ec186938a20503071479406993e2fb0428bb1；import-graph-director-service-integer-service-cli.js.json 8d397b6f31d22de659a355280b8cf2e213dbef155f9072e5fa5c57245ae9211e。
所有上述在本机证据根，不宣称异机备份；新正式环境保持空，不用有争议的fixture作为生产数据。

## 5. 结论与接续
N2c-3c PASS，N2c Director 整数 Runtime 限定验收完成，进入N3；不是正式产品可用性或实际外部执行的完全证明。N3先做普通Canvas身份现场审计与实施计划，按D2共享allocator/registry的 C、N、L等整数身份，持久化/多窗口CAS/恢复停写契约、避免UUID映射和自动迁移；不能提前接N4产品API或改正式数据。N4产品HTTP/MCP/Agent/Web，N5新故事创作与实际上下文/UI对照，N6独立复核及用户批准切换。WAR-164 In Progress，阻塞WAR-159保持；旧服务原样。
