import hashlib,json,os,sys,time,tempfile,subprocess
from pathlib import Path
import pdocs
root=Path('/home/sean/projects/system-monitor-shushu')
scopes=['docs','knowledge','reports','research/jev']
source_paths=['docs/INDEX.md','knowledge/machines.md','knowledge/terry-eric-egress.md','docs/research/hindsight/20261123-25-egress-provider-evidence.md']
before={p:pdocs.sha((root/p).read_bytes()) for p in source_paths}
cli=[sys.executable,'-B',str(Path(pdocs.__file__).resolve()),'--root',str(root)]
for scope in scopes:cli.extend(('--scope',scope))
def collect(*args):
    t=time.monotonic(); first=None; data={k:[] for k in ('references','candidates','coverage','excluded','diagnostics')}; offset=0; pages=0; sizes=[]
    while True:
        proc=subprocess.run([*cli,'references',*args,'--limit','100','--offset',str(offset)],capture_output=True)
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
    for e in data['references']+data['candidates']:
        raw=(Path(e['tree'])/e['source_path']).read_bytes()
        assert pdocs.sha(raw)==e['source_sha256']
        assert 1<=e['source_line']<=e['source_line_end']<=len(pdocs.physical_lines(raw.decode()))
    return {'status':first['status'],'files_verified':first['files_verified'],'observation_sha256':first['observation_sha256'],'pages':pages,'max_page_bytes':max(sizes),'seconds':round(time.monotonic()-t,3),**data}
def line_text(e):
    raw=(root/e['source_path']).read_bytes().decode()
    return ''.join(pdocs.physical_lines(raw)[e['source_line']-1:e['source_line_end']]).strip()
with tempfile.TemporaryDirectory(prefix='pdocs-g3a-real-') as scratch:
    os.environ['PDOCS_CACHE']=scratch
    incoming=collect('--path','knowledge/terry-eric-egress.md','--direction','incoming')
    index=[e for e in incoming['references'] if e['source_path']=='docs/INDEX.md']
    machines=[e for e in incoming['references'] if e['source_path']=='knowledge/machines.md']
    assert [(e['source_line'],e['source_heading_line']) for e in index]==[(11,5)]
    assert [(e['source_line'],e['source_heading_line']) for e in machines]==[(20,18)]
    assert all('terry-eric-egress.md' in line_text(e) for e in index+machines)
    outgoing=collect('--path','knowledge/terry-eric-egress.md','--direction','outgoing','--include-candidates')
    war139=[e for e in outgoing['candidates'] if e.get('href','').endswith('/WAR-139')]
    assert war139 and all(e['candidate_only'] and e['source_section'] and 'WAR-139' in line_text(e) for e in war139)
    historical=[e for e in outgoing['references'] if e.get('target_path')=='docs/research/hindsight/20261123-25-egress-provider-evidence.md']
    # The original Markdown uses section labels, not fragment URLs.
    assert len(historical)==4 and all(e['target_anchor'] is None for e in historical)
    assert any('§6.1' in line_text(e) for e in historical)
    # Query the current source section explicitly, not by guessed target slug.
    scoped=collect('--path','knowledge/terry-eric-egress.md','--direction','outgoing','--section-line','11','--include-candidates')
    assert any(e.get('href','').endswith('/WAR-139') and e['source_heading_line']==11 for e in scoped['candidates'])
    print('INCOMING',json.dumps(incoming,ensure_ascii=False,indent=2))
    print('OUTGOING',json.dumps(outgoing,ensure_ascii=False,indent=2))
    print('SECTION',json.dumps(scoped,ensure_ascii=False,indent=2))
    evidence={k:[{**e,'verified_original_line':line_text(e)} for e in items] for k,items in [('index',index),('machines',machines),('WAR-139',war139),('historical',historical)]}
    print('G0b expected navigation:',json.dumps(evidence,ensure_ascii=False,indent=2))
    assert not list(Path(scratch).iterdir())
after={p:pdocs.sha((root/p).read_bytes()) for p in source_paths}
assert before==after
print('source_sha_unchanged',json.dumps(after))
print('REAL_SAMPLE_PASS')
