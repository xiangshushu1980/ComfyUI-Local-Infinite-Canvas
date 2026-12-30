"""Independent contract assertions on fresh raw records. Exit 1 if the #6 witness reproduces."""
import json
import re
from pathlib import Path

d = Path(__file__).resolve().parent
def load(name):
    return json.loads((d/(name+".json")).read_text())
ly = load("lychee-raw")
q = load("qmd")
f = load("focused")
cold = load("index-loss")
def val(r, key):
    return json.loads(r[key]["stdout"])
def states(r, keys, expected):
    for key in keys.split():
        assert val(r,key)["status"] == expected, key
def statuses(r, keys, rc):
    for key in keys.split():
        assert r[key]["rc"] == rc, key

s=(d/"suite.txt").read_text()
assert len(re.findall(r'^test_.* \.\.\. ok$', s, re.M))==38 and 'OK\n' in s
assert ly['ly-read-only-default'] and not ly['ly-config-writes'] and not ly['ly-overwritten-files']
for k,n in [('ly-config',2),('ly-config-source-exclude',2),('ly-dotignore',1),('ly-overwrite',1)]:
    assert val(ly,k)['broken_count']==n and ly[k]['rc']==1
assert val(ly,'ly-dotignore-raw')['excludes']==1
print('#1 PASS: sentinel and cache controls, waivers and both roots')
u=val(ly,'ly-unreadable-text')
assert (u['status'],u['eligible_files'],u['submitted_files'],u['checked_files'])==('INCOMPLETE',2,1,1)
assert u['checker_errors'][0]['path']=='docs/invalid.md'
m=val(f,'real-duplicates')
assert (m['eligible_files'],m['submitted_files'],m['checked_files'],m['broken_count'])==(5,4,4,6)
assert {r['path'] for r in m['findings']}=={'docs/.hidden/one.MD','docs/second.markdown','docs/中文 space.md'}
assert val(f,'invalid-drop')['checked_files']==0 and 'coverage mismatch' in val(f,'invalid-drop')['checker_errors'][-1]['error']
print('#2 PASS: bad UTF-8, zero links, selected/processed coverage and per-source positive controls')
for key in ['ly-schema-empty','ly-schema-array','ly-schema-exit2-empty','ly-schema-bad-json','ly-schema-map-null','ly-schema-exit4','ly-partial-error','ly-unknown-source','ly-source-changes']:
    r=val(ly,key)
    assert (ly[key]['rc'],r['status'],r['checked_files'])==(2,'INCOMPLETE',0) and r['checker_errors'],key
assert 'count disagrees' in val(f,'invalid-bad-count')['checker_errors'][-1]['error']
r=val(ly,'ly-timeout-mapped')
assert (ly['ly-timeout-mapped']['rc'],r['status'],r['timeout_count'],r['broken_count'])==(2,'INCOMPLETE',1,0)
assert r['findings'][0]['kind']=='timeout' and ly['ly-injected-timeout']['status']=='INCOMPLETE'
print('#3 PASS: wrong shape, count, unknown and mutated source, timeout map and exception')
v=val(ly,'ly-real')
rows=v['skipped_external']
assert v['broken_count']==2 and v['checked_files']==4 and len({r['root'] for r in rows})==2
assert len({r['source_sha256'] for r in rows})==len({r['source_id'] for r in rows})==2
off=0; seen=set(); counts={}; sizes=[]
categories=['findings','skipped_external','skipped_other','scope_gaps','scan_errors','tree_errors','checker_errors']
while True:
    k='mixed-'+str(off); r=val(f,k);sizes.append(f[k]['bytes'])
    assert f[k]['rc']==2 and f[k]['bytes']<=8192 and r['total_entries']==44 and r['offset']==off
    assert (r['broken_count'],r['skipped_external_count'],r['skipped_other_count'],r['diagnostic_counts']['checker_errors'])==(3,37,3,1)
    before=len(seen)
    for cat in categories:
        for item in r[cat]:
            if cat in categories[:3]:
                assert item['source_sha256']==f['audit-file-hashes']['before'][str(Path(item['root'])/item['path'])]
                assert item['source_id']
                if cat=='skipped_other': assert item['url'].startswith('file:')
                if cat=='skipped_external': assert item['url'].startswith('https:')
            key=(cat,json.dumps(item,sort_keys=True)); assert key not in seen;seen.add(key)
            counts[cat]=counts.get(cat,0)+1
    assert len(seen)-before==r['returned']
    if not r['has_more']:
        assert r['next_offset'] is None;break
    assert r['next_offset']==off+r['returned'] and r['returned']>0
    off=r['next_offset']
assert len(seen)==44 and list(counts)==['findings','skipped_external','skipped_other','checker_errors']
assert f['audit-file-hashes']['before']==f['audit-file-hashes']['after']
urls=[]
for o in range(3):
    k='ly-skipped-'+str(o);r=val(ly,k)
    assert r['next_offset']==([1,2,None][o]) and r['returned']==1 and ly[k]['rc']==0
    urls.append(r['skipped_external'][0]['url'])
assert len(set(urls))==3
print('#4/#5 PASS: attribution, skipped-only and 44 mixed records with a terminal diagnostic;',sizes)
assert q['q-actual-index-sqlite']['out']==q['q-actual-index-expected'] and len(q['q-actual-index-expected'])==4
assert all(sha+'.md'==path for path,sha in q['q-actual-index-expected'])
for key, path in [('leftforest','left/x.md'),('rightforest','right/y.markdown'),('upperforest','right/z.MD'),('hiddenforest','left/.x.md')]:
    assert val(q,'q-scoped-'+key)['results'][0]['sources'][0]['path']=='docs/'+path
assert val(q,'q-registration-failed')['lexical']['status']=='ERROR' and q['q-registration-failed']['rc']==2
r=val(q,'q-coverage-failure')['lexical']
assert (r['status'],r['expected_documents'],r['indexed_documents'])==('INCOMPLETE',2,1) and q['q-coverage-failure']['rc']==2
states(q,'q-registration-exact q-coverage-exact','FOUND')
assert val(f,'refresh-2')['changes']=={'added':0,'removed':0,'updated':0}
for n in ['1','2']:
    assert val(f,'hit-'+n)['results'][0]['sources'][0]['path']=='docs/笔记 A.markdown'
    assert val(f,'locate-'+n)['sources'][0]['sha256']==val(f,'read-'+n)['sha256']==val(f,'hit-'+n)['results'][0]['sha256']
states(f,'miss-1 miss-2 registered-empty-query','NOT_FOUND')
assert val(f,'direct-no-hit')==[] and f['direct-no-hit']['rc']==0
assert val(f,'registered-empty')['lexical']['documents']==0
states(f,'unregistered-collection','ERROR');states(f,'db-missing','INCOMPLETE')
states(f,'exact-after-collection-loss exact-after-db-loss recovered-hit','FOUND')
print('#6 controls PASS: SHA/SQLite paths, failed registration/coverage, healthy misses, true empty scope, exact and same-scope rebuild')
states(q,'q-newly-ignored q-stale-hit q-alias-partial','STALE')
assert not val(q,'q-newly-ignored')['results'] and not val(q,'q-stale-hit')['results']
states(q,'q-schema-empty q-schema-alien q-schema-null q-schema-bad-hit q-schema-bad-manifest','ERROR')
assert len({s['source_id'] for k in ['q-alias-0','q-alias-10'] for s in val(q,k)['results'][0]['sources']})==13
assert val(q,'q-alias-partial')['results'][0]['source_count']==12
print('#7 PASS: eligibility, malformed/unmapped hits and source pagination; unregistered tree covered by actual 38-test run')
lock=load('lock-observer')['kernel-before-release']
assert any(f"READ {lock['reader_pid']} " in line for line in lock['locks'])
assert any('->' in line and f"WRITE {lock['writer_pid']} " in line for line in lock['locks'])
assert lock['gate_open'] is False
states(q,'q-race-overlap','STALE')
assert val(q,'q-race-exact-during')['generation']==2 and val(q,'q-race-after')['results'][0]['sources'][0]['path']=='docs/after.md'
assert val(q,'q-writer-gen1-late')['lexical']['status']=='STALE' and q['q-writer-gen1-late']['rc']==2
assert val(q,'q-writer-final')['generation']==2 and val(q,'q-writer-final')['status']=='FOUND'
print('#8 PASS: kernel READ + queued WRITE, reader release during wait, stale old writer')
for o,n,nxt in [(0,10,10),(90,10,None),(99,1,None),(100,0,None)]:
    r=val(q,'q-window-'+str(o));assert (len(r['results']),r['candidate_results_truncated'],r['has_more'],r['next_offset'])==(n,True,nxt is not None,nxt)
seen=set()
for o,n,nxt in [(0,5,5),(5,5,10),(10,3,None)]:
    k='q-budget-'+str(o);r=val(q,k);ids={v['sha256'] for v in r['results']}
    assert len(ids)==n and not (seen & ids) and r['next_offset']==nxt and q[k]['bytes']<=8192
    seen.update(ids)
assert len(seen)==13 and val(q,'q-budget-oversized')['next_offset'] is None
print('#9 PASS: 100-window boundary, byte cursors and terminal oversized record')
a,b=cold['healthy-state'],cold['reopened-state']
assert a['manifest_sha256']==b['manifest_sha256'] and a['expected_source_sha256']==b['expected_source_sha256']
assert len(a['active_rows'])==1 and b['active_rows']==[] and a['manifest_generation']==b['manifest_generation']==1
assert val(cold,'reopened-exact')['status']=='FOUND' and val(cold,'recovered')['status']=='FOUND'
actual=val(cold,'reopened-lexical')['status']
if actual not in ('INCOMPLETE','STALE','ERROR'):
    print('#6 FAIL: same current nonempty manifest, zero active rows, expected explicit index failure, got',actual)
    raise SystemExit(1)
