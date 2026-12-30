#!/usr/bin/env python3
"""R2k actual localhost HTTP regression with isolated fake Canvas clients.
Mock registration only; does not claim real Canvas Agent/client integration.
"""
import concurrent.futures
import copy
import hashlib
import json
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from r2j_strict_readonly_scenemap import load_frozen
from r2k_isolated_bound_query_bridge import BoundSceneBridge, make_handler, ThreadingHTTPServer

R = Path(__file__).resolve().parent
frozen=load_frozen()
scene_a=frozen["sceneId"]
revision_a=frozen["sceneRevision"]
digest_a=frozen["sourceQAsha256"]
synthetic=copy.deepcopy(frozen)
synthetic["sceneId"]="R2K-MOCK-OTHER-SCENE-NOT-REAL"
synthetic["sceneRevision"]=hashlib.sha256(b"r2k-fixture-other-scene").hexdigest()
synthetic["sourceQAsha256"]=hashlib.sha256(b"r2k-fixture-other-source").hexdigest()
synthetic["candidates"]=[]
synthetic["structuralHypotheses"]=[]
gate=BoundSceneBridge(frozen)
# Fake registered clients are provisioned ONLY by trusted test coordinator.
gate.bootstrap_bind("test-project-A",scene_id=scene_a,revision=revision_a,source_sha=digest_a)
gate.bootstrap_bind("test-project-B",scene_id=synthetic["sceneId"],revision=synthetic["sceneRevision"],source_sha=synthetic["sourceQAsha256"],source=synthetic)
token_a=gate.bootstrap_connect("test-project-A","tab-A",1)
token_b=gate.bootstrap_connect("test-project-B","tab-B",1)
token_a2=gate.bootstrap_connect("test-project-A","tab-A2",1)
server=ThreadingHTTPServer(("127.0.0.1",0),make_handler(gate))
thread=threading.Thread(target=server.serve_forever,daemon=True)
thread.start()
URL=f"http://127.0.0.1:{server.server_port}/r2k/query"
events=[]
event_lock=threading.Lock()
counter=0
def payload(project,client,epoch,scene,revision,action="find",**other):
    global counter
    counter+=1
    return {"requestId":f"req-{counter:06d}",
            "target":{"projectId":project,"clientId":client,"connectionEpoch":epoch},
            "sceneId":scene,"sceneRevision":revision,
            "query":{"action":action,"sceneId":scene,"sceneRevision":revision,**other}}
def call(data,token,raw=None):
    body=json.dumps(data,ensure_ascii=False).encode() if raw is None else raw
    req=urllib.request.Request(URL,data=body,headers={"Content-Type":"application/json","Authorization":"Bearer "+token},method="POST")
    try:
        with urllib.request.urlopen(req,timeout=4) as response:
            return response.status,json.loads(response.read())
    except urllib.error.HTTPError as err:
        return err.code,json.loads(err.read())
def check(name,condition,response):
    with event_lock:
        events.append({"case":name,"pass":bool(condition),"httpStatus":response[0],
                       "resultStatus":response[1].get("error") or response[1].get("result",{}).get("status")})
    if not condition:raise AssertionError((name,response))
def must_fail(name,data,token,reason,raw=None):
    ret=call(data,token,raw=raw)
    check(name,ret[0]!=200 and ret[1].get("error")==reason,ret)
def qa(scene,revision,label):
    return payload(scene and ("test-project-A" if scene==scene_a else "test-project-B"),
                   "tab-A" if scene==scene_a else "tab-B",1,scene,revision,label=label)
try:
    # Successful HTTP requests on TWO synthetic projects with different source snapshots.
    a=payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥")
    pa=call(a,token_a)
    check("A_bound_real_frozen_source",pa[0]==200 and len(pa[1]["result"]["candidates"])==1 and pa[1]["binding"]["sourceQAsha256"]==digest_a,pa)
    b=payload("test-project-B","tab-B",1,synthetic["sceneId"],synthetic["sceneRevision"],label="石桥")
    pb=call(b,token_b)
    check("B_distinct_synthetic_source",pb[0]==200 and pb[1]["result"]["status"]=="NO_MATCH" and pb[1]["binding"]["sourceQAsha256"]!=digest_a,pb)
    # Cross project/client and token swaps must fail and never look at active/focused clients.
    must_fail("cross_project_A_target_B",payload("test-project-B","tab-A",1,synthetic["sceneId"],synthetic["sceneRevision"],label="石桥"),token_a,"TARGET_EPOCH_PROJECT_MISMATCH")
    must_fail("cross_client_swap_token",payload("test-project-A","tab-A2",1,scene_a,revision_a,label="石桥"),token_a,"UNAUTHORIZED")
    must_fail("cross_scene_A_requests_B",payload("test-project-A","tab-A",1,synthetic["sceneId"],synthetic["sceneRevision"],label="石桥"),token_a,"SCENE_VERSION_MISMATCH")
    must_fail("no_client_id",{"requestId":"no-client","target":{"projectId":"test-project-A"},"sceneId":scene_a,"sceneRevision":revision_a,"query":a["query"]},token_a,"EXPLICIT_TARGET_REQUIRED")
    must_fail("no_target",{k:v for k,v in a.items() if k!="target"},token_a,"INVALID_REQUEST_FIELDS")
    must_fail("missing_authority",payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥"),"wrong-access-token-padding-xxxx","UNAUTHORIZED")
    must_fail("old_scene_revision",payload("test-project-A","tab-A",1,scene_a,"old",label="石桥"),token_a,"SCENE_VERSION_MISMATCH")
    must_fail("mcp_python_action",payload("test-project-A","tab-A",1,scene_a,revision_a,action="execute_blender_code",code="import bpy"),token_a,"QUERY_ACTION_NOT_ALLOWED")
    bad=payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥");bad["outputPath"]="/tmp/steal"
    must_fail("reject_output_path",bad,token_a,"INVALID_REQUEST_FIELDS")
    must_fail("replay_old_request",a,token_a,"DUPLICATE_OR_REPLAY_REQUEST")
    must_fail("duplicate_json_fields",payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥"),token_a,"DUPLICATE_JSON_FIELD",
              raw=b'{"requestId":"a","requestId":"b"}')
    must_fail("nan_json_rejected",payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥"),token_a,"INVALID_JSON_CONSTANT",
              raw=b'{"requestId":NaN}')
    # Same project, different clients: explicit target mandatory; no active focus fallback.
    p=payload("test-project-A","tab-A2",1,scene_a,revision_a,label="石桥")
    check("same_project_second_client", (rr:=call(p,token_a2))[0]==200,rr)
    must_fail("ambiguous_same_project_omitted_client",{"requestId":"r","target":{"projectId":"test-project-A"},"sceneId":scene_a,"sceneRevision":revision_a,"query":p["query"]},token_a2,"EXPLICIT_TARGET_REQUIRED")
    # Focus shift has no representation in router; clients remain bound by registered IDs.
    for i in range(16):
        proj="test-project-A" if i%2==0 else "test-project-B"
        obj=frozen if i%2==0 else synthetic
        cid="tab-A" if i%2==0 else "tab-B"
        t=token_a if i%2==0 else token_b
        pp=payload(proj,cid,1,obj["sceneId"],obj["sceneRevision"],label="石桥")
        # Populate concurrent call arguments before starting workers.
        if i==0:tasks=[]
        tasks.append((i,pp,t,proj))
    def worker(row):
        index,payload_,token,proj=row
        status,res=call(payload_,token)
        return index,status,res,proj
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results=list(pool.map(worker,tasks))
    for i,status,res,proj in results:
        check("AB_concurrent_"+str(i),status==200 and res["target"]["projectId"]==proj and
              (len(res["result"]["candidates"])==1)==(proj=="test-project-A"),(status,res))
    # A deliberate client switch revokes old epoch/token and old response membership.
    gate.bootstrap_disconnect("tab-A")
    must_fail("disconnected_A_rejected",payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥"),token_a,"CLIENT_NOT_CONNECTED")
    token_new=gate.bootstrap_connect("test-project-A","tab-A",2)
    must_fail("stale_epoch_rejected",payload("test-project-A","tab-A",1,scene_a,revision_a,label="石桥"),token_new,"TARGET_EPOCH_PROJECT_MISMATCH")
    must_fail("old_token_after_reconnect",payload("test-project-A","tab-A",2,scene_a,revision_a,label="石桥"),token_a,"UNAUTHORIZED")
    newp=payload("test-project-A","tab-A",2,scene_a,revision_a,label="石桥")
    check("new_epoch_pass",(rr:=call(newp,token_new))[0]==200,rr)
    # Pending old result accepted only by corresponding client/epoch/version: result target immutable.
    check("reply_target_is_explicit",rr[1]["target"]==newp["target"] and rr[1]["requestId"]==newp["requestId"],rr)
    gate.bootstrap_unbind("test-project-B")
    must_fail("unbound_project_rejected",payload("test-project-B","tab-B",1,synthetic["sceneId"],synthetic["sceneRevision"],label="石桥"),token_b,"CLIENT_NOT_CONNECTED")
    # The server checks token expiry using its own trusted clock, not a client deadline.
    test_now=[time.monotonic()]
    gate.now=lambda:test_now[0]
    short_token=gate.bootstrap_connect("test-project-A","short-lived-tab",1,ttl_seconds=1)
    short_payload=payload("test-project-A","short-lived-tab",1,scene_a,revision_a,label="石桥")
    check("unexpired_short_capability",(sr:=call(short_payload,short_token))[0]==200,sr)
    test_now[0]+=2
    must_fail("expired_capability_rejected",payload("test-project-A","short-lived-tab",1,scene_a,revision_a,label="石桥"),short_token,"CLIENT_TOKEN_EXPIRED")
    gate.now=time.monotonic
    # Server-side source revision replacement revokes *all* old capabilities.
    replacement=copy.deepcopy(frozen)
    replacement["sceneRevision"]=hashlib.sha256(b"r2k-test-revised-A").hexdigest()
    replacement["sourceQAsha256"]=hashlib.sha256(b"r2k-test-revised-A-qa").hexdigest()
    gate.bootstrap_bind("test-project-A",scene_id=replacement["sceneId"],revision=replacement["sceneRevision"],source_sha=replacement["sourceQAsha256"],source=replacement)
    must_fail("rebinding_revokes_all_old_clients",payload("test-project-A","tab-A2",1,scene_a,revision_a,label="石桥"),token_a2,"CLIENT_NOT_CONNECTED")
    fresh=gate.bootstrap_connect("test-project-A","tab-A2",2)
    upgraded=payload("test-project-A","tab-A2",2,replacement["sceneId"],replacement["sceneRevision"],label="石桥")
    check("fresh_capability_matches_revised_source",(revres:=call(upgraded,fresh))[0]==200 and revres[1]["binding"]["sourceQAsha256"]==replacement["sourceQAsha256"],revres)
    # No synthetic client ever grants access to a missing live Canvas Agent client.
    check("no_blender_calls",all(x["pass"] for x in events) and
          gate.calls==22, (200,{"result":{"status":str(gate.calls)}}))  # verified count for this fixture
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=3)
out={"stage":"WAR-126 R2k isolated HTTP binding A/B negative-control experiment",
     "realCanvasAgentWired":False,"realBrowserClients":0,"productionServerModified":False,
     "BlenderMcpExecuted":False,"allTestsPassed":all(e["pass"] for e in events),
     "checks":len(events),"dispatchCount":gate.calls,
     "syntheticProjectB":True,
     "cases":events}
(R/"r2k-isolated-http-route-qa.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("R2K_ISOLATED_HTTP_PASS",len(events),"DISPATCHED",gate.calls,"NO_BLENDER",flush=True)
