#!/usr/bin/env python3
"""Read-only preflight: current Canvas Agent target should be empty new Canvas in default Chrome."""
import json
from pathlib import Path
import requests
c=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers["x-canvas-agent-token"]=c["token"]
url=c["url"].rstrip("/")
h=s.get(url+"/health",timeout=8).json()
print("HEALTH",{k:h.get(k) for k in ["ok","hasCanvas","clients","codexBusy"]})
for name,args in [("canvas_get_state",{}),("canvas_list_projects",{"pageSize":12})]:
 try:
  r=s.post(url+"/api/tools",json={"name":name,"input":args},timeout=15);r.raise_for_status();j=r.json()
  if not j.get("ok"):
   print(name,"ERROR",str(j.get("error"))[:120]);continue
  v=j["result"]
  if name=="canvas_get_state":
   print("CURRENT",{k:v.get(k) for k in ("projectId","title","clientId")},'nodes',len(v.get("nodes",[])),'edges',len(v.get("connections",[])))
  else:
   print("PROJECTS",str(v)[:1800])
 except Exception as ex:
  print("EXC",name,type(ex).__name__,str(ex)[:180])
