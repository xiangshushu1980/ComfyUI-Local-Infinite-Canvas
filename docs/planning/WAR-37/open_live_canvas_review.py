#!/usr/bin/env python3
"""Populate a persistent Windows Chrome WAR-37 review project using the REAL Canvas Agent.
Opens the existing dedicated WAR-37 Windows browser profile, preserves user projects.
No media/model calls. Read/verify before every write. Token never printed/stored.
"""
import json
import time
import hashlib
import urllib.parse
from pathlib import Path
import requests
import websocket

ROOT=Path("/home/sean/projects/canvas-lab")
DATA_PATH=ROOT/"docs/planning/WAR-37/prototype-data.js"
REPORT=ROOT/"docs/planning/WAR-37/canvas-installed-live-review-20261117.json"
CDP="http://127.0.0.1:19937"
AGENT_CONFIG=Path.home()/".infinite-canvas/canvas-agent.json"
PLUGIN_URL="/plugins/war37-director-preview.js"
EXPECTED_PLUGIN_ID="war37-director-preview"
EXPECTED_NODE_TYPES=["war37-director-preview:beat","war37-director-preview:shot","war37-director-preview:context"]
def require(c,why):
    if not c:raise RuntimeError(why)
    print("PASS",why,flush=True)
raw=DATA_PATH.read_text(encoding="utf-8")
require("window.WAR37_DATA = " in raw,"Existing WAR-37 verified fixture present")
mode=json.loads(raw.split("window.WAR37_DATA = ",1)[1].strip().removesuffix(";"))["modes"]["r2"]
shots=mode["shots"]
require([s["id"] for s in shots]==["Shot01","Shot02","Shot03","Shot04"],"Canonical four R2 Shots only")
sourceSha,revision=mode["sourceSha"],mode["revisionId"]
config=json.loads(AGENT_CONFIG.read_text())
agent_url=config["url"].rstrip("/")
token=config["token"]
s=requests.Session();s.headers.update({"x-canvas-agent-token":token})
def health():
    r=s.get(agent_url+"/health",timeout=6);r.raise_for_status();return r.json()
require(health().get("clients")==0,"Agent initially has zero active clients (no ambiguous target)")
items=requests.get(CDP+"/json/list",timeout=5).json()
pages=[x for x in items if x.get("type")=="page" and x.get("url")=="http://canvas.localhost/canvas"]
require(len(pages)==1,"Exactly one dedicated Chrome review window at Canvas project list")
page=pages[0]
ws=websocket.create_connection(page["webSocketDebuggerUrl"],timeout=9,origin="http://canvas.localhost")
seq=0
def rpc(method,params=None):
    global seq
    seq+=1;current=seq
    ws.send(json.dumps({"id":current,"method":method,"params":params or {}},ensure_ascii=False))
    while True:
        x=json.loads(ws.recv())
        if x.get("id")!=current:continue
        if "error" in x:raise RuntimeError("CDP "+method+": "+str(x["error"]))
        return x.get("result",{})
def js(expr):
    v=rpc("Runtime.evaluate",{"expression":expr,"returnByValue":True,"awaitPromise":True})
    if "exceptionDetails" in v:
        raise RuntimeError("Browser JavaScript: "+str(v["exceptionDetails"])[:350])
    return v.get("result",{}).get("value")
def tool(name,payload):
    r=s.post(agent_url+"/api/tools",json={"name":name,"input":payload},timeout=35)
    r.raise_for_status()
    x=r.json()
    if not x.get("ok"):raise RuntimeError("Canvas Agent "+name+": "+str(x.get("error"))[:400])
    return x["result"]
project_id=None
node_ids={}
progress={"status":"started"}
try:
    rpc("Page.enable");rpc("Runtime.enable")
    try:
        window=rpc("Browser.getWindowForTarget",{"targetId":page["id"]})
        rpc("Browser.setWindowBounds",{"windowId":window["windowId"],"bounds":{"windowState":"maximized"}})
    except Exception as ex:
        print("NOTE Could not maximize Chrome window:",str(ex)[:150])
    # Pass Agent credentials through private CDP navigation (not command line/history/report).
    target="http://canvas.localhost/canvas?mode=new#"+urllib.parse.urlencode({"agentUrl":agent_url,"agentToken":token})
    rpc("Page.navigate",{"url":target})
    ready=False
    for _ in range(140):
        h=health()
        if h.get("hasCanvas") and h.get("clients")==1:
            ready=True
            break
        time.sleep(.21)
    require(ready,"New Windows Chrome Canvas linked to the real Agent")
    state={}
    for _ in range(70):
        state=tool("canvas_get_state",{})
        if state.get("projectId"):break
        time.sleep(.18)
    project_id=state.get("projectId")
    require(bool(project_id),"Real Canvas project ID resolved")
    require(len(state.get("nodes",[]))==0 and len(state.get("connections",[]))==0,
        "New project has no pre-existing nodes or connections")
    browser_project_url=js("location.origin+location.pathname")
    require(browser_project_url.endswith("/"+project_id),
        "Canonical project URL is stable and bound to new project")
    print("CANVAS_PROJECT="+project_id,flush=True)
    # Add custom native React node definitions to this canonical browser's plugin store.
    plugin=js("""(async()=>{const m=await import('/src/lib/canvas/plugin-loader.ts');
      const p=await m.installPluginFromUrl('/plugins/war37-director-preview.js');
      const defs=await import('/src/lib/canvas/node-registry.ts');
      return {id:p.id,types:p.nodes.map(x=>x.type),
        registered:p.nodes.every(x=>Boolean(defs.getNodeDefinition(x.type)))};})()""")
    require(plugin and plugin["id"]==EXPECTED_PLUGIN_ID and plugin.get("types")==EXPECTED_NODE_TYPES and plugin.get("registered"),
        "Plugin installed/enabled in the real Windows Chrome Canvas")
    # Agent creates all six nodes with authoritative stable IDs and source.
    tag="war37-review-"+project_id[:9]+"-"
    board_id=tag+"beat-overview"
    ops=[{"type":"add_node","id":board_id,"nodeType":"text",
            "title":"导演 · Beat 总览 · 只读研究",
            "position":{"x":10,"y":55},"width":960,"height":310,
            "metadata":{"content":"WAR-37 预览：Beat 分组仅供演示。","war37Study":EXPECTED_PLUGIN_ID,
                        "sourceSha":sourceSha,"pilotRevision":revision}},
         {"type":"update_node","id":board_id,"patch":{"type":"war37-director-preview:beat"}}]
    node_ids["BeatOverview"]=board_id
    for i,shot in enumerate(shots):
        shotid=shot["id"]
        nodeid=tag+shotid.lower()
        node_ids[shotid]=nodeid
        ops.extend([{"type":"add_node","id":nodeid,"nodeType":"text",
              "title":"导演 · "+shotid+" · "+shot["title"][:22],
              "position":{"x":10+i*390,"y":440},"width":365,"height":315,
              "metadata":{"war37Study":EXPECTED_PLUGIN_ID,"shotId":shotid,
                          "sourceSha":sourceSha,"pilotRevision":revision,
                          "formalWar35Approval":False,"pilotApproval":"human-accept-only"}},
              {"type":"update_node","id":nodeid,"patch":{"type":"war37-director-preview:shot"}}])
    context_id=tag+"story-basis"
    node_ids["StoryBasis"]=context_id
    ops.extend([{"type":"add_node","id":context_id,"nodeType":"text",
             "title":"导演 · Story Basis · 轻量上下文",
             "position":{"x":1180,"y":-270},"width":365,"height":285,
             "metadata":{"war37Study":EXPECTED_PLUGIN_ID,"sourceSha":sourceSha,"pilotRevision":revision}},
            {"type":"update_node","id":context_id,"patch":{"type":"war37-director-preview:context"}}])
    # Single canonical Agent call: no local code directly mutates Plan/revisions.
    tool("canvas_apply_ops",{"ops":ops})
    state={}
    for _ in range(45):
        state=tool("canvas_get_state",{})
        if len(state.get("nodes",[]))==6:break
        time.sleep(.16)
    require(state.get("projectId")==project_id and len(state.get("nodes",[]))==6,
        "Agent reports six nodes in the exact expected project")
    got={n["id"]:n for n in state["nodes"]}
    require(set(got)==set(node_ids.values()),"Real Canvas node IDs match Agent-created IDs exactly")
    require(not state.get("connections"),"Zero narrative CanvasConnections / no generation edges")
    require(all(got[nid]["metadata"]["sourceSha"]==sourceSha
                and got[nid]["metadata"]["pilotRevision"]==revision for nid in node_ids.values()),
            "Every node retains R2 version+source fingerprint")
    for label,id in node_ids.items():
        expected=next((n for n in EXPECTED_NODE_TYPES if (label=="BeatOverview" and n.endswith(":beat")) or
                       (label=="StoryBasis" and n.endswith(":context")) or
                       (label.startswith("Shot") and n.endswith(":shot"))),None)
        require(got[id]["type"]==expected,label+" has native Canvas plugin node type")
    for _ in range(70):
        counts=js("({shot:document.querySelectorAll('.w37shot').length,beat:document.querySelectorAll('.w37grid').length,ctx:document.querySelectorAll('.w37context').length})")
        if counts=={"shot":4,"beat":1,"ctx":1}:break
        time.sleep(.16)
    require(counts=={"shot":4,"beat":1,"ctx":1},"Windows Chrome visibly renders Beat/4 Shot/Story Basis")
    # Agent navigation and safe viewport within the actual user-visible Chrome window.
    tool("canvas_set_viewport",{"viewport":{"x":75,"y":260,"k":0.69}})
    tool("canvas_select_nodes",{"ids":[node_ids["Shot02"]]})
    selected=tool("canvas_get_selection",{})
    selected_ids=selected.get("selectedNodeIds") or [n.get("id") for n in selected.get("nodes",[])]
    require(node_ids["Shot02"] in selected_ids,"Agent selects exact Shot02 node (not name guessing)")
    # Project is stored in this Windows Chrome profile. Give the page a chance to persist.
    time.sleep(1.2)
    # Reload the explicit stable project URL to verify persistence; auth may auto-reconnect.
    rpc("Page.navigate",{"url":browser_project_url})
    for _ in range(85):
        if js("Boolean(document.querySelector('.w37shot'))"):break
        time.sleep(.18)
    require(js("document.querySelectorAll('.w37shot').length") == 4,
       "After reload: four professional Shot nodes restore from Windows Chrome storage")
    require(js("Boolean(document.querySelector('.w37grid'))"),
       "After reload: native Beat panel restores and plugin remains installed")
    # Check persist and visible address.
    require(js("location.origin+location.pathname")==browser_project_url,
            "Review Chrome remains on the user's stable project URL")
    # UI should stay on the preview for user. No browser quit/disconnect.
    report={"task":"WAR-37","status":"PASS","environment":"Eric Windows Chrome dedicated persistent review profile",
        "projectId":project_id,"url":browser_project_url,
        "nodeIds":node_ids,"nodes":6,"relations":0,
        "sourceSha256":sourceSha,"pilotRevision":revision,
        "pluginId":plugin["id"],"pluginUrl":"http://canvas.localhost"+PLUGIN_URL,
        "constraints":["Pilot B human accept only, NOT formal WAR-35 approval",
                      "Plugin installed via Browser JS module in separate review Chrome profile",
                      "No media or paid model generation","No pre-existing Canvas projects modified",
                      "Browser remains open for user visual review"]}
    REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("SUCCESS_PROJECT_URL="+browser_project_url,flush=True)
    print("PERSIST_REPORT="+str(REPORT),flush=True)
except Exception as exc:
    print("ERROR",type(exc).__name__,str(exc)[:450],flush=True)
    REPORT.write_text(json.dumps({"task":"WAR-37","status":"PARTIAL_OR_FAILED",
        "projectId":project_id,"nodeIds":node_ids,"error":str(exc)[:850],
        "note":"Inspect browser directly before any rerun; do not blindly duplicate nodes"},ensure_ascii=False,indent=2)+"\n")
    raise
finally:
    ws.close()
