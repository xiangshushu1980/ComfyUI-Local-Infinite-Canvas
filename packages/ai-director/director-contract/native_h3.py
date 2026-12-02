"""Supervised native H3 transport. Reuse shared runner primitives, never fake session identity.
Only a durable, owner-authorized real Attempt can call submit. Recovery is read-only
with respect to ComfyUI (lease heartbeat is separate); never re-POST /prompt.
The caller owns the real Hive lease and releases it only after verified termination.
"""
import argparse, copy, hashlib, importlib.util, json, os, re, time, sys, fcntl, subprocess, tempfile
from pathlib import Path
from urllib.parse import quote

def sha(data): return hashlib.sha256(data).hexdigest()
def require(ok, msg):
    if not ok: raise RuntimeError(msg)
def read(p): return json.loads(p.read_bytes())
def put(p, value, once=False):
    data=json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
    # Atomic no-overwrite for evidence; partial temp files are never accepted.
    tmp=p.with_name(p.name+".tmp-"+str(os.getpid()))
    with tmp.open("xb") as f:
        f.write(data); f.flush(); os.fsync(f.fileno())
    try:
        if once: os.link(tmp,p)
        else: os.replace(tmp,p)
    finally:
        if tmp.exists(): tmp.unlink()
    fd=os.open(p.parent,os.O_RDONLY)
    try: os.fsync(fd)
    finally: os.close(fd)

def immutable(p,value):
    if p.exists():
        require(read(p)==value,"immutable terminal evidence changed")
    else: put(p,value,True)

def load_runner(path, expected):
    require(sha(path.read_bytes())==expected,"runner SHA mismatch")
    spec=importlib.util.spec_from_file_location("shared_comfy_workflow",path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module

def frozen_context(root):
    ctx=read(root/"context.json")
    require(sha(ctx["request"].encode())==ctx["requestSha"],"Attempt request SHA mismatch")
    m=json.loads(ctx["request"])
    require(m["executionMode"]=="real" and m["executor"]=="h3-native" and m["attemptId"]==ctx["attemptId"],"native Attempt identity mismatch")
    require(sha(ctx["segment"].encode())==ctx["segmentSha"],"Segment SHA mismatch")
    require(any(x["objectId"]=="segment-main" and x["sha256"]==ctx["segmentSha"] for x in m["inputs"]),"frozen Segment not in request")
    s=json.loads(ctx["segment"])
    require(s["professional"] is True and s["executionEnabled"] is False,"not a professional frozen Segment")
    u=s["compiled"]["units"][0]
    require(len(s["compiled"]["units"])==1 and u["target"]=="h3-fast-v1","unsupported native target")
    files=s["workflowPlan"]["files"]
    for f in files.values(): require(sha(f["raw"].encode())==f["sha256"],"offline file SHA mismatch")
    d=json.loads(files["definition.json"]["raw"]);r=json.loads(files["request.json"]["raw"])
    g=json.loads(files["workflow.json"]["raw"]);receipt=json.loads(files["receipt.json"]["raw"])
    require(receipt["status"]=="planned" and not receipt.get("prompt_id") and receipt["outputs"]==[],"not an offline plan")
    require(d["definition_sha256"]==s["workflowPlan"]["definitionSha256"] and d["template_sha256"]==s["workflowPlan"]["templateSha256"],"definition identity mismatch")
    require(r==receipt["request"] and r["parameters"]==u["request"]["parameters"],"request drift")
    require(ctx["owner"]=="canvas-lab-chatgpt-dcr-WAR44-"+m["taskId"],"wrong owner")
    require(re.fullmatch(r"[0-9a-f-]{36}",ctx["leaseId"]),"invalid lease ID")
    return ctx,s,d,r,g

def verify_installed(w,s,d,r,g):
    current,t=w.load_definition("h3-fast-v1")
    require(current==d,"installed definition changed")
    # Reconstruct exact offline graph, not a caller supplied graph.
    off=json.loads(s["workflowPlan"]["files"]["receipt.json"]["raw"])
    require(w.graph(d,t,r,off["prefix"])==g,"offline graph differs from installed template")
    for ref,source in zip(r["references"],s["compiled"]["units"][0]["references"]):
        require(ref["path"]==source["path"] and ref["sha256"]==source["sha256"],"reference mismatch")
    require(len(r["references"])==len(s["compiled"]["units"][0]["references"]),"reference count mismatch")

def lease(w,ctx,renew=False):
    def check():
        record=w.resource("occupancy","--json").get("leases",{}).get(ctx["leaseId"])
        require(record and record["id"]==ctx["leaseId"] and record["owner"]==ctx["owner"] and record["resources"]==["gpu:0"] and not record.get("releasedAt"),"original Hive lease missing or foreign")
        from datetime import datetime,timezone
        require(datetime.fromisoformat(record["expiresAt"].replace("Z","+00:00"))>datetime.now(timezone.utc),"original Hive lease expired")
        return record
    check()
    if renew: w.resource("lease","heartbeat",ctx["leaseId"],"--ttl","600000")
    return check()

def idle(client):
    q=client.queue()
    require(not q["queue_running"] and not q["queue_pending"],"ComfyUI queue not empty")

def match_history(h,pid,send):
    p=h.get("prompt",[])
    return len(p)>=4 and p[1]==pid and p[2]==send["graph"] and p[3].get("client_id")==send["clientId"]

def find(client,send,known=None):
    if known:
        require(isinstance(known,str) and re.fullmatch(r"[A-Za-z0-9_-]{1,128}",known),"invalid stored prompt ID")
        h=client.request("/history/"+quote(known,safe="")).get(known)
        if h: require(match_history(h,known,send),"history graph/client mismatch")
        return known,h
    # Ambiguous accepted POST: discover only by exact client AND graph. A foreign
    # record with the same client ID is a conflict, not proof of this submission.
    ids=set()
    q=client.queue()
    for p in q["queue_running"]+q["queue_pending"]:
        if len(p)>=4 and p[3].get("client_id")==send["clientId"]:
            require(p[2]==send["graph"],"queue graph conflict");ids.add(p[1])
    histories=client.request("/history?max_items=200")
    for pid,h in histories.items():
        p=h.get("prompt",[])
        if len(p)>=4 and p[3].get("client_id")==send["clientId"]:
            require(match_history(h,pid,send),"history graph conflict");ids.add(pid)
    require(len(ids)==1,"submission not uniquely resolved; never resubmit")
    pid=ids.pop();return pid,histories.get(pid)

def run(root,w,client,action,timeout=1800,interval=2):
    ctx,s,d,r,g=frozen_context(root)
    verify_installed(w,s,d,r,g)
    sendfile=root/"send.json";pidfile=root/"prompt.json";clientid="war44-"+ctx["attemptId"]
    # Known prompt ID is persisted separately. Never replace an existing ID.
    if action=="submit":
        require(not sendfile.exists() and not pidfile.exists(),"send intent already exists; recover only")
        lease(w,ctx,True);idle(client);client.preflight(g,d)
        names=[]
        for i,ref in enumerate(r["references"]):
            name,digest=client.reference(ref,ctx["attemptId"].replace("-",""),i)
            require(digest==ref["sha256"],"actual uploaded reference mismatch")
            names.append(name)
        final=copy.deepcopy(g)
        for i,name in enumerate(names): w.bind_reference(final,d,i,name)
        w.validate_graph(final)
        lease(w,ctx);idle(client)
        send={"attemptId":ctx["attemptId"],"requestSha":ctx["requestSha"],"segmentSha":ctx["segmentSha"],"leaseId":ctx["leaseId"],"clientId":clientid,"graph":final,"uploadedNames":names}
        put(sendfile,send,True)
        # Once this evidence exists, there is no path that calls POST again.
        response=client.request("/prompt",{"prompt":final,"client_id":clientid})
        put(root/"submission.json",response,True)
        pid=response.get("prompt_id")
        require(isinstance(pid,str) and re.fullmatch(r"[A-Za-z0-9_-]{1,128}",pid),"unresolved POST acknowledgement")
        put(pidfile,{"promptId":pid},True)
    else:
        require(action=="recover" and sendfile.exists(),"no durable native send; manual unsent reconciliation required")
    send=read(sendfile)
    require(all(send[k]==ctx[k] for k in ("attemptId","requestSha","segmentSha","leaseId")) and send["clientId"]==clientid,"send scope mismatch")
    final=copy.deepcopy(g)
    require(len(send["uploadedNames"])==len(r["references"]),"uploaded names mismatch")
    for i,name in enumerate(send["uploadedNames"]): w.bind_reference(final,d,i,w.safe_input_name(name))
    require(final==send["graph"],"persisted graph differs from frozen binding")
    known=read(pidfile)["promptId"] if pidfile.exists() else None
    start=time.monotonic();last_beat=0
    while True:
        pid,h=find(client,send,known)
        require(isinstance(pid,str) and re.fullmatch(r"[A-Za-z0-9_-]{1,128}",pid),"invalid backend prompt ID")
        if known is None:
            put(pidfile,{"promptId":pid},True);known=pid
        if h:
            status=h.get("status",{})
            if status.get("completed") is True or status.get("status_str")=="error":
                require(status.get("status_str") in ("success","error"),"unrecognized terminal status")
                immutable(root/"history.json",h)
                receipt={"attemptId":ctx["attemptId"],"requestSha":ctx["requestSha"],"segmentSha":ctx["segmentSha"],"leaseId":ctx["leaseId"],"promptId":pid,"historySha":sha((root/"history.json").read_bytes()),"sendSha":sha(sendfile.read_bytes()),"outcome":"failed","outputs":[]}
                if status.get("completed") is True and status.get("status_str")=="success":
                    # Shared collector downloads only declared output from matched history.
                    if (root/"terminal.json").exists():
                        prior=read(root/"terminal.json")
                        require(prior["outcome"]=="success" and len(prior["outputs"])==1,"existing terminal outcome mismatch")
                        receipt["outputs"]=prior["outputs"]
                    else:
                        with tempfile.TemporaryDirectory(prefix="collect-",dir=root) as tmp:
                            w.collect(client,d,h,Path(tmp),receipt)
                            require(len(receipt["outputs"])==1,"expected exactly one output")
                            src=Path(tmp)/"output-00.mp4";output=root/"output-00.mp4"
                            require(src.stat().st_size<=128*1024*1024,"unsupported Take size")
                            with src.open("rb") as f: os.fsync(f.fileno())
                            if output.exists(): require(sha(output.read_bytes())==sha(src.read_bytes()),"previous output differs")
                            else: os.link(src,output)
                            receipt["outputs"][0]["path"]=str(output)
                    output=root/"output-00.mp4"
                    require(output.is_file() and output.stat().st_size<=128*1024*1024,"unsupported Take size")
                    data=output.read_bytes()
                    require(sha(data)==receipt["outputs"][0]["sha256"],"output bytes changed")
                    receipt["outcome"]="success"
                immutable(root/"terminal.json",receipt)
                return receipt
        if time.monotonic()-start>timeout: raise TimeoutError("tracking unresolved; recover, do not resubmit")
        if time.monotonic()-last_beat>=60:
            lease(w,ctx,True);last_beat=time.monotonic()
        time.sleep(interval)

def main():
    p=argparse.ArgumentParser();p.add_argument("action",choices=["submit","recover"]);p.add_argument("--run-dir",type=Path,required=True);p.add_argument("--runner",type=Path,required=True);p.add_argument("--runner-sha",required=True)
    p.add_argument("--hive-cli",type=Path,required=True);p.add_argument("--hive-sha",required=True)
    a=p.parse_args()
    w=load_runner(a.runner,a.runner_sha)
    def resource(*args):
        require(sha(a.hive_cli.read_bytes())==a.hive_sha,"Hive CLI changed")
        proc=subprocess.run([str(a.hive_cli),*args],capture_output=True,text=True,check=True,timeout=20)
        return json.loads(proc.stdout) if "--json" in args else {"message":proc.stdout.strip()}
    w.resource=resource
    try:
        with (a.run_dir/"native.lock").open("a") as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            r=run(a.run_dir,w,w.Client("http://127.0.0.1:8188"),a.action)
        print(json.dumps({"outcome":r["outcome"],"promptId":r["promptId"]}))
    except Exception:
        # No exception details potentially containing request/credentials in service logs.
        print("native transport unresolved; inspect private evidence and original lease",file=sys.stderr);raise SystemExit(2)
if __name__=="__main__":main()
