#!/usr/bin/env python3
"""WAR-102 B1 Qwen 2.1 edit; single-submit, isolated evidence, never automatic retry."""
import json, pathlib, urllib.request, urllib.parse, hashlib, time, uuid, sys
root=pathlib.Path("/home/sean/projects/canvas-lab")
run=root/"docs/validation/WAR-102/experiment-b1-011-marked"
source=root/"docs/validation/WAR-102/experiment-b1-011-text-edit/marked-target.png"
original=root/"docs/validation/WAR-96/experiment-011-living-props/run_P_96111941/workflow.json"
host="http://127.0.0.1:8188"
def sha(b):return hashlib.sha256(b).hexdigest()
def request(url,body=None,headers={}):
    return urllib.request.urlopen(urllib.request.Request(host+url,data=body,headers=headers),timeout=30).read()
def save(name,blob):
    (run/name).write_bytes(blob)
    return sha(blob)
q=json.loads(request("/queue"))
assert not q["queue_running"] and not q["queue_pending"],"Not idle"
data=source.read_bytes()
boundary="----WAR102-"+uuid.uuid4().hex
def part(s):return s.encode("utf-8")
body=part("--"+boundary+"\r\nContent-Disposition: form-data; name=\"image\"; filename=\"war102_b1_011_marked.png\"\r\nContent-Type: image/png\r\n\r\n")+data+part("\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\nfalse\r\n--"+boundary+"--\r\n")
upload=json.loads(request("/upload/image",body,{"Content-Type":"multipart/form-data; boundary="+boundary}))
w=json.loads(original.read_text())
w["source"]={"class_type":"LoadImage","inputs":{"image":upload["name"]}}
w["5"]["inputs"]["images.image_1"]=["source",0]
prompt=("Edit the region inside the red ellipse in <image1> only. Do not keep the red ellipse in the output. In this existing photorealistic living-room scene, place the same television remote control so that it is partly UNDER the magazine on the coffee table. The magazine visibly overlaps and occludes the middle portion of the remote, with just one end of the remote protruding from beneath the magazine. Keep exactly one remote and one magazine. Preserve the exact furniture layout, architecture, camera viewpoint, photorealistic style, lighting, other tabletop items and all non-target regions. Do not add text, arrows, overlays or new objects.")
w["5"]["inputs"]["prompt"]=prompt
w["5"]["inputs"]["negative_prompt"]="extra remote, duplicate magazine, remote fully on top of magazine, changed room layout, furniture moved, extra objects, text, labels, drawing, collage, blur, distortion"
w["7"]["inputs"]["seed"]=10201101
w["9"]["inputs"]["filename_prefix"]="WAR102_B1_011_marked_edit_20261120"
manifest={"case":"B1-011","condition":"image1+RGB circle/no separate mask","source":str(source),"source_sha256":sha(data),"baseline_workflow":str(original),"model":w["1"]["inputs"],"seed":10201101,"prompt":prompt,"started_utc":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"uploaded_input":upload}
save("request.json",json.dumps(manifest,indent=2,ensure_ascii=False).encode())
save("workflow.json",json.dumps(w,indent=2,ensure_ascii=False).encode())
save("before-submit.json",json.dumps({"intent":"ONE_POST_ONLY","source_sha":sha(data),"workflow_sha":sha((run/"workflow.json").read_bytes()),"at":time.time()},indent=2).encode())
print("UPLOAD",upload,"SOURCE_SHA",sha(data),flush=True)
body=json.dumps({"prompt":w,"client_id":str(uuid.uuid4())}).encode()
try:
    resp=json.loads(request("/prompt",body,{"Content-Type":"application/json"}))
except Exception as e:
    save("unresolved-submit-error.txt",str(e).encode())
    raise
save("submit-response.json",json.dumps(resp,indent=2).encode())
print("SUBMITTED",resp,flush=True)
pid=resp.get("prompt_id")
assert pid,"missing prompt id (inspect response)"
for i in range(120):
    time.sleep(5)
    history=json.loads(request("/history/"+pid))
    if pid not in history:
        if i%6==0:print("POLL",i,flush=True)
        continue
    entry=history[pid]
    save("history.json",json.dumps(entry,ensure_ascii=False,indent=2).encode())
    print("HISTORY_STATUS",entry.get("status"),flush=True)
    if entry.get("status",{}).get("status_str") not in ("success",):
        sys.exit(2)
    for nid,n in entry.get("outputs",{}).items():
        for k in ("images",):
            for j,info in enumerate(n.get(k,[])):
                params=urllib.parse.urlencode({z:info.get(z,"") for z in ("filename","subfolder","type")})
                raw=request("/view?"+params)
                filename="result-"+nid+"-"+str(j)+".png"
                digest=save(filename,raw)
                print("OUTPUT",filename,digest,len(raw),flush=True)
    print("DONE",flush=True)
    sys.exit(0)
save("unresolved-timeout.txt",b"poll timed out; reconcile before any retry")
sys.exit(3)
