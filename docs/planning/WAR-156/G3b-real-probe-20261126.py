import json,os,sys,time,tempfile,subprocess,hashlib
from pathlib import Path
from collections import Counter,defaultdict
import pdocs
root=Path('/home/sean/projects/system-monitor-shushu')
scopes=['docs','knowledge','reports','research/jev']
cli=[sys.executable,'-B',str(Path(pdocs.__file__).resolve()),'--root',str(root)]
for scope in scopes:cli.extend(('--scope',scope))
keys=('directories','files','heading_candidates','navigation_roots','navigation_candidates','coverage','excluded','diagnostics')
def collect(*args):
    t=time.monotonic(); first=None;data={k:[] for k in keys};offset=0;pages=0;sizes=[]
    while True:
        proc=subprocess.run([*cli,'structure',*args,'--limit','100','--offset',str(offset)],capture_output=True)
        assert len(proc.stdout)<=8192
        r=json.loads(proc.stdout)
        assert proc.returncode==0 and r['status']=='COMPLETE',r
        if first is None:first=r
        assert first['observation_sha256']==r['observation_sha256']
        pages+=1;sizes.append(len(proc.stdout))
        for k in data:data[k].extend(r[k])
        if r['next_offset'] is None:break
        assert r['next_offset']>offset
        offset=r['next_offset']
    assert sum(map(len,data.values()))==first['total_entries']
    summary={k:v for k,v in first.items() if k not in keys and not k.endswith('_omitted') and k not in ('offset','limit','returned','next_offset','has_more','output_truncated')}
    return {'summary':summary,'pages':pages,'max_page_bytes':max(sizes),'seconds':round(time.monotonic()-t,3),**data}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
with tempfile.TemporaryDirectory(prefix='pdocs-g3b-real-') as scratch:
    os.environ['PDOCS_CACHE']=scratch
    snap=pdocs.scan(root,scopes,selected_tree=root)
    source_paths=[r['path'] for r in snap['rows'] if 'sha256' in r and r['status'] not in ('ignored','symlink','UNREADABLE')]
    before={p:digest(root/p) for p in source_paths}
    nav=collect('--index','docs/INDEX.md')
    noindex=collect()
    fs={f['path']:f for f in nav['files']}
    assert set(fs)==set(before) and len(fs)==45
    dirs=Counter(str(Path(p).parent) for p in before)
    assert {x['directory']:x['files'] for x in nav['directories']}==dict(dirs)
    assert all(f['sha256']==before[p] for p,f in fs.items())
    assert sum(x['bytes'] for x in nav['directories'])==sum((root/p).stat().st_size for p in fs)
    assert fs['docs/INDEX.md']['navigation_root'] and fs['docs/INDEX.md']['navigation_reached']
    assert fs['knowledge/machines.md']['direct_from_index'] and fs['knowledge/terry-eric-egress.md']['direct_from_index']
    assert fs['docs/research/hindsight/20261123-25-egress-provider-evidence.md']['navigation_reached']
    assert not noindex['navigation_roots'] and all(x['navigation_reached'] is None for x in noindex['files'])
    assert noindex['summary']['not_reached_count']==0
    assert all(x['basis']=='complete_requested_scope_observation' for x in nav['navigation_candidates'])
    # Independent traversal of G3a's explicit edges, not structure's own adjacency.
    edges=defaultdict(set); inbound=defaultdict(set)
    offset=0
    while True:
        proc=subprocess.run([*cli,'references','--limit','100','--offset',str(offset)],capture_output=True,check=True)
        r=json.loads(proc.stdout)
        assert r['status']=='COMPLETE'
        for e in r['references']:
            s,t=e['source_path'],e['target_path']
            if s!=t and t in fs:
                edges[s].add(t);inbound[t].add(s)
        if r['next_offset'] is None:break
        offset=r['next_offset']
    reach={'docs/INDEX.md'}
    while True:
        expanded=reach|{t for s in reach for t in edges[s]}
        if expanded==reach:break
        reach=expanded
    assert reach=={p for p,f in fs.items() if f['navigation_reached']}
    assert all(f['incoming_source_count']==len(inbound[p]) for p,f in fs.items())
    assert {p for p,f in fs.items() if not inbound[p] and p!='docs/INDEX.md'}=={x['path'] for x in nav['navigation_candidates'] if 'no_observed_inbound' in x['kinds']}
    assert not list(Path(scratch).iterdir())
    assert before=={p:digest(root/p) for p in source_paths}
    print(json.dumps({'with_index':nav,'without_index':noindex,'verified_source_count':len(before),'independent_reachability_match':True,'source_sha_unchanged':True},ensure_ascii=False,indent=2))
print('REAL_SAMPLE_PASS')
