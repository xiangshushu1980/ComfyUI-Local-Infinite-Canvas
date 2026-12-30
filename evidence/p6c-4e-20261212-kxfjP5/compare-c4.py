import sys,re,json
from pathlib import Path
from collections import Counter
old,new,prev,s=map(Path,sys.argv[1:])
groups=['server-base','h3-base','director-base','server-resource','gateway-final','pi','native-extra','progress-extra','preview-extra']
fields=['tests','pass','fail','cancelled','skipped']
def parse(p):
    t=p.read_text()
    v={k:int(re.findall(r'^ℹ '+k+r' (\d+)$',t,re.M)[-1]) for k in fields}
    passed=Counter(re.sub(r' \([\d.]+ms\)$','',x.lstrip()[2:]) for x in t.splitlines() if x.lstrip().startswith('✔ '))
    skipped=Counter(re.sub(r' \([\d.]+ms\) # SKIP.*$','',x.lstrip()[2:]) for x in t.splitlines() if x.lstrip().startswith('﹣ '))
    assert sum(passed.values())==v['pass'] and sum(skipped.values())==v['skipped'],(p,v)
    assert not v['fail'] and not v['cancelled'] and v['tests']==v['pass']+v['skipped']
    return v,passed,skipped
total=Counter();baseline=Counter();added=Counter();out={}
for n in groups:
    bv,bp,bs=parse(old/(n+'.log'));nv,np,ns=parse(new/(n+'.log'))
    assert (new/(n+'.exit')).read_text().strip()=='0'
    assert not(bp-np) and bs==ns,(n,bp-np,bs-ns,ns-bs)
    out[n]={'baseline':bv,'candidate':nv,'retained':sum(bp.values()),'added':list((np-bp).elements()),'skipped':list(ns.elements())}
    total.update(nv);baseline.update(bv);added.update(np-bp)
assert baseline['pass']==510 and baseline['skipped']==17 and total['pass']==537 and total['skipped']==17
assert dict(Counter(n.split()[0] for n in added.elements()))=={'C4c1':3,'C4c2':20,'C4d1':4}
supp={}
for n,prior in [('c4-modules',None),('stage',None),('workbench',prev/'workbench-final.log'),('plugin',prev/'plugin-final.log')]:
    v,p,sk=parse(s/(n+'.log'))
    assert (s/(n+'.exit')).read_text().strip()=='0'
    if prior:
        _,op,os=parse(prior);assert op==p and os==sk
    supp[n]=v
assert [supp[n]['pass'] for n in ('c4-modules','stage','workbench','plugin')]==[29,4,261,12]
b=json.loads((s/'browser-result.json').read_text())
assert b['result']=='PASS' and len(b['checks'])==16 and not b['pageErrors'] and not b['blocked']
result={'groups':out,'baseline':dict(baseline),'candidate':dict(total),'added_by_phase':dict(Counter(n.split()[0] for n in added.elements())),'supplement':supp,'browser':len(b['checks']),'total_test_pass':total['pass']+sum(v['pass'] for v in supp.values()),'total_skipped':total['skipped']}
print(json.dumps(result,ensure_ascii=False,indent=2))
