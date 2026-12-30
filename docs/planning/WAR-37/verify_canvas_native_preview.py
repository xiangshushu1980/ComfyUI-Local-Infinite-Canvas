#!/usr/bin/env python3
"""Isolated native Canvas plugin + real Canvas Agent API test. No model/media/user-project writes."""
import importlib.util,json,hashlib,tempfile,time
from pathlib import Path
from urllib.parse import urlencode
import requests
ROOT=Path("/home/sean/projects/canvas-lab")
HERE=Path(__file__).resolve().parent
SOURCE=ROOT/"docs/planning/WAR-90/canvas-agent-smoke-20261115/smoke_canvas_agent.py"
AGENT_CONFIG=Path.home()/".infinite-canvas/canvas-agent.json"
spec=importlib.util.spec_from_file_location("war90_private_chrome",str(SOURCE))
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
BrowserCDP=module.BrowserCDP
checks=[]
def ck(name,predicate):
    checks.append({"name":name,"passed":bool(predicate)})
    print(("PASS " if predicate else "FAIL ")+name,flush=True)
    if not predicate:raise RuntimeError(name)
def run():
    agent=json.loads(AGENT_CONFIG.read_text())
    base=agent["url"].rstrip("/")
    session=requests.Session();session.headers["x-canvas-agent-token"]=agent["token"]
    def health():
        return session.get(base+"/health",timeout=8).json()
    before=health()
    ck("Agent not linked to another canvas (safe test precondition)",
       before.get("ok") is True and before.get("clients")==0 and not before.get("hasCanvas"))
    with tempfile.TemporaryDirectory(prefix="war37-native-canvas-") as tmp:
        b=BrowserCDP(tmp)
        try:
            b.launch()
            page="http://canvas.localhost/canvas?mode=new#"+urlencode({"agentUrl":base,"agentToken":agent["token"]})
            b.send("Page.navigate",{"url":page})
            for _ in range(140):
                state=health()
                if state.get("clients")==1 and state.get("hasCanvas"):break
                time.sleep(.25)
            ck("private canonical Canvas connected to Agent",
               state.get("clients")==1 and state.get("hasCanvas"))
            def call(name,params):
                r=session.post(base+"/api/tools",json={"name":name,"input":params},timeout=35)
                r.raise_for_status();j=r.json()
                if not j.get("ok"):raise RuntimeError(name+" failed "+str(j.get("error","unknown"))[:180])
                return j["result"]
            current={}
            for _ in range(45):
                current=call("canvas_get_state",{})
                if current.get("projectId"):break
                time.sleep(.18)
            project_id=current.get("projectId")
            ck("private canvas starts empty",bool(project_id) and not current["nodes"])
            ck("plugin asset served by canonical Canvas",
               requests.get("http://127.0.0.1:3000/plugins/war37-director-preview.js",timeout=5).status_code==200)
            plugin=b.evaluate("""(async()=>{const m=await import('/src/lib/canvas/plugin-loader.ts');
              const p=await m.installPluginFromUrl('/plugins/war37-director-preview.js');
              return {id:p.id,types:p.nodes.map(x=>x.type)};})()""")
            ck("real Canvas loads plugin runtime and registers three node types",
               plugin and plugin.get("id")=="war37-director-preview" and len(plugin.get("types",[]))==3)
            created=call("canvas_create_node",{"nodeType":"text","title":"导演 · Beat 总览",
                "x":10,"y":50,"width":960,"height":300,
                "metadata":{"content":"WAR-37 Preview Bootstrap (not approved Director Plan).",
                            "war37Study":"war37-director-preview"}})
            state=call("canvas_get_state",{})
            ck("Agent creates bootstrap on private canvas",len(state["nodes"])==1)
            node_id=state["nodes"][0]["id"]
            call("canvas_update_node",{"id":node_id,"patch":{"type":"war37-director-preview:beat"}})
            for _ in range(55):
                if b.evaluate("document.body.textContent.includes('Beat A · 观众先知')"):break
                time.sleep(.2)
            ck("native Beat plugin content renders inside actual Canvas",
               b.evaluate("Boolean(document.querySelector('.w37grid'))"))
            clicked=b.evaluate("""(()=>{const b=Array.from(document.querySelectorAll('button'))
              .find(x=>x.textContent.includes('在此测试画布创建四个 Shot'));if(!b)return false;b.click();return true;})()""")
            ck("native Beat plugin provides an interactive create action",clicked)
            state={}
            for _ in range(55):
                state=call("canvas_get_state",{})
                if len(state.get("nodes",[]))==6:break
                time.sleep(.22)
            ck("native Canvas contains 1 Beat + 4 Shot + 1 Story Basis",len(state["nodes"])==6)
            shots={n.get("metadata",{}).get("shotId"):n for n in state["nodes"]
                   if n.get("type")=="war37-director-preview:shot"}
            ck("four native typed plugin Shot cards have stable references",set(shots)=={"Shot01","Shot02","Shot03","Shot04"})
            ck("no CanvasConnection created from narrative ordering",not state.get("connections"))
            source_sha=json.loads((HERE/"prototype-v2-smoke.report.json").read_text()) # read report exists, not authority
            ck("all Shot metadata retains R2 pilot revision and SHA",
               len({n["metadata"]["sourceSha"] for n in shots.values()})==1 and
               all(n["metadata"].get("pilotRevision") for n in shots.values()))
            ck("four professional cards rendered in the actual Canvas DOM",
               b.evaluate("document.querySelectorAll('.w37shot').length") == 4)
            selected=call("canvas_select_nodes",{"ids":[shots["Shot02"]["id"]]})
            selection=call("canvas_get_selection",{})
            ck("real Canvas Agent selects Shot02 by exact native node ID",
               any(n.get("id")==shots["Shot02"]["id"] for n in selection.get("nodes",[]))
                  or shots["Shot02"]["id"] in selection.get("selectedNodeIds",[]))
            selected=call("canvas_select_nodes",{"ids":[shots["Shot03"]["id"]]})
            selection=call("canvas_get_selection",{})
            ck("real Canvas Agent can switch to Shot03",
               any(n.get("id")==shots["Shot03"]["id"] for n in selection.get("nodes",[]))
                  or shots["Shot03"]["id"] in selection.get("selectedNodeIds",[]))
            clicked=b.evaluate("""(()=>{const b=Array.from(document.querySelectorAll('.w37shot button'))
              .find(x=>x.textContent.includes('专业详情'));if(!b)return false;b.click();return true;})()""")
            ck("Shot card exposes native custom Panel trigger",clicked)
            time.sleep(.35)
            ck("professional Shot panel renders within the Canvas view",
               b.evaluate("document.body.textContent.includes('02 Audience · 观众可见证据')"))
            print("PROJECT_TEMP_ID="+str(project_id)+" (private headless profile, will be discarded)")
        finally:
            b.close()
if __name__=="__main__":
    status="PASS";issue=""
    try:run()
    except Exception as exc:
        status="FAIL";issue=type(exc).__name__+": "+str(exc)
        print("FAILED",issue,flush=True)
    report={"task":"WAR-37","scope":"isolated canonical Canvas native plugin & Agent tools, no user's browser","status":status,
        "passed":sum(int(c["passed"]) for c in checks),"total":len(checks),"checks":checks,
        "error":issue or None,"constraints":["never edited user's actual Canvas","no Director WAR-35 Gate",
                 "no H3/media","native Agent selection only, no LLM turn",
                 "private Chromium profile deleted on exit"]}
    (HERE/"canvas-native-preview-smoke.report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({"status":status,"passed":report["passed"],"total":report["total"]},ensure_ascii=False))
    raise SystemExit(0 if status=="PASS" else 1)
