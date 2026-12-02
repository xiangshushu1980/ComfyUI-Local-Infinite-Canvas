"""Controlled loopback HTTP, real shared workflow helpers, historical MP4, zero live GPU.
No test sets a production endpoint or invokes a live Hive command.
"""
import copy, json, tempfile, threading, unittest, os, sys
from datetime import datetime, timezone, timedelta
from email.parser import BytesParser
from email.policy import default
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import native_h3 as n
REPO=Path(os.environ["DIRECTOR_TEST_FIXTURES"]).resolve()
BASE=REPO/"docs/validation/WAR-44/I3b3a-evidence/compiled-segment.json"
PIC=REPO/"docs/validation/WAR-122/cases/creek-reference.png"
VIDEO=REPO/"docs/validation/WAR-122/media/baseline/output-00.mp4"
RUNNER=Path(os.environ["DIRECTOR_TEST_RUNNER"])
LEASE="12345678-1234-4123-8123-123456789abc"
OWNER="canvas-lab-chatgpt-dcr-WAR44-task"

class Backend:
    def __init__(self,graph,definition,mode):
        self.mode=mode;self.posts=0;self.polls=0;self.uploads={};self.history={};self.graph=graph;self.definition=definition
        outer=self
        class Handler(BaseHTTPRequestHandler):
            def log_message(self,*args):pass
            def reply(self,value,raw=False):
                b=value if raw else json.dumps(value).encode()
                self.send_response(200);self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
            def do_GET(self):
                p=urlsplit(self.path)
                if p.path=="/queue":return self.reply({"queue_running":[],"queue_pending":[]})
                if p.path=="/system_stats":return self.reply({})
                if p.path.startswith("/object_info/"):
                    kind=p.path.split("/")[-1]
                    return self.reply({kind:{"input":{"required":{},"optional":{}},"output":["ANY"]*32}})
                if p.path=="/history":return self.reply(outer.history)
                if p.path.startswith("/history/"):
                    pid=p.path.split("/")[-1]
                    outer.polls+=1
                    if outer.mode=="running" and outer.polls==1:return self.reply({})
                    return self.reply({pid:outer.history[pid]} if pid in outer.history else {})
                if p.path=="/view":
                    q=parse_qs(p.query);name=q["filename"][0]
                    if q["type"][0]=="input":return self.reply(outer.uploads[name],True)
                    return self.reply(b"bad video" if outer.mode=="bad-media" else VIDEO.read_bytes(),True)
                self.send_error(404)
            def do_POST(self):
                data=self.rfile.read(int(self.headers["Content-Length"]))
                if self.path=="/upload/image":
                    msg=BytesParser(policy=default).parsebytes(("Content-Type: "+self.headers["Content-Type"]+"\r\n\r\n").encode()+data)
                    part=next(msg.iter_parts());name=part.get_filename()
                    outer.uploads[name]=b"corrupt" if outer.mode=="bad-upload" else part.get_payload(decode=True)
                    return self.reply({"name":name,"subfolder":"","type":"input"})
                if self.path=="/prompt":
                    outer.posts+=1;r=json.loads(data);pid="controlled-prompt"
                    if outer.mode!="lost-no-history":
                        g=copy.deepcopy(r["prompt"])
                        if outer.mode=="foreign-graph":g["unexpected"]={"inputs":{},"class_type":"X"}
                        d=outer.definition
                        outer.history[pid]={"prompt":[0,pid,g,{"client_id":r["client_id"]},[]],"status":{"completed":True,"status_str":"success"},"outputs":{d["output"]["node"]:{d["output"]["field"]:[{"filename":"preview.mp4","subfolder":"controlled","type":"output"}]}}}
                    if outer.mode=="failed":
                        outer.history[pid]["status"]={"completed":False,"status_str":"error"}
                        outer.history[pid]["outputs"]={}
                    if outer.mode in ("lost-ack","lost-no-history","foreign-graph"):
                        self.close_connection=True;return
                    return self.reply({"prompt_id":pid})
                self.send_error(404)
        self.server=ThreadingHTTPServer(("127.0.0.1",0),Handler);assert self.server.server_port!=8188
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
    def close(self):self.server.shutdown();self.server.server_close();self.thread.join()

class Native(unittest.TestCase):
    def fixture(self,mode):
        tmp=tempfile.TemporaryDirectory(prefix="war44-controlled-native-");self.addCleanup(tmp.cleanup)
        root=Path(tmp.name);w=n.load_runner(RUNNER,n.sha(RUNNER.read_bytes()))
        s=json.loads(BASE.read_bytes());u=s["compiled"]["units"][0]
        u["request"]["references"][0]["path"]=str(PIC);u["references"][0]["path"]=str(PIC)
        d,t=w.load_definition("h3-fast-v1");r=w.normalize(u["request"],root,d)
        planned={"status":"planned","outputs":[],"request":r,"prefix":"controlled/preview"}
        g=w.graph(d,t,r,planned["prefix"])
        for name,value in [("request.json",r),("definition.json",d),("workflow.json",g),("receipt.json",planned)]:
            raw=json.dumps(value);s["workflowPlan"]["files"][name]={"raw":raw,"sha256":n.sha(raw.encode())}
        segment=json.dumps(s);segment_sha=n.sha(segment.encode())
        m={"executionMode":"real","executor":"h3-native","attemptId":"attempt","taskId":"task","inputs":[{"objectId":"segment-main","sha256":segment_sha}]}
        request=json.dumps(m);ctx={"attemptId":"attempt","requestSha":n.sha(request.encode()),"request":request,"segmentSha":segment_sha,"segment":segment,"leaseId":LEASE,"owner":OWNER}
        n.put(root/"context.json",ctx,True)
        self.live=True;self.heartbeats=0
        def resource(*args):
            if args==("occupancy","--json"):
                return {"leases":{LEASE:{"id":LEASE,"owner":OWNER,"resources":["gpu:0"],"expiresAt":(datetime.now(timezone.utc)+timedelta(minutes=10)).isoformat()}} if self.live else {}}
            if args[:2]==("lease","heartbeat"):
                assert args[2]==LEASE;self.heartbeats+=1;return {}
            raise AssertionError("unexpected resource mutation "+str(args))
        w.resource=resource
        b=Backend(g,d,mode);self.addCleanup(b.close)
        c=w.Client("http://127.0.0.1:"+str(b.server.server_port))
        return root,w,c,b
    def run_case(self,f,action):
        return n.run(*f[:3],action,timeout=.1,interval=.01)
    def test_success_recover_no_second_post(self):
        f=self.fixture("ok");root,w,c,b=f
        terminal=self.run_case(f,"submit")
        self.assertEqual(terminal["outcome"],"success");self.assertEqual(b.posts,1)
        self.assertEqual(n.sha((root/"output-00.mp4").read_bytes()),n.sha(VIDEO.read_bytes()))
        self.assertGreater(self.heartbeats,0)
        self.live=False # terminal recovery is allowed after original lease expiry.
        self.assertEqual(self.run_case(f,"recover"),terminal)
        self.assertRaises(RuntimeError,self.run_case,f,"submit");self.assertEqual(b.posts,1)
        print("CONTROLLED_NATIVE success/recover: one loopback POST, historical bytes verified, no second POST")
        evidence=os.environ.get("WAR44_CONTROLLED_EVIDENCE")
        if evidence:
            dest=Path(evidence)
            for name in ("context.json","send.json","prompt.json","submission.json","history.json","terminal.json"):
                (dest/name).write_bytes((root/name).read_bytes())
    def test_lost_ack_reconcile(self):
        f=self.fixture("lost-ack")
        with self.assertRaises(Exception):self.run_case(f,"submit")
        self.assertTrue((f[0]/"send.json").exists());self.assertFalse((f[0]/"prompt.json").exists())
        self.assertEqual(self.run_case(f,"recover")["outcome"],"success");self.assertEqual(f[3].posts,1)
        print("CONTROLLED_NATIVE lost ACK: discovered exact client+graph, recovered once")
    def test_unknown_never_resends(self):
        f=self.fixture("lost-no-history")
        with self.assertRaises(Exception):self.run_case(f,"submit")
        with self.assertRaisesRegex(RuntimeError,"not uniquely resolved"):self.run_case(f,"recover")
        self.assertRaises(RuntimeError,self.run_case,f,"submit");self.assertEqual(f[3].posts,1)
        self.assertFalse((f[0]/"terminal.json").exists())
    def test_wrong_graph_rejected(self):
        f=self.fixture("foreign-graph")
        with self.assertRaises(Exception):self.run_case(f,"submit")
        with self.assertRaisesRegex(RuntimeError,"graph conflict"):self.run_case(f,"recover")
        self.assertEqual(f[3].posts,1);self.assertFalse((f[0]/"terminal.json").exists())
    def test_no_lease_no_post(self):
        f=self.fixture("ok");self.live=False
        with self.assertRaisesRegex(RuntimeError,"lease missing"):self.run_case(f,"submit")
        self.assertEqual(f[3].posts,0);self.assertFalse((f[0]/"send.json").exists())
    def test_bad_upload_no_post(self):
        f=self.fixture("bad-upload")
        with self.assertRaisesRegex(RuntimeError,"Uploaded image hash mismatch"):self.run_case(f,"submit")
        self.assertEqual(f[3].posts,0)
    def test_bad_media_no_receipt(self):
        f=self.fixture("bad-media")
        with self.assertRaisesRegex(RuntimeError,"Expected MP4"):self.run_case(f,"submit")
        self.assertEqual(f[3].posts,1);self.assertFalse((f[0]/"terminal.json").exists())
    def test_running_heartbeat(self):
        f=self.fixture("running");self.assertEqual(self.run_case(f,"submit")["outcome"],"success")
        self.assertGreaterEqual(self.heartbeats,2);self.assertEqual(f[3].posts,1)
    def test_terminal_failure(self):
        f=self.fixture("failed");r=self.run_case(f,"submit")
        self.assertEqual(r["outcome"],"failed");self.assertEqual(r["outputs"],[])
        self.assertFalse((f[0]/"output-00.mp4").exists());self.assertEqual(f[3].posts,1)

def controlled_integration(root):
    # Called only by the isolated Node integration test; never load live resource transport.
    root=root.resolve()
    assert root.parent.name.startswith("war44-native-integration-") and root.parent.parent==Path("/tmp")
    ctx,s,d,r,g=n.frozen_context(root)
    w=n.load_runner(RUNNER,n.sha(RUNNER.read_bytes()))
    beats=0
    def resource(*args):
        nonlocal beats
        if args==("occupancy","--json"):
            return {"leases":{ctx["leaseId"]:{"id":ctx["leaseId"],"owner":ctx["owner"],"resources":["gpu:0"],"expiresAt":(datetime.now(timezone.utc)+timedelta(minutes=10)).isoformat()}}}
        if args[:2]==("lease","heartbeat"):
            assert args[2]==ctx["leaseId"];beats+=1;return {}
        raise AssertionError("unexpected resource mutation")
    w.resource=resource
    b=Backend(g,d,"lost-ack");c=w.Client("http://127.0.0.1:"+str(b.server.server_port))
    try:
        try:n.run(root,w,c,"submit",timeout=1,interval=.01)
        except Exception:pass
        else:raise AssertionError("expected lost ACK")
        assert b.posts==1 and (root/"send.json").exists() and not (root/"prompt.json").exists()
        result=n.run(root,w,c,"recover",timeout=1,interval=.01)
        assert b.posts==1 and result["outcome"]=="success" and beats>=1
        print(json.dumps({"controlled":True,"loopbackPosts":b.posts,"lostAckRecovered":True,"heartbeats":beats,"actualGpu":0,"mediaSha256":result["outputs"][0]["sha256"]}))
    finally:b.close()

if __name__=="__main__":
    if len(sys.argv)==3 and sys.argv[1]=="--controlled-integration":controlled_integration(Path(sys.argv[2]))
    else:unittest.main(verbosity=2)
