"""WAR-42: derive a provenance-tagged *pilot*, not approved, 3D SceneSpec."""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
SOURCE = ROOT / "docs/planning/WAR-37/prototype-data.js"
raw = SOURCE.read_text(encoding="utf-8")
r2 = json.loads(raw.split("window.WAR37_DATA = ", 1)[1].strip().removesuffix(";"))["modes"]["r2"]
shots = {s["id"]: s for s in r2["shots"]}
assert set(shots) == {"Shot01", "Shot02", "Shot03", "Shot04"}
assert r2["sourceSha"] == "58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f"
assert r2["revisionId"] == "6cbcaf51a55e4bb0a097147eb34dd3cb"
assert shots["Shot02"]["textSha256"] == "547f71e9cdb20bf0671890c7f0ab4c02c4c7f288fddabf4de87631d78d0553b6"
assert shots["Shot03"]["textSha256"] == "306a151a3dfc07e6cbfccd99acd998bcebe654e463a10fae48a479e9253b3163"

def requirement(id_, shot, section, anchor, test):
    text = shots[shot]["sections"][section]
    assert anchor in text, f"source changed: {shot}/{section}/{anchor}"
    return {"id": id_, "source": {"shot": shot, "section": section, "anchor": anchor},
            "criterion": test, "evidenceLevel": "R2-pilot-text"}
requirements = [
    requirement("K-stays", "Shot02", "同镜连续动作", "文件不拖带钥匙", "Key K unchanged until Shot04 pickup"),
    requirement("K-first-reveal", "Shot02", "观众首次辨认窗口", "可辨轮廓", "Shot02 T1 key silhouette potentially recognizable"),
    requirement("folder-supported", "Shot02", "同镜连续动作", "支承部分接触纸叠", "Folder rests on shifted paper stack while covering K"),
    requirement("K-recover", "Shot02", "同镜连续动作", "伸出部分逐步遮 K", "Shot02 T2 key mostly obscured"),
    requirement("lin-occlusion", "Shot02", "人物与身体位置", "躯干阻隔周到 K 的直视通道", "Zhou eye-to-K blocked by Lin proxy while camera-to-K clear"),
    requirement("zhou-ignorance", "Shot02", "周的信息窗口", "没有见过首次露出的钥匙", "Zhou no clear view during Shot02 exposed stage"),
    requirement("right-hand-cut", "Shot02", "切点与出态", "出现足以辨明方向的轻理起始运动", "Shot02 end / Shot03 start share hand trajectory and object state"),
    requirement("question-stops", "Shot03", "对白与动作顺序", "才打断林正在进行的右手轻理", "Motion continues until question, then stops"),
    requirement("left-uncover", "Shot03", "发现与第四句", "林看着钥匙", "Folder moves to Lin left hand; K remains table supported"),
    requirement("same-side", "Shot03", "画面构造", "同侧斜向双人中景", "Shot03 camera stays same side as Shot02, both actors and desk visible"),
]
# Numerical geometry is a *test hypothesis only*. Old WAR-95 eight-shot geometry
# is used solely as an initial coordinate seed, NOT as four-shot evidence.
spec = {
 "schemaVersion": "war42-pilot-3d-scene-spec-v0", "status": "draft-technical-test-not-director-approved",
 "sceneId": "war42-r2-shot02-shot03-provisional-20261118", "sourceCase": "WAR-90/WAR-37 R2 four-shot pilot",
 "source": {"file": str(SOURCE.relative_to(ROOT)), "fileSha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
            "sourceSha": r2["sourceSha"], "pilotRevision": r2["revisionId"],
            "shotTextSha256": {s: shots[s]["textSha256"] for s in ("Shot02", "Shot03")},
            "formalWar35Approval": False, "identityVerified": False},
 "requirements": requirements,
 "coordinateSystem": {"units": "meters", "x": "east", "y": "north", "z": "up"},
 "geometry": {
   "sceneRoom": {"northWallY": 0.9, "eastDoorX": 2.4, "provenance": "source scene room topology; numeric extents hypothetical"},
   "desk": {"center": [0, 0.4, 0.725], "dimensions": [2.2, 0.8, 0.05]},
   "keyK": {"center": [-0.265, 0.45, 0.755], "noTranslationThroughFrame": 67, "shape": "ring+shaft+tooth (proxy)"},
   "lin": {"xy": [0.42, -0.28], "bodyProxy": "3D capsule/ellipsoid", "postPlaceShift": [-0.12, -0.12, 0.0]},
   "zhou": {"doorXY": [2.0, -1.3], "nearDeskXY": [1.1, -0.52], "faceDirection": "toward Lin work area"},
   "shiftedStack": {"center": [-0.53, 0.45, 0.79], "dimensions": [0.38, 0.26, 0.055]},
   "paper": {"dimensions": [0.31, 0.22, 0.006]},
   "folder": {"dimensions": [0.46, 0.30, 0.014]},
 },
 "cameraCandidates": {
  "Shot02": {"location": [-2.5, -2.4, 1.7], "lookAt": [-0.31, 0.42, 0.86], "lensMm": 40,
             "meaning": "same-side external oblique elevated detail, NOT character POV"},
  "Shot03": {"location": [-2.65, -2.9, 1.85], "lookAt": [0.20, -0.05, 1.27], "lensMm": 35,
             "meaning": "same-side two-shot, faces/hands/desk key simultaneously target"},
 },
 "stages": [
  {"frame": 1, "shot": "Shot02", "name": "paper-still-covers-key"},
  {"frame": 18, "shot": "Shot02", "name": "key-first-visible"},
  {"frame": 28, "shot": "Shot02", "name": "folder-arriving"},
  {"frame": 35, "shot": "Shot02", "name": "folder-supported-and-key-covered"},
  {"frame": 40, "shot": "Shot02", "name": "right-hand-motion-at-cut"},
  {"frame": 41, "shot": "Shot03", "name": "same-motion-shot03-entry"},
  {"frame": 54, "shot": "Shot03", "name": "question-stops-motion"},
  {"frame": 61, "shot": "Shot03", "name": "folder-lift-key-visible"},
  {"frame": 67, "shot": "Shot03", "name": "found-not-taken"},
 ],
 "assumptions": [
  {"id": "A1", "status": "unapproved", "source": "WAR-95/WAR-72 old eight-shot numeric seed",
   "value": "desk 2.2×0.8m, K at (-0.265,0.45), body positions", "risk": "scene may not realize source occlusion"},
  {"id": "A2", "status": "unapproved", "source": "new WAR-42 proxy choice",
   "value": "folder/paper flat boxes, arm lines and ellipsoid torso, numeric keyframes", "risk": "cannot prove real grasp/collision/acting"},
  {"id": "A3", "status": "unapproved", "source": "new WAR-42 camera guesses",
   "value": "Shot02 40mm and Shot03 35mm with two positions", "risk": "key scale/readability and Shot03 framing may fail"},
  {"id": "A4", "status": "unapproved", "source": "new WAR-42 timing proxy",
   "value": "events at frames 1/18/28/35/40/41/54/61/67", "risk": "not seconds, natural motion or 35-40s source goal"},
 ],
 "acceptance": {"requireRealAgentBlenderMcp": True, "requireCanvasEvidence": True,
                "noH3ComfyUI": True, "noFormalReview": True, "noAutopassVisualQuality": True,
                "shotsUnderTest": ["Shot02", "Shot03"]},
}
p = HERE / "scene-spec.json"
assert not p.exists(), "immutable evidence exists, refusing overwrite"
p.write_text(json.dumps(spec, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("SCENE_SPEC", p, "sha256", hashlib.sha256(p.read_bytes()).hexdigest())
print("REQUIREMENTS", len(requirements), "ASSUMPTIONS", len(spec["assumptions"]))
