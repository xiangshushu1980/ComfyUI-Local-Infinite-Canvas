import pathlib as P, subprocess as S, sqlite3 as Q, hashlib as H, time, json, re, collections, tempfile, statistics, shutil
root=P.Path('/home/sean/projects/canvas-lab')
roots={'main':root,'war126':P.Path('/home/sean/projects/canvas-lab-worktrees/war-126-r2k2-isolated-20261124'),'war151':P.Path('/home/sean/projects/canvas-lab-worktrees/war-151-i1-20261124')}
out=P.Path(__file__).parent
def run(args,cwd=None): return S.check_output(args,cwd=cwd).decode()
def sha(b): return H.sha256(b).hexdigest()
def ms(t): return round((time.perf_counter()-t)*1000,2)
start=time.perf_counter(); docs=[]; meta={}
for label,r in roots.items():
    files=sorted(set(run(['git','ls-files','-z','--cached','--others','--exclude-standard','--','docs'],r).split('\0')))
    head=run(['git','rev-parse','HEAD'],r).strip()
    tracked=set(run(['git','ls-files','-z','--','docs'],r).split('\0'))
    n=0
    for f in files:
        if not f.lower().endswith('.md') or f.startswith('docs/validation/WAR-152/'): continue
        p=r/f
        if not p.is_file() or p.is_symlink(): continue
        b=p.read_bytes()
        docs.append(dict(tree=label,head=head,path=f,sha=sha(b),tracked=f in tracked,bytes=len(b),body=b.decode('utf-8',errors='replace')))
        n+=1
    meta[label]={'root':str(r),'head':head,'files':n}
scan_ms=ms(start)
groups=collections.defaultdict(list); paths=collections.defaultdict(set)
for d in docs:
    groups[d['sha']].append((d['tree'],d['path'])); paths[d['path']].add(d['sha'])
def sections(body):
    # ATX headings only; ignore fenced code; no Setext support.
    lines=body.splitlines(); cuts=[(0,'(preamble)')]; fence=None; stack=[]
    for i,line in enumerate(lines):
        fm=re.match(r'^\s{0,3}(\x60{3,}|~{3,})',line)
        if fm:
            ch=fm.group(1)[0]
            if fence is None: fence=ch
            elif fence==ch: fence=None
            continue
        if fence: continue
        m=re.match(r'^\s{0,3}(#{1,6})\s+(.+)',line)
        if m:
            level=len(m[1]); stack=[x for x in stack if x[0]<level]; stack.append((level,m[2]))
            cuts.append((i,' > '.join(x[1] for x in stack)))
    for j,(a,h) in enumerate(cuts):
        z=cuts[j+1][0] if j+1<len(cuts) else len(lines)
        if z>a: yield a+1,z,h,'\n'.join(lines[a:z])
queries=[
('光斑','docs/validation/WAR-108/README.md','光斑'),
('Picture','docs/validation/WAR-117/README.md','Picture'),
('去背景 Picture','docs/validation/WAR-117/README.md','去背景'),
('研究阶段收口','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md','研究阶段收口'),
('文档系统现状','docs/planning/document-system-governance-discussion-20261125.md','文档系统现状'),
('Agent 工具整合','docs/validation/WAR-126/R3c8-research-closure-and-integration-handoff-20261124.md','Agent 工具整合')]
report={'roots':meta,'scan_ms':scan_ms,'total_bytes':sum(d['bytes'] for d in docs),'total_files':len(docs),'untracked':sum(not d['tracked'] for d in docs),'unique_hashes':len(groups),'duplicate_groups':sum(len(v)>1 for v in groups.values()),'cross_tree_same_path_conflicts':sum(len(v)>1 for v in paths.values()),'cross_path_duplicate_groups':sum(len({p for t,p in v})>1 for v in groups.values()),'queries':queries,'engines':{},'rg':[]}
# rg exact first anchor, identical file scope via snapshot (no production writes).
with tempfile.TemporaryDirectory(prefix='war152-') as tmp:
    tmp=P.Path(tmp); snap=tmp/'snapshot'; snap.mkdir()
    for d in docs:
        p=snap/d['tree']/d['path']; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(d['body'])
    for query,target,anchor in queries:
        t=time.perf_counter(); p=S.run(['rg','--no-heading','--line-number','--color','never','-F','-i','--',query,str(snap)],capture_output=True); elapsed=ms(t)
        lines=p.stdout.decode().splitlines()
        report['rg'].append({'q':query,'ms':elapsed,'hits':len(lines),'output_bytes':len(p.stdout),'target_present':any(target+':' in l for l in lines),'first5':[l.replace(str(snap)+'/', '')[:300] for l in lines[:5]]})
    for tokenizer in ['unicode61','trigram']:
        db=tmp/(tokenizer+'.sqlite'); c=Q.connect(db); t=time.perf_counter()
        c.execute(f"create virtual table s using fts5(tree UNINDEXED,path UNINDEXED,head UNINDEXED,hash UNINDEXED,line UNINDEXED,endline UNINDEXED,heading,body,tokenize='{tokenizer}')")
        c.executemany('insert into s values(?,?,?,?,?,?,?,?)',((d['tree'],d['path'],d['head'],d['sha'],a,z,h,b) for d in docs for a,z,h,b in sections(d['body'])))
        c.commit(); index_ms=ms(t); results=[]
        for query,target,anchor in queries:
            # quoted phrase: exact phrase in lexical engine; same literal query as rg.
            phrase='"'+query.replace('"','""')+'"'
            t=time.perf_counter()
            rows=c.execute("select tree,path,head,line,endline,heading,snippet(s,7,'[',']','...',18),bm25(s,0,0,0,0,0,0,4,1) from s where s match ? order by 8,tree,path,line limit 5",(phrase,)).fetchall()
            elapsed=ms(t)
            results.append({'q':query,'ms':elapsed,'target_top5':any(r[1]==target for r in rows),'hits':[dict(zip(['tree','path','head','line','endline','heading','snippet','score'],r)) for r in rows],'output_bytes':len(json.dumps(rows,ensure_ascii=False).encode())})
        # Isolated single-document update in cloned index; no production document mutation.
        d=next(d for d in docs if d['tree']=='main' and d['path'].endswith('document-system-governance-discussion-20261125.md'))
        marker='WAR152INCREMENTALPROBE'; changed=d['body']+'\n## '+marker+'\n'+marker+'\n'; t=time.perf_counter()
        c.execute('delete from s where tree=? and path=?',(d['tree'],d['path']))
        c.executemany('insert into s values(?,?,?,?,?,?,?,?)',((d['tree'],d['path'],d['head'],sha(changed.encode()),a,z,h,b) for a,z,h,b in sections(changed))); c.commit()
        update_ms=ms(t); hit=c.execute('select count(*) from s where s match ?',(marker,)).fetchone()[0]
        report['engines'][tokenizer]={'index_ms':index_ms,'db_bytes':db.stat().st_size,'sections':c.execute('select count(*) from s').fetchone()[0],'single_doc_reindex_ms':update_ms,'marker_hits':hit,'results':results}
        c.close()
report['source_manifest']=[{k:v for k,v in d.items() if k!='body'} for d in docs]
report['duplicate_examples']=[{'sha':k,'locations':v} for k,v in groups.items() if len(v)>1][:10]
report['same_path_different_hash_examples']=[{'path':k,'hashes':sorted(v)} for k,v in paths.items() if len(v)>1][:10]
report['wall_ms']=ms(start)
(out/'baseline-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
summary={k:v for k,v in report.items() if k not in ['source_manifest','duplicate_examples','same_path_different_hash_examples','engines','rg','queries']}
summary['rg']=[{k:v for k,v in x.items() if k!='first5'} for x in report['rg']]
summary['engines']={k:{**{a:b for a,b in v.items() if a!='results'},'results':[{**{a:b for a,b in r.items() if a!='hits'},'top':[(h['tree'],h['path'],h['line']) for h in r['hits'][:2]]} for r in v['results']]} for k,v in report['engines'].items()}
print(json.dumps(summary,ensure_ascii=False,indent=2))

