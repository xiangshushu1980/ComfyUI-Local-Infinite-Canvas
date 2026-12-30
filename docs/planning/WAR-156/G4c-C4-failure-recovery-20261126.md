# WAR-156 · G4c C4 失败保护与部分确认

C4 PASS。本机受控故障注入；冻结 G4b 候选 bbf61a4412915a076a2cbd3d19a67d1bee72c9ef；C0 实验基线 a09429bf77dc3accae6ad6045273cf7f0f9df496。ChatGPT 直接执行，无 Astra。仅隔离 B-pdocs 副本操作，不改真实项目或生产。

## 输入与裁定

预注册 c4-preregister.json 后在 B 新增两份独立合成收据：不同 JSON 对象可出现同名键；原始响应缺失时原始重复键检查未验证。实际读取两份收据并复现同对象重复拒绝/不同对象同名接受；均是 C2 方法的证据补充，不需要修改权威方法，不是生产观察。原有 C2 未证 90s 说法与 OpenRGB WIP 保持 pending；A 副本不再注入故障，保留 C2/C3 对照。

## 实证

13 次状态/确认命令；4 次非 COMPLETE 均 exit 2 且检查点原字节完全相同；仅两次有效局部确认修改检查点。
- 将已审核 raw-missing 收据临时追加并用旧 SHA 与正确 sibling SHA 同批确认：STALE、整批未保存，读回仍四项 pending，随后恢复原字节；未将未审阅追加内容确认为知识。
- 暂时移出显式 scope research/jev：changes INCOMPLETE（1 unknown，不误判删除），confirm INCOMPLETE；检查点不变，原样恢复目录后 COMPLETE。
- 首次确认仅接受 sibling-control，revision 推进、剩 3 pending；再使用旧 revision 确认 raw-missing 返回 STALE，状态不变。读回最新 revision，核验 raw-missing SHA 后独立确认。
- 最终 50 Markdown，48 unchanged、1 added、1 modified、0 deleted、0 unknown；仅原有两个 pending，两个合成收据已接受。未更改现行知识、历史、导航、A 副本；隔离 B 的全部文件 SHA 与预期一致，原始 System Monitor 51 文件 SHA、HEAD、Git 状态均不变。
- 本轮是顺序故障注入模拟过期观察和缺范围，不是并发压力或崩溃恢复实测；不扩展为全事务保障。未重新跑完整 CLI 回归（未改代码），未修改生产 Skill/CLI、未提交业务文件。

下一步 C5：在独立清洁对照中以已明确授权的合成新知识输入、零初始字节变化验证 M1 定向维护；然后无独立输入时停止。不默认执行 changes/refresh/confirm；验证后集中同步 Linear 并进入 G4d。

## 证据
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-preregister.json SHA256 8b8abbdef0d0e7b4d631e26daa68402d5656081a1011abd4a6375113d30356f3
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-failure-probe.py SHA256 07014757bc09b4d6cdb9f5b70e6f4f32d5f86f79fc62b0d64e590edd47a93f25
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-summary.json SHA256 f00f53a4ccfa4d8f2dff8bb49410370e46d0d5044fe01cb9af58a766690f1668
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-before-faults.json SHA256 7669f6737afb0336b75af7007ea96f5542219e3541df891c819e0ebbc55d3859
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-receipt-0.json SHA256 e339f4c137c043ba8f85f7d9b09e2ad904a6bac99d48aad231f58c82a69789ea
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-receipt-1.json SHA256 ecc59347ef7382d1cc2ce41137135451a4e878f3fd9828d6f76917ee8553f0dc
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-start.json SHA256 7669f6737afb0336b75af7007ea96f5542219e3541df891c819e0ebbc55d3859
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-wrong-sha-batch.json SHA256 a6767615c08de152b7feddbdf0e59b85544bbb665e30ee538abf0b5ba209b490
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-sha-failure-readback.json SHA256 41778c7bdbf68e0a72efff64a40cd1a27c2b49daee67b3595355354fb73a36e3
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-sha-restored.json SHA256 7669f6737afb0336b75af7007ea96f5542219e3541df891c819e0ebbc55d3859
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-scope-incomplete-query.json SHA256 ea405b9ddf3fc099e99a04cbbf7968016b4e539f52c47fe57ad340025e0282fb
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-scope-incomplete-confirm.json SHA256 5f90460bbce228a27dcf2626bd195df725ae6f85a0909ef4de8cc90c6b9ea0bf
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-scope-restored.json SHA256 7669f6737afb0336b75af7007ea96f5542219e3541df891c819e0ebbc55d3859
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-accept-sibling.json SHA256 3c2d48918fc466e0c5be4a63244e10835f6831a76d23478905f600b11987215f
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-first-readback.json SHA256 d6ceca7fc6650ac0287cc52fea28ab34394cb5aed5121b17372cae8aa8be4a14
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-stale-revision.json SHA256 1eca02c74776358aa7ede69c6aa2d416e6e6e62c44c2d8946fa4332b51c1ba09
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-revision-failure-readback.json SHA256 d6ceca7fc6650ac0287cc52fea28ab34394cb5aed5121b17372cae8aa8be4a14
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-accept-raw-missing.json SHA256 d64b5d5dd9323e84ce0ba03df02da7629e37624d85e60d826c1e5da6441c821e
- /home/sean/projects/project-docs-cli-candidates/war-156-g4c-20261126/evidence/c4-final-readback.json SHA256 15b280b1630c8b65d080d1f7153363e59790d957d1d5ef4b1a5bc11b4ebfe702
