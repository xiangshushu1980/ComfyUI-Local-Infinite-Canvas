"""Publish four *failed candidate* Blender previews to the WAR-37 R2 study Canvas.

One guarded native Canvas Agent operation, no generation and no formal approval.
Image data URLs are small JPEG study thumbnails, not production image assets.
"""
from pathlib import Path
import base64
import hashlib
import io
import json

import requests
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE / "scene-build-result.json"
SPEC = HERE / "scene-spec.json"
assert OUT.is_file() and SPEC.is_file()
report = json.loads(OUT.read_text())
spec = json.loads(SPEC.read_text())
assert report["status"] == "white_model_generated-provisional-NOT_approved"
assert report["sceneSpecSha256"] == hashlib.sha256(SPEC.read_bytes()).hexdigest()
assert spec["source"]["sourceSha"] == report["sourceSha"]
assert report["formalApproval"] is False and report["studyOnly"] is True
assert len(report["renders"]) == 4 and len(report["metrics"]) == 4
assert all(metric["blockedRays"] > 0 for metric in report["metrics"])

CONFIG = json.loads((Path.home() / ".infinite-canvas/canvas-agent.json").read_text())
SESSION = requests.Session()
SESSION.headers["x-canvas-agent-token"] = CONFIG["token"]
URL = CONFIG["url"].rstrip("/")

def call(name, input):
    response = SESSION.post(
        URL + "/api/tools", json={"name": name, "input": input}, timeout=45,
    )
    response.raise_for_status()
    result = response.json()
    if not result.get("ok"):
        raise RuntimeError(name + " failed " + str(result.get("error"))[:250])
    return result["result"]

health = SESSION.get(URL + "/health", timeout=10).json()
assert health.get("ok") and health.get("hasCanvas") and not health.get("codexBusy")
state = call("canvas_get_state", {})
PROJECT = "BjDW-xgNb_3E5WpH1QZj3"
assert state["projectId"] == PROJECT and state.get("clientId")
assert len(state["nodes"]) == 7 and state["connections"] == []
original = {n["id"]: n for n in state["nodes"]}
expected_ids = ["war37-normal-BjDW-xgN-" + suffix for suffix in
                ("beat", "shot01", "shot02", "shot03", "shot04", "story")]
source_sha = spec["source"]["sourceSha"]
pilot_revision = spec["source"]["pilotRevision"]
for id_ in expected_ids:
    assert original[id_]["metadata"]["sourceSha"] == source_sha
    assert original[id_]["metadata"]["pilotRevision"] == pilot_revision
assert original["war37-normal-BjDW-xgN-shot02"]["metadata"]["shotId"] == "Shot02"
assert original["war37-normal-BjDW-xgN-shot03"]["metadata"]["shotId"] == "Shot03"
assert original["war42-blender-link-smoke-20261118"]["metadata"]["studyOnly"] is True

names = [
    ("shot02-key-visible.png", "Shot02·首次显露｜未通过", "Shot02", 18, 390, 895),
    ("shot02-blue-folder-covers.png", "Shot02·蓝夹遮挡｜未通过", "Shot02", 35, 945, 895),
    ("shot03-entry-continuous.png", "Shot03·跨切入态｜待验证", "Shot03", 41, 390, 1260),
    ("shot03-folder-lift-reveals.png", "Shot03·揭夹显露｜未通过", "Shot03", 61, 945, 1260),
]
ops = []
manifest = []
for filename, title, shot_id, frame, x, y in names:
    path = HERE / filename
    assert path.is_file() and path.stat().st_size > 10000
    with Image.open(path) as img:
        assert img.size == (800, 450)
        im = img.convert("RGB")
        out = io.BytesIO()
        im.save(out, format="JPEG", quality=84, optimize=True)
        data = out.getvalue()
    assert len(data) < 100_000
    data_url = "data:image/jpeg;base64," + base64.b64encode(data).decode("ascii")
    id_ = "war42-r2-failed-preview-" + shot_id.lower() + "-f" + str(frame)
    assert id_ not in original
    original_png_sha = hashlib.sha256(path.read_bytes()).hexdigest()
    metric = next(m for m in report["metrics"] if m["shot"] == shot_id and m["frame"] == frame)
    metadata = {
        "content": data_url, "status": "success", "mimeType": "image/jpeg",
        "naturalWidth": 800, "naturalHeight": 450, "bytes": len(data),
        "war42Study": "r2-shot02-shot03-provisional-failed",
        "studyOnly": True, "formalApproval": False, "candidateVerdict": "NOT_ACCEPTED",
        "shotId": shot_id, "frame": frame,
        "sourceSha": source_sha, "pilotRevision": pilot_revision,
        "sceneSpecSha256": report["sceneSpecSha256"],
        "originalPngSha256": original_png_sha,
        "originalPngPath": "docs/validation/WAR-42/r2-four-shot-3d-v0/" + filename,
        "reportMetric": {"blockedRays": metric["blockedRays"], "rays": metric["rays"],
                         "blockers": metric["hits"], "keyProjectedWidthPx": metric["keyProjectedWidthPx"]},
    }
    ops.append({"type": "add_node", "id": id_, "nodeType": "image",
                "title": title, "position": {"x": x, "y": y},
                "width": 490, "height": 296, "metadata": metadata})
    manifest.append({"id": id_, "filename": filename, "shot": shot_id, "frame": frame,
                     "pngSha256": original_png_sha, "previewJpegSha256": hashlib.sha256(data).hexdigest(),
                     "previewBytes": len(data)})

summary_id = "war42-r2-provisional-review-failed-20261118"
assert summary_id not in original
summary = (
    "WAR-42 · R2 四镜 3D 白模第一版｜NOT ACCEPTED\n"
    "本页四张图片来自真实 Canvas Agent 调用 Blender MCP 生成的技术代理（非正式影片画面）。\n"
    "Shot02 T1 首露：纸叠挡 K，12 条射线中 8 条受阻。"
    " T2 蓝夹覆盖：仍为 8/12、主要挡物仍是纸叠——未证明蓝夹重遮因果。\n"
    "Shot02 人物主体过大、桌面阅读区域不足。"
    " Shot03 双人有入框，但 K 和动作阅读不足，右手跨切连续性只有离散姿态、未验证。\n"
    "此候选仅供与 Agent 讨论及局部镜头/Blocking 修订，不可点击或视为 DirectorPlan 正式批准；"
    "不得自动传播修改至已批准 Shot。"
)
ops.append({"type": "add_node", "id": summary_id, "nodeType": "text",
            "title": "WAR-42 · 白模审阅｜未通过",
            "position": {"x": 1540, "y": 900}, "width": 450, "height": 360,
            "metadata": {"content": summary, "status": "success", "studyOnly": True,
                         "war42Study": "r2-shot02-shot03-provisional-failed",
                         "formalApproval": False, "candidateVerdict": "NOT_ACCEPTED",
                         "sourceSha": source_sha, "pilotRevision": pilot_revision,
                         "sceneSpecSha256": report["sceneSpecSha256"]}})
assert len(ops) == 5
result = call("canvas_apply_ops", {"ops": ops})
new = call("canvas_get_state", {})
assert new["projectId"] == PROJECT and new["clientId"] == state["clientId"]
nodes = {n["id"]: n for n in new["nodes"]}
assert len(nodes) == 12 and new["connections"] == []
assert all(n in nodes for n in original)
for k in original:
    assert nodes[k]["type"] == original[k]["type"]
    assert nodes[k]["title"] == original[k]["title"]
    # Existing nodes were not touched by the Canvas op.
    assert nodes[k]["metadata"] == original[k]["metadata"], "existing node mutated: " + k
for item in manifest:
    got = nodes[item["id"]]
    assert got["type"] == "image"
    # The Canvas Agent state API intentionally compacts metadata.content to
    # the first 120 characters + '...' (tools.ts compactNode); this is NOT the
    # persisted browser image bytes. Verify the compact prefix and study fields,
    # and keep local JPEG SHA as provenance, without claiming returned bytes equal.
    got_content = got["metadata"]["content"]
    assert got_content.startswith("data:image/jpeg;base64,") and got_content.endswith("...")
    assert len(got_content) == 123
    assert got["metadata"]["originalPngSha256"] == item["pngSha256"]
    assert got["metadata"]["candidateVerdict"] == "NOT_ACCEPTED"
assert nodes[summary_id]["metadata"]["formalApproval"] is False
manifest_record = {
    "task": "WAR-42", "status": "CANVAS_IMAGE_EVIDENCE_IMPORTED_NOT_APPROVED",
    "projectId": PROJECT, "originalNodeCount": 7, "newNodeCount": 12,
    "originalNodeIdsAndMetadataPreserved": True, "connectionCount": 0,
    "sourceSha": source_sha, "pilotRevision": pilot_revision,
    "sceneSpecSha256": report["sceneSpecSha256"],
    "images": manifest, "reviewSummaryNodeId": summary_id,
    "limitations": [
        "Failed provisional four-shot blocking; not an approved DirectorPlan",
        "Only still frames; no continuous motion evidence or viewer readability study",
        "Images embedded as study-size JPEGs in Canvas, original PNGs remain Eric-local",
        "No H3, ComfyUI, or generation API invoked",
    ],
}
manifest_path = HERE / "canvas-evidence-import.json"
assert not manifest_path.exists(), "Refusing to overwrite evidence"
manifest_path.write_text(json.dumps(manifest_record, ensure_ascii=False, indent=2) + "\n")
print("CANVAS_EVIDENCE_IMPORTED", len(manifest), "image nodes plus 1 diagnosis")
print("PROJECT", PROJECT, "NODES", len(nodes), "CONNECTIONS", len(new["connections"]))
print("MANIFEST_SHA256", hashlib.sha256(manifest_path.read_bytes()).hexdigest())
print("ORIGINAL7_PRESERVED", True)
