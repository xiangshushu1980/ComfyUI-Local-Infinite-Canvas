# C4e 反例复现（候选代码未修改）
所有测试固定727b0a2，私有HOME/TMP/XDG，Node实际SDK/Host/资源门和模拟端点，仅隔离测试存储。反例通过意味着缺陷存在，不是产品验收通过，不计入843正常回归。
- session-repro.ts 独立scratch，与director-text.test.ts同目录导入；第二轮追加cas-second-append.ts。
- profile-append.ts 追加到strata-real-io.test.ts副本；复制体增加observedLoaded及overrideHealth，在mock /health返回 {...health(),loaded:observedLoaded??loaded}，只改变健康报告，不改变物理loaded/GPU模拟。
- sdk-append.ts / sdk-second-append.ts 分别追加professional-sdk.test.ts副本。
- candidate-append.ts 追加professional-candidates.test.ts；formal-append.ts 追加插件formal-models.test.ts。
- node-repro.ts 是以固定E1c测试修改为新增Terra配置、独立Luna Node后首次Terra main并断言重置拒绝的完整scratch副本。
- host-terminal-append.ts 追加未修改的strata-real-io.test.ts，验证矛盾terminal确实提交成功归档。
- browser-unknown-repro.mjs 是原C4d2隔离组件浏览器脚本的缩小反例，复用supplement/browser-fixture.tsx/.html，首读503及idle后503均隐藏。使用随机本地端口、mock API、外部origin阻止、--disable-gpu。
- Node运行 node --import tsx --test --test-concurrency=2 --test-name-pattern='C4e audit' <scratch test files>；host-terminal使用pattern 'C4e audit P1-4'。原始日志和退出码保留。运行后已删除所有候选scratch文件，无业务源码或历史证据改动。
- 第一轮9/9、第二轮6/6（含3重复）、完整宿主矛盾终态2/2，另浏览器2个反例通过。
