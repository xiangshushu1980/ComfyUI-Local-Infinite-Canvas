#!/usr/bin/env python3
"""WAR-102 B1 Qwen 2.1 edit; single-submit, isolated evidence, never automatic retry."""
import json, pathlib, urllib.request, urllib.parse, hashlib, time, uuid, sys
root=pathlib.Path("/home/sean/projects/canvas-lab")
run=root/"docs/validation/WAR-102/experiment-b2-012-text-edit"
source=root/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
original=root/"docs/validation/WAR-96/experiment-012-dining-props/run_P_96111942/workflow.json"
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
body=part("--"+boundary+"\r\nContent-Disposition: form-data; name=\"image\"; filename=\"war102_b2_012_source.png\"\r\nContent-Type: image/png\r\n\r\n")+data+part("\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\nfalse\r\n--"+boundary+"--\r\n")
upload=json.loads(request("/upload/image",body,{"Content-Type":"multipart/form-data; boundary="+boundary}))
w=json.loads(original.read_text())
w["source"]={"class_type":"LoadImage","inputs":{"image":upload["name"]}}
w["5"]["inputs"]["images.image_1"]=["source",0]
prompt=("Edit <image1> only: Retain this exact realistic dining room, wood table, glass, plate, red napkin, fork, walls, door, perspective and lighting, but make EXACTLY FOUR clearly visible separate dining chairs arranged naturally around the table, each facing inward toward the tabletop. There are currently only three visible chairs; add exactly one matching wooden dining chair on the FAR RIGHT side of the table, partly visible yet clearly identifiable as a fourth separate chair, placed without blocking the door, without overlapping any existing chair, with its backrest away from the table. Keep all existing chairs and their positions unchanged. Preserve furniture dimensions, tableware, camera view, material and proportions. No extra plates, no new tables, no text or marks.")

w["5"]["inputs"]["prompt"]=prompt
w["5"]["inputs"]["negative_prompt"]="three chairs, five chairs, duplicate chair in same position, chair facing away from table, changed tableware, extra objects, text, labels, collage, distortion"
w["7"]["inputs"]["seed"]=10201201
w["9"]["inputs"]["filename_prefix"]="WAR102_B2_012_text_edit_20261120"
manifest={"case":"B2-012","condition":"image1+text only/no mask","source":str(source),"source_sha256":sha(data),"baseline_workflow":str(original),"model":w["1"]["inputs"],"seed":10201201,"prompt":prompt,"started_utc":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"uploaded_input":upload}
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
