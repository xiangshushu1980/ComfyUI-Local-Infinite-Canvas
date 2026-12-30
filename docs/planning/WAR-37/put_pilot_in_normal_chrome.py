#!/usr/bin/env python3
"""WAR-37 native Canvas pilot in the user's ordinary Chrome profile; one-time, guarded."""
import json,time
from pathlib import Path
import requests
P=Path("/home/sean/projects/canvas-lab/docs/planning/WAR-37")
EXPECTED="BjDW-xgNb_3E5WpH1QZj3"
OLD="2FwEbySI5PYe7d6BL4pES"
raw=(P/"prototype-data.js").read_text()
d=json.loads(raw.split("window.WAR37_DATA = ",1)[1].strip().removesuffix(";"))["modes"]["r2"]
shots=d["shots"]; assert [s["id"] for s in shots]==["Shot01","Shot02","Shot03","Shot04"]
source,rev=d["sourceSha"],d["revisionId"]
config=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
session=requests.Session()
session.headers.update({"x-canvas-agent-token":config["token"]})
url=config["url"].rstrip("/")
def call(name,params):
 resp=session.post(url+"/api/tools",json={"name":name,"input":params},timeout=35)
 resp.raise_for_status();j=resp.json()
 if not j.get("ok"): raise RuntimeError(name+" error: "+str(j.get("error"))[:200])
 return j["result"]
def chk(ok,msg):
 if not ok:raise RuntimeError(msg)
 print("PASS",msg,flush=True)
state=call("canvas_get_state",{})
h=session.get(url+"/health",timeout=5).json()
chk(h.get("ok") and h.get("clients",0)>=1 and not h.get("codexBusy"),
    "Connected Agent idle (no conflicting model turn)")
chk(state.get("projectId")==EXPECTED and state.get("clientId"),
    "Exact newly created normal Chrome Canvas project + connected client")
chk(len(state.get("nodes",[]))==0 and not state.get("connections"),
    "New normal Chrome project is empty; no prior work overwritten")
projects=call("canvas_list_projects",{"pageSize":25}).get("items",[])
chk(any(i.get("id")==EXPECTED and i.get("nodeCount")==0 for i in projects)
    and any(i.get("id")==OLD for i in projects),
    "Same storage sees existing canonical pilot and new empty test canvas")
manifest=requests.get("http://127.0.0.1:3000/plugins/index.json",timeout=5).json()
chk("/plugins/war37-director-preview.js" in manifest,
    "Plugin discoverable in daily Chrome's Canvas plugin manifest")
idroot="war37-normal-"+EXPECTED[:8]+"-"
ids={"BeatOverview":idroot+"beat"}
ops=[{"type":"add_node","id":ids["BeatOverview"],"nodeType":"text",
       "title":"WAR-37 · Beat 总览 · 只读",
       "position":{"x":0,"y":35},"width":960,"height":305,
       "metadata":{"war37Study":"war37-director-preview","sourceSha":source,
                   "pilotRevision":rev,"content":"Pilot R2 · UI-only Beat grouping"}},
     {"type":"update_node","id":ids["BeatOverview"],
       "patch":{"type":"war37-director-preview:beat"}}]
for i,shot in enumerate(shots):
    k=shot["id"];ids[k]=idroot+k.lower()
    ops.extend([{"type":"add_node","id":ids[k],"nodeType":"text",
      "title":"导演 · "+k+" · "+shot["title"][:21],
      "position":{"x":i*392,"y":420},"width":365,"height":315,
      "metadata":{"war37Study":"war37-director-preview","shotId":k,
         "sourceSha":source,"pilotRevision":rev,"formalWar35Approval":False,
         "pilotApproval":"human-accept-only"}},
      {"type":"update_node","id":ids[k],
       "patch":{"type":"war37-director-preview:shot"}}])
ids["StoryBasis"]=idroot+"story"
ops.extend([{"type":"add_node","id":ids["StoryBasis"],"nodeType":"text",
    "title":"导演 · Story Basis",
    "position":{"x":1180,"y":-270},"width":365,"height":285,
    "metadata":{"war37Study":"war37-director-preview","sourceSha":source,"pilotRevision":rev}},
    {"type":"update_node","id":ids["StoryBasis"],
     "patch":{"type":"war37-director-preview:context"}}])
# Only actual Canvas Agent tools write; checked target in same Agent session.
resp=call("canvas_apply_ops",{"ops":ops})
state2=call("canvas_get_state",{})
chk(state2.get("projectId")==EXPECTED and state2.get("clientId")==state.get("clientId"),
   "Write returned on same exact active browser project + same client")
nodes={n["id"]:n for n in state2.get("nodes",[])}
chk(set(nodes)==set(ids.values()),"Six native Canvas nodes created without duplicates")
chk(not state2.get("connections"),"Narrative grouping does not create generation connections")
for k,nodeid in ids.items():
    typ="beat" if k=="BeatOverview" else "context" if k=="StoryBasis" else "shot"
    md=nodes[nodeid]["metadata"]
    chk(nodes[nodeid]["type"]=="war37-director-preview:"+typ and
      md["sourceSha"]==source and md["pilotRevision"]==rev,
      k+" typed plugin node + source match")
call("canvas_set_viewport",{"viewport":{"x":75,"y":260,"k":0.69}})
call("canvas_select_nodes",{"ids":[ids["Shot02"]]})
sel=call("canvas_get_selection",{})
selected=sel.get("selectedNodeIds") or [n.get("id") for n in sel.get("nodes",[])]
chk(ids["Shot02"] in selected,"Agent selected Shot02 in the user's everyday Chrome Canvas")
report={"task":"WAR-37","status":"PASS",
 "url":"http://canvas.localhost/canvas/"+EXPECTED,
 "projectId":EXPECTED,"clientId":state.get("clientId"),"nodes":6,
 "nodeIds":ids,"edges":0,"sourceSha":source,"pilotRevision":rev,
 "environment":"user's existing everyday Chrome browser profile, not isolated",
 "constraints":["only fresh empty project","Canvas Agent API writes, no model turn",
                "no edits to old canonical pilot","no media","no formal WAR-35 gate"]}
(P/"canvas-normal-chrome-install-report-20261117.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print("READY_URL="+report["url"],flush=True)
