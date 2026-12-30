#!/usr/bin/env python3
"""Build opt-in WAR-37 native Shot evidence UI. Do not modify the installed plugin.

The four preview images are looked up by stable Canvas node IDs at render time;
no binary images or unrelated Canvas content is bundled into the plugin.
"""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
proto = HERE / "prototype-data.js"
raw = proto.read_text(encoding="utf8")
fixture = json.loads(raw.split("window.WAR37_DATA = ", 1)[1].strip().removesuffix(";"))["modes"]["r2"]
assert [s["id"] for s in fixture["shots"]] == ["Shot01","Shot02","Shot03","Shot04"]
assert fixture["sourceSha"] == "58c5895d5d041703fca10f56ffcb96792796953803d32c66edcb7f94b7c7318f"
assert fixture["revisionId"] == "6cbcaf51a55e4bb0a097147eb34dd3cb"
review = ROOT / "docs/validation/WAR-42/r2-four-shot-3d-v0"
result = json.loads((review/"scene-build-result.json").read_text(encoding="utf8"))
manifest = json.loads((review/"canvas-evidence-import.json").read_text(encoding="utf8"))
assert result["sceneSpecSha256"] == "c0aed2f645a6817074099f13cedcead9a56391ede93824d8f4b9c63c69395ca4"
assert manifest["sceneSpecSha256"] == result["sceneSpecSha256"]
assert manifest["sourceSha"] == fixture["sourceSha"]
assert manifest["pilotRevision"] == fixture["revisionId"]
assert len(manifest["imageNodes"]) == 4 and result["formalApproval"] is False
for node in manifest["imageNodes"]:
    assert node["candidateVerdict"] == "NOT_ACCEPTED"
    assert node["nodeId"].startswith("war42-r2-failed-preview-")
payload = {
 "revision":fixture["revisionId"], "sourceSha":fixture["sourceSha"],
 "scene":fixture["scene"], "approval":fixture["approvalLabel"],
 "shots":[{k:s.get(k) for k in ("id","title","purpose","evidence","camera","action","boundary","context")} for s in fixture["shots"]],
 "context":fixture["context"], "facts":fixture["facts"],
}
js=(HERE/"war37-canvas-plugin-template.js").read_text(encoding="utf8")
assert js.count("/*__R2_DATA__*/")==1
js=js.replace("/*__R2_DATA__*/",json.dumps(payload,ensure_ascii=False,separators=(",",":")))
def slice_replace(source,start,end,replacement):
    assert source.count(start)==1,(start,source.count(start))
    assert source.count(end)==1,(end,source.count(end))
    a=source.index(start);b=source.index(end,a)
    return source[:a]+replacement+source[b:]
helpers=(HERE/"war37-evidence-ux-helpers-v0.js").read_text(encoding="utf8")
shot=(HERE/"war37-evidence-ux-shot-v0.js").read_text(encoding="utf8")
detail=(HERE/"war37-evidence-ux-detail-v0.js").read_text(encoding="utf8")
css=(HERE/"war37-evidence-ux-style-v0.css").read_text(encoding="utf8")
js=js.replace("  const getShots=ctx=>",helpers+"\n  const getShots=ctx=>")
js=slice_replace(js,"  function Shot({ctx}){","  function Context(){",shot)
js=slice_replace(js,"  function Detail({ctx,onClose}){","  const css=[",detail)
assert js.count('  ].join("\\n");')==1
js=js.replace('  ].join("\\n");','  ].join("\\n")+"\\n"+'+json.dumps(css,ensure_ascii=False)+";")
assert js.count('version:"0.1.0"')==1
js=js.replace('version:"0.1.0"','version:"0.2.0"')
js=js.replace('name:"WAR-37 导演交互 · Canvas 原生预览"','name:"WAR-37 导演交互 · Shot 白模证据 v0"')
js=js.replace('description:"只读试点：Beat 导航、4 个 Shot 专业节点、专业详情、Story Basis；Agent 可选中真实节点。无生成/审批。"','description:"只读试点 v0.2：在原 Shot 内对照 Blender 失败候选、解释证据与建议修订；不自动发 Agent 或审批。"')
assert len(js)>len((HERE/"war37-canvas-plugin-preview-before-evidence-v0.js").read_text(encoding="utf8"))
out = HERE/"war37-canvas-plugin-evidence-v0.js"
out.write_text(js,encoding="utf8")
print("PLUGIN_BUILT",out,len(js.encode("utf8")),"sha256",hashlib.sha256(out.read_bytes()).hexdigest())
print("INPUT_PINNED",fixture["sourceSha"],fixture["revisionId"],result["sceneSpecSha256"])
