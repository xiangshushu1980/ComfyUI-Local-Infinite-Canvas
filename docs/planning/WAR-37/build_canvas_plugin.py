#!/usr/bin/env python3
"""Generate a safe read-only Canvas plugin from existing WAR-37 R2 verified projection."""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parent
text=(ROOT/"prototype-data.js").read_text()
marker="window.WAR37_DATA = "
if marker not in text:
    raise RuntimeError("Unexpected fixture")
payload=text.split(marker,1)[1].strip()
assert payload.endswith(";")
all_data=json.loads(payload[:-1])
fixture=all_data["modes"]["r2"]
shots=[{k:s.get(k) for k in ["id","title","purpose","evidence","camera","action","boundary","context"]} for s in fixture["shots"]]
if [s["id"] for s in shots] != ["Shot01","Shot02","Shot03","Shot04"]:
    raise RuntimeError("Unrecognized R2 pilot")
data={"revision":fixture["revisionId"],"sourceSha":fixture["sourceSha"],
      "scene":fixture["scene"],"approval":fixture["approvalLabel"],
      "shots":shots,"context":fixture["context"],"facts":fixture["facts"]}
src=(ROOT/"war37-canvas-plugin-template.js").read_text()
assert "/*__R2_DATA__*/" in src
output=src.replace("/*__R2_DATA__*/",json.dumps(data,ensure_ascii=False,separators=(",",":")))
(ROOT/"war37-canvas-plugin-preview.js").write_text(output)
print(json.dumps({"status":"OK","size":len(output.encode()),"shotIds":[s["id"] for s in shots]},ensure_ascii=False))
