# WAR-169 P6d · 上游更新价值审计
2026-12-13，直接以 HTTPS ls-remote 核实官方 basketikun/infinite-canvas main 为 63f6c597911a18954ea7ae26aa0b56dea27fbfce；已整合的上游基线 a848b4694c81409992bff6950a188a8c97ec6e1b 是其祖先，亦为现候选与已整合上游基线的 merge base。仅按固定SHA获取对象（no-tags/no-write-fetch-head），未更新远端跟踪ref。
新增2个提交：1bdfe92 fix(readme): 更新赞助商域名；63f6c59 fix(sponsors): 更新秘塔科技赞助文案与链接。差异仅README.md、packages/workbench/src/constant/channel-sponsors.ts，9新增9删除，无当前候选相对基线的修改文件重叠。无资源、画布、Agent或基础架构更新价值；本轮不采用，不追加测试。
P6d审计收口，候选 f10f254fdf2aaaf5f379237e3fc47300edc6ffc1、main d7213856e2c629769d042c7d01cc6cd39e2137f4 与 upstream/main a848b469 保持；无代码改动、合并、部署、push、数据修改或服务切换。
下一P6e：先准备统一版本的固定候选、C5b迁移和回滚清单，核对正式依赖及工作树保留边界；用户批准后才合并/正式迁移切换，验收后再单独确认清理。私有远端仍待用户明确，不能向官方upstream push。旧Director冻结保留，禁止扩大业务整改。
