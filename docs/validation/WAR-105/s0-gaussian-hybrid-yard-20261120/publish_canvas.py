"""Publish WAR-105 S0 evidence using formal current-project Canvas Agent API.
No source PNG modified, no generation, and no modification to existing nodes.
"""
from pathlib import Path
from PIL import Image
import requests, json, base64, hashlib, io, time
P=Path(__file__).resolve().parent
PROJECT="coD6mFizSohl4Bl0sx_mm"
CFG=json.loads((Path.home()/".infinite-canvas/canvas-agent.json").read_text())
S=requests.Session()
S.headers["x-canvas-agent-token"]=CFG["token"]
def api(name,payload):
    r=S.post(CFG["url"].rstrip("/")+"/api/tools",json={"name":name,"input":payload},timeout=100)
    r.raise_for_status();d=r.json()
    if not d.get("ok"):raise RuntimeError(str(d.get("error"))[:350])
    return d["result"]
def state():
    s=api("canvas_get_state",{})
    assert s["projectId"]==PROJECT and s.get("hasCanvas"),"Wrong canvas project"
    return s
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def image_op(id,title,fn,x,y,w,h):
    path=P/fn
    im=Image.open(path).convert("RGB");im.thumbnail((1600,1250),Image.Resampling.LANCZOS)
    buff=io.BytesIO();im.save(buff,format="JPEG",quality=87,optimize=True,subsampling=0)
    preview=buff.getvalue()
    print("PIC",fn,"sourceBytes",path.stat().st_size,"previewBytes",len(preview),flush=True)
    return {"type":"add_node","id":id,"nodeType":"image","title":title,
            "x":x,"y":y,"width":w,"height":h,
            "metadata":{"status":"success","issueId":"WAR-105","stageId":"S0",
                        "content":"data:image/jpeg;base64,"+base64.b64encode(preview).decode(),
                        "mimeType":"image/jpeg","naturalWidth":im.width,"naturalHeight":im.height,
                        "sourcePath":str(path),"sourceSha256":sha(path),"previewSha256":hashlib.sha256(preview).hexdigest()}}
def note_op(id,title,text,x,y,w,h):
    return {"type":"add_node","id":id,"nodeType":"text","title":title,"x":x,"y":y,"width":w,"height":h,
            "metadata":{"content":text,"status":"success","fontSize":18,"issueId":"WAR-105","stageId":"S0"}}
ids={
 "title":"war105-s0-20261120-header",
 "baseline":"war105-s0-20261120-yard-base",
 "failed":"war105-s0-20261120-first-attempt",
 "corrected":"war105-s0-20261120-projected-foot",
 "best":"war105-s0-20261120-best-a",
 "conclusion":"war105-s0-20261120-conclusion"
}
header="""# WAR-105｜现成 3DGS 场景能否直接拍人物？

**S0 真实 Blender 5.3 实验** | 2026-11-20 | 现成庭院高斯（180 万 Gaussians）
原生高斯背景 + 简化人物 Mesh + 推定地面代理；不运行 Qwen、DA3、H3。

**观看顺序：** 左上场景原图 → 初版（含漂浮/遮挡）→ 改用摄影机像素定位石板路 → 同一人物的 A/B/C 机位对照。图片是真正 Blender EEVEE 渲染，示意人物不是生成的演员模型。
"""
conclusion="""# S0 结果与限制

## 实测
- **共存：PASS。** 同一 Blender 场景中的 GS + 人物 Mesh 实际渲染，已保存并从新进程重新打开。
- **遮挡：初步 PASS。** A 机位近/中/远人物轮廓的像素可见变化近似比为 **99.9% / 90.2% / 69.9%**（越远，树叶/植被越遮挡）。不是带 3D GT 的准确物理遮挡率。
- **最初落脚：FAIL。** 直接从局部点云高度估计的角色明显踩错、部分悬空。
- **落脚改进：有限通过。** 从原机位石板路像素选出点云前层，回到同一 Blender 坐标设置人物位置，在 A/B 的视觉接触更合理；但无地面碰撞网格、尺度未标定，**不能称真实地面/接触通过**。
- **机位：A/B 可作为静态预演候选；C 近景构图人物裁切，记录为坏机位。**

## 资产与效率
- 旧庭院源 1,801,850 splats，无重新训练。
- 12+6 张真实 Blender 5.3 试拍，两个命令进程总约 **17.6 秒**，单帧调用合计约 **11.75 秒**；不含脚本开发、人工审阅与 Canvas 发布时间。
- 最终可编辑 `.blend`：`I:\\BlenderAssets\\Incoming\\WAR105-gaussian-hybrid-yard-20261120\\WAR105_S0_projection_selected_proxy.blend`
- 权威研究报告、脚本、原始 PNG、日志、SHA：Eric `docs/validation/WAR-105/s0-gaussian-hybrid-yard-20261120/README.md`

## 下一步
优先验证 PlayCanvas `splat-transform --collision-mesh` 能否从现成高斯生成可用地面/障碍 Mesh，避免手工猜测地面；其次挑选许可明确的室内与街景素材。
**仍未验证：** 真实骨骼角色、连续动画、碰撞、正确照明阴影、Game-ready、H3 真实成片。
"""
before=state()
assert len(before["nodes"])==46 and len(before["connections"])==41,(len(before["nodes"]),len(before["connections"]))
assert not any(v in {n["id"] for n in before["nodes"]} for v in ids.values()),"Already published"
ops=[
 note_op(ids["title"],"WAR-105｜高斯场景＋角色拍摄最小验证",header,45200,-330,4500,480),
 image_op(ids["baseline"],"S0｜场景原机位（无角色）","A_base.png",45200,250,1380,800),
 image_op(ids["failed"],"S0/第一次：漂浮、遮挡、近景裁切","contact_A_B_C.jpg",46650,250,1960,810),
 image_op(ids["corrected"],"S0/第二次：将落脚点投影至石板路（A/B/C）","contact_foot_refinement.jpg",45200,1180,1500,1500),
 image_op(ids["best"],"S0/校正后：庭院 A 机位角色示意","A_path_left_GS.png",46800,1180,1420,820),
 note_op(ids["conclusion"],"WAR-105｜S0 实测结论与下一步",conclusion,48300,1180,2080,1600),
 {"type":"update_node","id":ids["title"],"patch":{"type":"markdown:doc"}},
 {"type":"update_node","id":ids["conclusion"],"patch":{"type":"markdown:doc"}},
 {"type":"connect_nodes","fromNodeId":ids["title"],"toNodeId":ids["baseline"]},
 {"type":"connect_nodes","fromNodeId":ids["baseline"],"toNodeId":ids["failed"]},
 {"type":"connect_nodes","fromNodeId":ids["failed"],"toNodeId":ids["corrected"]},
 {"type":"connect_nodes","fromNodeId":ids["corrected"],"toNodeId":ids["best"]},
 {"type":"connect_nodes","fromNodeId":ids["best"],"toNodeId":ids["conclusion"]},
 {"type":"set_viewport","viewport":{"x":-22500,"y":20,"k":0.5}},
 {"type":"select_nodes","ids":[ids["corrected"]]}
]
intent={"status":"BEFORE","project":PROJECT,"count":len(before["nodes"]),"connections":len(before["connections"]),
        "newIds":ids,"sourceSHAs":{n:sha(P/n) for n in ["A_base.png","contact_A_B_C.jpg","contact_foot_refinement.jpg","A_path_left_GS.png"]}}
(P/"canvas-intent.json").write_text(json.dumps(intent,indent=2,ensure_ascii=False))
ts=time.perf_counter()
out=api("canvas_apply_ops",{"ops":ops})
after=state()
assert len(after["nodes"])==52 and len(after["connections"])==46
node_by_id={n["id"]:n for n in after["nodes"]}
assert all(v in node_by_id for v in ids.values())
assert all(node_by_id[ids[k]]["type"]=="image" for k in ("baseline","failed","corrected","best"))
receipt={"status":"PUBLISHED_AND_READ_BACK","canvas":PROJECT,"nodes":len(after["nodes"]),
         "connections":len(after["connections"]),"viewport":after["viewport"],
         "ids":ids,"elapsedSeconds":round(time.perf_counter()-ts,3)}
(P/"canvas-receipt.json").write_text(json.dumps(receipt,indent=2,ensure_ascii=False))
print("WAR105_CANVAS_OK",json.dumps(receipt,ensure_ascii=False),flush=True)
