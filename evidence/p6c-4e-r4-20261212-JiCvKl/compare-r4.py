import sys,re,json
from pathlib import Path
from collections import Counter
old,new=map(Path,sys.argv[1:])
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
for name in groups+['c4-modules','replacement','stage','workbench','plugin']:
    group=name in groups
    folder='candidate-run' if group else 'supplement'
    path=new/folder/(name+'.log')
    nv,np,ns=parse(path)
    assert (path.with_suffix('.exit')).read_text().strip()=='0'
    if name=='replacement':
        bv={k:0 for k in fields};bp=Counter();bs=Counter()
    else:bv,bp,bs=parse(old/folder/(name+'.log'))
    assert not(bp-np) and bs==ns,(name,bp-np,bs-ns,ns-bs)
    out[name]={'baseline':bv,'candidate':nv,'retained':sum(bp.values()),'added':list((np-bp).elements()),'skipped':list(ns.elements())}
    total.update(nv);baseline.update(bv);added.update(np-bp)
    print(name,nv['pass'],'passed,',nv['skipped'],'skipped;',sum(bp.values()),'retained,',sum((np-bp).values()),'added')
assert baseline['pass']==843 and baseline['skipped']==17 and total['pass']==887 and total['skipped']==17,(baseline,total)
counts=dict(Counter(n.split()[0] for n in added.elements()))
assert counts=={'C4eR1a':2,'C4eR1b':20,'C4eR2':18,'C4eR3':4},counts
browser=json.loads((new/'supplement/browser-result.json').read_text());b0=json.loads((old/'supplement/browser-result.json').read_text())
assert browser['result']=='PASS' and len(browser['checks'])==21 and not browser['pageErrors'] and not browser['blocked'] and not(Counter(b0['checks'])-Counter(browser['checks']))
r={'baseline':dict(baseline),'candidate':dict(total),'added_by_phase':counts,'groups':out,'browser':browser['checks']}
(new/'comparison.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print('TOTAL',dict(total),'ADDED',counts,'BROWSER',len(browser['checks']))
