#!/usr/bin/env python3
"""Freeze SHA-256 of independent WAR-101 outputs and read-only source inputs."""
import hashlib,json,datetime,platform,sys
from pathlib import Path
H=Path(__file__).resolve().parent;B=H.parents[1]/'WAR-96'/'experiment-012-dining-props'
target=H/'manifest.json';assert not target.exists()
def sha(p):
 s=hashlib.sha256()
 with p.open('rb') as f:
  for chunk in iter(lambda:f.read(1024*1024),b''):s.update(chunk)
 return s.hexdigest()
sources=[B/'qwen_source.png',B/'da3_run_01/surface.glb']
r={'task':'WAR-101','machine':'Eric',
'dateUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
'python':sys.version.split()[0],'platform':platform.platform(),
'sourceReadOnly':{str(x):{'sha256':sha(x),'bytes':x.stat().st_size} for x in sources},
'evidence':{x.name:{'sha256':sha(x),'bytes':x.stat().st_size}
    for x in sorted(H.iterdir()) if x.is_file() and x!=target}}
target.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print('manifest entries',len(r['evidence']))
