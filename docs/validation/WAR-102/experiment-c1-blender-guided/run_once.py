#!/usr/bin/env python3
"""WAR-102 B1 Qwen 2.1 edit; single-submit, isolated evidence, never automatic retry."""
import json, pathlib, urllib.request, urllib.parse, hashlib, time, uuid, sys
root=pathlib.Path("/home/sean/projects/canvas-lab")
run=root/"docs/validation/WAR-102/experiment-c1-blender-guided"
source=root/"docs/validation/WAR-96/experiment-014-dining-props/blender_run/initial_main.png"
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
body=part("--"+boundary+"\r\nContent-Disposition: form-data; name=\"image\"; filename=\"war102_c1_blender_main.png\"\r\nContent-Type: image/png\r\n\r\n")+data+part("\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\nfalse\r\n--"+boundary+"--\r\n")
upload=json.loads(request("/upload/image",body,{"Content-Type":"multipart/form-data; boundary="+boundary}))
w=json.loads(original.read_text())
w["source"]={"class_type":"LoadImage","inputs":{"image":upload["name"]}}
w["5"]["inputs"]["images.image_1"]=["source",0]
style_source=root/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
style_data=style_source.read_bytes()
style_name="war102_c1_style_photo.png"
stylebody=part("--"+boundary+"\r\nContent-Disposition: form-data; name=\"image\"; filename=\""+style_name+"\"\r\nContent-Type: image/png\r\n\r\n")+style_data+part("\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\nfalse\r\n--"+boundary+"--\r\n")
style_upload=json.loads(request("/upload/image",stylebody,{"Content-Type":"multipart/form-data; boundary="+boundary}))
w["style"]={"class_type":"LoadImage","inputs":{"image":style_upload["name"]}}
w["5"]["inputs"]["images.image_2"]=["style",0]
prompt=("Create ONE natural, high-quality photorealistic interior photograph. "
"Use <image1> as the STRICT STRUCTURAL REFERENCE: match the camera position and perspective, wall corners, right-side open doorway, the dining table location/size, and EXACTLY FOUR separate chairs in the same positions and facing directions as <image1>: two chairs on the left side of the table and two on the right, all backs away from the tabletop, all clearly recognizable and not merged. "
"Preserve the central walkable space and unobstructed doorway. "
"Use <image2> ONLY as the MATERIAL AND STYLE REFERENCE for a believable real wooden dining table and four traditional wooden chairs, white plaster walls, warm wood flooring, realistic proportions, natural daylight and lived-in photographic surface details. "
"Use realistic white dinner plate, drinking glass, folded red napkin and fork on the table. "
"Do not copy the three-chair layout, different viewpoint or furniture placement from <image2>. "
"Keep the precise four-chair geometry and perspective from <image1>, but replace its crude grey geometry with realistic furnishings. Do not render CAD, low-poly, grey boxes, diagrams, labels or additional furniture.")

w["5"]["inputs"]["prompt"]=prompt
w["5"]["inputs"]["negative_prompt"]="three chairs, missing chair, five chairs, duplicate chair, fused chair, incorrect direction, grey 3d render, CAD, wireframe, cartoon, text, labels, second table, blocked door"
w["7"]["inputs"]["seed"]=10202001
w["9"]["inputs"]["filename_prefix"]="WAR102_C1_Blender_guided_20261120"
manifest={"case":"C1-Blender-guided","condition":"image1+text only/no mask","source":str(source),"source_sha256":sha(data),"style_sha256":sha(style_data),"style_source":str(style_source),"baseline_workflow":str(original),"model":w["1"]["inputs"],"seed":10202001,"prompt":prompt,"started_utc":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"uploaded_input":upload,"uploaded_style":style_upload}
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
