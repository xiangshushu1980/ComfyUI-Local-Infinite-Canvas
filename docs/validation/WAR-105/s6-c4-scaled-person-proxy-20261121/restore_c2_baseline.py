from pathlib import Path
import json,hashlib,requests
b=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-105")
source=b/"s6-c2-weak-proxy-20261121/h3_run_C2"
root=b/"s6-c4-scaled-person-proxy-20261121"
out=root/"restored_C2_active_baseline_20261121"
out.mkdir(exist_ok=True)
workflow=json.loads((source/"workflow.json").read_text())
assert workflow["19"]["inputs"]["file"]=="WAR105_S6_C2_video1_neutral_141f_24fps.mp4"
assert workflow["5"]["inputs"]["prompt"]==(source/"prompt.txt").read_text()
assert workflow["8"]["inputs"]["noise_seed"]==34001
assert workflow["5"]["inputs"]["ref_images.ref_image_2"]==["18",0]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
(out/"workflow_active.json").write_text(json.dumps(workflow,ensure_ascii=False,indent=2))
(out/"prompt_active.txt").write_text((source/"prompt.txt").read_text())
state={"status":"RESTORED_C2_BASELINE_ONLY_NO_NEW_GENERATION","activeVideoInput":workflow["19"]["inputs"]["file"],"proxy":"C2 neutral grey human-shaped proxy with limbs; no new animation added","images":[workflow[n]["inputs"]["image"] for n in ("16","17","18")],"promptSha256":sha(source/"prompt.txt"),"sourceWorkflowSha256":sha(source/"workflow.json"),"outputWorkflowSha256":sha(out/"workflow_active.json"),"existingGeneratedVideo":"/home/sean/projects/ComfyUI/output/WAR-105/S6-C2/C2_neutral_1p62_1p76_seed34001_00001_.mp4","runNewH3":False,"note":"C2 already ran; C10 experimental workflow remains frozen and untouched"}
(out/"active_baseline.json").write_text(json.dumps(state,ensure_ascii=False,indent=2))
cfg=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
s=requests.Session();s.headers["x-canvas-agent-token"]=cfg["token"];api=cfg["url"].rstrip("/")+"/api/tools"
def call(name,inp):
 r=s.post(api,json={"name":name,"input":inp},timeout=110);r.raise_for_status()
 j=r.json()
 if not j.get("ok"):raise RuntimeError(str(j.get("error")))
 return j.get("result") or {}
current=call("canvas_get_state",{})
assert current.get("projectId")=="0IUCMQLGZknVwSKr2durI" and current.get("hasCanvas") and current.get("clientId")
nid="war105-s6-restore-c2-baseline-20261121"
if nid not in {x["id"] for x in current["nodes"]}:
 node={"type":"add_node","nodeType":"text","id":nid,"title":"WAR-105｜当前恢复 C2 灰色人形代理","x":0,"y":27000,"width":1200,"height":420,"metadata":{"content":"已恢复 C2 冻结输入为当前基线：Video 1 = C2 灰色人形代理（不是 C4/C8 球头锥柱）；Picture 1、Picture 2、Picture 3 与 C2 原版相同；Prompt 也恢复 C2 原文，不含 C9 增补句。\nC2 完整视频已生成并保存，当前仅恢复配置，不重复运行 GPU。C10 历史工作流和视频保持不变。\n下一步继续以 C2 为参考，重点研究后半段路线与动作。","fontSize":19,"issueId":"WAR-105","stageId":"S6-C2-restored"}}
 call("canvas_apply_ops",{"ops":[node,{"type":"set_viewport","viewport":{"x":100,"y":26950,"k":0.48}}]})
after=call("canvas_get_state",{})
assert nid in {x["id"] for x in after["nodes"]}
receipt={"status":"PASS_READBACK","before":len(current["nodes"]),"after":len(after["nodes"]),"nodeId":nid,"restoredC2":True,"newGpuJobs":0}
(out/"canvas_receipt.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt,ensure_ascii=False))
