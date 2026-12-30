import base64, hashlib, importlib.metadata as m, json, os, shutil
from pathlib import Path
e=Path(os.environ["E"])
target=e/"parser-artifact"; target.mkdir()
files={}; packages={}
for name,version,package in [('markdown-it-py','4.2.0','markdown_it'),('mdurl','0.1.2','mdurl')]:
    dist=m.distribution(name)
    assert dist.version==version
    records=dist.files
    assert records and dist.read_text('WHEEL') and 'Root-Is-Purelib: true' in dist.read_text('WHEEL')
    packages[name]={"version":version,"origin":"installed pure-Python distribution, RECORD verified","installer":dist.read_text('INSTALLER').strip()}
    for f in records:
        rel=str(f); path=Path(dist.locate_file(f))
        data=path.read_bytes()
        digest=hashlib.sha256(data)
        if f.hash:
            assert f.hash.mode=='sha256' and base64.urlsafe_b64encode(digest.digest()).decode().rstrip('=')==f.hash.value,rel
            assert f.size is None or len(data)==f.size,rel
        else: assert rel.endswith('.dist-info/RECORD'),rel
        if '..' in f.parts:
            print('verified external console script, not bundled:',rel);continue
        assert not f.is_absolute() and (f.parts[0]==package or f.parts[0].endswith('.dist-info')),rel
        out=target/rel
        assert not out.exists()
        out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(data)
        files[rel]=digest.hexdigest()
    print(name,version,'verified records',len(records))
lock={"format":1,"provenance":"Eric sources environment local installed distributions; verified against local RECORD, not upstream wheel attestation; no network download","packages":packages,"sha256":dict(sorted(files.items()))}
Path('dependencies/parser-lock.json').write_text(json.dumps(lock,indent=2,sort_keys=True)+'\n')
print('captured files',len(files),'bytes',sum(p.stat().st_size for p in target.rglob('*') if p.is_file()))
print('artifact',target)
