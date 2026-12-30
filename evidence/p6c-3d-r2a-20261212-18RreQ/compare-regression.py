import sys,re,json
from pathlib import Path
from collections import Counter
old,new=map(Path,sys.argv[1:3])
groups=['server-base','h3-base','director-base','server-resource','gateway-final','pi','native-extra','progress-extra']
fields=['tests','pass','fail','cancelled','skipped']
def parse(root,name):
    s=(root/(name+'.log')).read_text()
    v={k:int(re.findall(r'^ℹ '+k+r' (\d+)$',s,re.M)[-1]) for k in fields}
    passed=Counter(re.sub(r' \([\d.]+ms\)$','',x[2:]) for x in s.splitlines() if x.startswith('✔ '))
    skipped=Counter(re.sub(r' \([\d.]+ms\) # SKIP.*$','',x[2:]) for x in s.splitlines() if x.startswith('﹣ '))
    assert len(list(passed.elements()))==v['pass'],(root,name,'pass count')
    assert len(list(skipped.elements()))==v['skipped'],(root,name,'skip count')
    assert (root/(name+'.exit')).read_text().strip()=='0'
    assert not v['fail'] and not v['cancelled']
    assert v['tests']==v['pass']+v['skipped']
    return v,passed,skipped
total=Counter();base_total=Counter();out={};added=Counter()
for name in groups:
    bv,bp,bs=parse(old,name);nv,np,ns=parse(new,name)
    missing=bp-np;extra=np-bp
    assert not missing,(name,missing)
    assert bs==ns,(name,'skip drift',bs-ns,ns-bs)
    out[name]={'baseline':bv,'candidate':nv,'retained':sum(bp.values()),'added':list(extra.elements()),'skipped':list(ns.elements())}
    total.update(nv);base_total.update(bv);added.update(extra)
pv,pp,ps=parse(new,'preview-extra')
ob,op,os=parse(old,'preview-extra')
assert pp==op and ps==os
out['preview-extra']={'baseline':ob,'candidate':pv,'names':list(pp.elements())}
assert base_total['pass']==500 and base_total['skipped']==17
assert total['pass']==505 and total['skipped']==17,(total,added)
assert sum(added.values())==5
assert all(n.startswith(('R2a ',)) for n in added),added
assert Counter(n.split()[0] for n in added.elements())=={'R2a':5}
result={'groups':out,'baseline_total':dict(base_total),'candidate_matched_groups':dict(total),'added_by_phase':dict(Counter(n.split()[0] for n in added.elements())),'candidate_with_preview':dict(total+Counter(pv))}
# Counter addition omits zero values; restore all fields.
result['candidate_with_preview']={k:total[k]+pv[k] for k in fields}
print(json.dumps(result,ensure_ascii=False,indent=2))
