from pathlib import Path
import json,requests
P="agT7vpK6byyrnTd4jI1ps"
D=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122")
c=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text());url=c["url"].rstrip("/")
headers={"x-canvas-agent-token":c["token"]}
targets=[x for x in requests.get(url+"/api/canvases",headers=headers,timeout=10).json()["canvases"] if x["projectId"]==P]
assert len(targets)==1
target=targets[0]
def call(n,i):
 r=requests.post(url+"/api/tools",headers=headers,json={"name":n,"input":i,"target":target},timeout=90)
 r.raise_for_status();j=r.json();assert j["ok"],j.get("error");return j["result"]
def state():
 s=call("canvas_get_state",{})
 assert s.get("projectId")==P and s.get("clientId")==target["clientId"]
 return s
before=state();old={x["id"] for x in before["nodes"]}
assert "war116-p5-sevenframes" in old
node={"type":"add_node","id":"war116-p6-follow-constraint","nodeType":"text","title":"P6 · 原生约束 Follow + 141 帧 Bake","x":0,"y":7260,"width":1930,"height":310,
"metadata":{"content":"【实际运行】Blender5.3 Studio11：创建可动画的 Follow Target Empty；相机添加原生 CHILD_OF（保持目标相对运动）+ TRACK_TO（持续看向目标）约束。采样141帧并烘焙为原生 Camera 位置/旋转关键帧；再次 --factory-startup 未启用 AutoCam/Add Camera Rigs 环境下打开，对 Live 约束与 Baked 相机逐帧比较：141/141 位置误差0。原始数据与脚本：docs/validation/WAR-116/p0-free-camera-20261122/p2-camera-motion-20261122/build_follow_constraint.py。注意：这是机制测试，真实跟拍构图/避障/全片渲染及 live Blender MCP Operator 还未验证。","fontSize":21,"issueId":"WAR-116","stageId":"WAR116-P6-20261122"}}
if node["id"] not in old:call("canvas_apply_ops",{"ops":[node]})
after=state();ids={x["id"] for x in after["nodes"]}
assert old.issubset(ids) and node["id"] in ids
receipt={"status":"PASS","target":target,"before":len(old),"after":len(ids),"nodeId":node["id"]}
(D/"canvas_p6_publish_receipt.json").write_text(json.dumps(receipt,indent=2,ensure_ascii=False))
print("P6_PUBLISH_PASS",receipt)
