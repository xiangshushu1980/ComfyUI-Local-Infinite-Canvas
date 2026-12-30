# D0 校验函数的只读反例回放

Eric，2026-11-20。以下是本轮实际执行的四项内存探针，只加载现有 D0 文件的初始化和函数定义。截点位于首个 `case(...)` 之前，未执行原脚本的报告写入或改写冻结样例。执行目录为项目根。前提为冻结 worktree 可读、Python 可导入 jsonschema。批准的生产数据从未作为输入。

- D0 脚本 SHA-256 `7db15d262bf3f62499a18fb1e3f4c1be47b31c85dfb033afe7a5e192159fd118`。
- Schema SHA-256 `b14149c0bd79e3bca1b17ea21f2949e408cca770fb3d49549c5d85ff647538e7`。狐狸两镜 fixture SHA-256 `4b0b63811ad70e6c821f7aceb1016c7c1c37299d8e1863f62b32e58fdca03fe6`。
- 每行输出依次为探针名称、JSON Schema 结构合法、D0 返回种类、实差路径、意外路径、复检引用。原始输出中的 `true` 只回答结构问题。

```bash
python -B - <<'PY'
from pathlib import Path
from copy import deepcopy
import json
p=Path('docs/planning/WAR-36/verify_revision_d0_cases.py').resolve()
env={'__file__':str(p)}
exec(compile(p.read_text().split('case("target-S02-visual-only"')[0],str(p),'exec'),env)
base=env['base']
def probe(name,x,allowed,target='S02'):
 r=env['run'](x,allowed,target=target)
 print(json.dumps([name,env['validate'].is_valid(x),r['kind'],r['changed'],r['unexpected'],r['recheckTargets']],ensure_ascii=False))
x=deepcopy(base)
x['sourceSnapshots'][0]['text']+='（来源被更改）'
probe('source-envelope',x,[])
x=deepcopy(base)
x['plan']['shots'][0]['primaryPurpose']+='（同时改写）'
x['plan']['shots'].reverse()
probe('order-plus-content',x,['/plan/shots'])
x=deepcopy(base)
x['plan']['shots'][0]['visualDesign']['description']+='（非目标）'
probe('target-scope-mismatch',x,['/plan/shots/0/visualDesign'])
x=deepcopy(base)
x['plan']['shots'][1]['visualDesign']['subjectRefs']=['subject:MISSING']
probe('dangling-subject',x,['/plan/shots/1/visualDesign'])
PY
```

```jsonl
["source-envelope", true, "NoChange", [], [], []]
["order-plus-content", true, "Candidate", ["/plan/shots"], [], ["action:A-JUMP", "shot:S01", "shot:S02"]]
["target-scope-mismatch", true, "Candidate", ["/plan/shots/0/visualDesign/description"], [], ["action:A-JUMP", "shot:S01", "shot:S02"]]
["dangling-subject", true, "Candidate", ["/plan/shots/1/visualDesign/subjectRefs"], [], ["action:A-JUMP", "shot:S01", "shot:S02"]]
```

四次调用均正常返回。第一项改了包级来源文本，包内声明的来源哈希仍为旧值。第二项同时调换两镜并改写第一镜职责，以宽路径模拟结构授权。第三项故意让请求目标与允许路径指向两个不同对象。第四项保留合法引用拼写，但删除其解析到已存在对象的可能性。结果定位的是 D0 演示函数的能力边界，完整冻结 Schema 的语义校验器与产品 Runtime 没有参与这些调用。D1 的预期行为见 [主报告](review.md)。
