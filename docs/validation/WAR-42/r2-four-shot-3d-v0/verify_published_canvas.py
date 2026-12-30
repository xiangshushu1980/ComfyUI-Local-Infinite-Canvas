"""Read-only verification after Canvas Agent truncated its image metadata preview."""
import hashlib
import io
import json
from pathlib import Path

import requests
from PIL import Image

HERE = Path(__file__).resolve().parent
report = json.loads((HERE / "scene-build-result.json").read_text())
spec = json.loads((HERE / "scene-spec.json").read_text())
c = json.loads((Path.home() / ".infinite-canvas/canvas-agent.json").read_text())
session = requests.Session()
session.headers["x-canvas-agent-token"] = c["token"]
url = c["url"].rstrip("/")
h = session.get(url + "/health", timeout=15).json()
assert h.get("ok") and h.get("hasCanvas") and not h.get("codexBusy")
res = session.post(url + "/api/tools", json={"name":"canvas_get_state","input":{}}, timeout=20).json()
assert res.get("ok"), str(res.get("error"))
state = res["result"]
assert state["projectId"] == "BjDW-xgNb_3E5WpH1QZj3"
assert state["connections"] == [] and len(state["nodes"]) == 12
nodes = {n["id"]: n for n in state["nodes"]}
expected = ["war37-normal-BjDW-xgN-" + x for x in ("beat","shot01","shot02","shot03","shot04","story")]
expected += ["war42-blender-link-smoke-20261118"]
assert len(expected) == 7
for key in expected[:6]:
    n = nodes[key]
    assert n["metadata"]["sourceSha"] == spec["source"]["sourceSha"]
    assert n["metadata"]["pilotRevision"] == spec["source"]["pilotRevision"]
assert nodes[expected[-1]]["metadata"]["studyOnly"] is True
items = []
for r in report["renders"]:
    sid, frame, name = r["shot"], r["frame"], r["path"]
    node_id = "war42-r2-failed-preview-" + sid.lower() + "-f" + str(frame)
    n = nodes[node_id]
    md = n["metadata"]
    assert n["type"] == "image" and md["studyOnly"] is True
    assert md["formalApproval"] is False and md["candidateVerdict"] == "NOT_ACCEPTED"
    assert md["sourceSha"] == spec["source"]["sourceSha"]
    assert md["pilotRevision"] == spec["source"]["pilotRevision"]
    assert md["sceneSpecSha256"] == report["sceneSpecSha256"]
    assert md["frame"] == frame and md["shotId"] == sid
    assert md["reportMetric"]["blockedRays"] == next(q["blockedRays"] for q in report["metrics"] if q["shot"]==sid and q["frame"]==frame)
    path = HERE / name
    png = path.read_bytes()
    assert hashlib.sha256(png).hexdigest() == md["originalPngSha256"]
    with Image.open(io.BytesIO(png)) as img:
        assert img.size == (800,450)
        b = io.BytesIO()
        img.convert("RGB").save(b,format="JPEG",quality=84,optimize=True)
        thumb = b.getvalue()
    assert len(thumb) == md["bytes"]
    # Agent returns compact prefix only. The actual rendered/browser-stored image
    # bytes are not retrievable from this endpoint; don't claim to have checked them.
    content = md.get("content","")
    assert content.startswith("data:image/jpeg;base64,")
    assert content.endswith("...") and len(content)==123
    items.append({"nodeId":node_id,"shot":sid,"frame":frame,"pngSha256":md["originalPngSha256"],
                  "jpegPreviewSha256":hashlib.sha256(thumb).hexdigest(),
                  "jpegPreviewBytes":len(thumb),"canvasReadback":"compact-metadata-prefix-only",
                  "candidateVerdict":md["candidateVerdict"]})
summary = nodes["war42-r2-provisional-review-failed-20261118"]
assert summary["type"]=="text" and summary["metadata"]["formalApproval"] is False
assert summary["metadata"]["candidateVerdict"] == "NOT_ACCEPTED"
assert all(key in nodes for key in expected)
p = HERE / "canvas-evidence-import.json"
assert not p.exists()
saved = {
  "status": "CANVAS_NATIVE_IMAGE_NODES_CREATED_AND_METADATA_VERIFIED_NOT_APPROVED",
  "projectId": state["projectId"], "nodeCountBefore": 7, "nodeCountAfter": 12,
  "originalSevenNodesPresent": True, "connectionsAfter": 0,
  "sourceSha":spec["source"]["sourceSha"],"pilotRevision":spec["source"]["pilotRevision"],
  "sceneSpecSha256":report["sceneSpecSha256"],
  "imageNodes":items,"reviewSummaryNodeId":summary["id"],
  "apiReadbackCompactsContent":True,
  "browserImagePixelDisplayIndependentlyVerified":False,
  "notes": [
    "Agent canvas_apply_ops successfully accepted four data-URI image nodes plus summary",
    "Agent canvas_get_state deliberately truncates content > 240 chars to 120+..., per canvas-agent/src/canvas/tools.ts",
    "The browser's full image data/visual display cannot be byte-verified through compactCanvasState",
    "All images are failed provisional candidate evidence; not source facts, not approved DirectorPlan",
    "No scene/approved shot modifications or CanvasConnections",
  ],
}
p.write_text(json.dumps(saved, ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("VERIFICATION_PASS",state["projectId"],len(nodes),"nodes and 0 connections")
print("IMAGE_NODES_VERIFIED",len(items))
print("COMPACT_STATE_LIMITATION_NOTED",saved["apiReadbackCompactsContent"])
print("MANIFEST",p.name,hashlib.sha256(p.read_bytes()).hexdigest())
