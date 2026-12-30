"""Compare WAR-95 independent reopened Blender scenes; no Blender or paid services.
A technical scene-edit pass may coexist with creative/geometry failures.
"""
import json, hashlib
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
P=Path(__file__).resolve().parents[1]
R=P/"run1"
get=lambda n:json.loads((R/n).read_text(encoding="utf-8"))
b=get("baseline-audit.json");c=get("candidate-audit.json")
build=get("build-result.json");mcp=get("mcp-session.json");edit=get("mcp-patch-result.json")
spec=get("scene-spec.json")
bs=b["objectStateHashesEveryFrame"];cs=c["objectStateHashesEveryFrame"]
changed=sorted(k for k in bs if bs[k]!=cs.get(k))
scene_identity=(b["sceneId"]==c["sceneId"]==build["sceneId"]==spec["sceneId"])
input_hash=hashlib.sha256((R/"scene-spec.json").read_bytes()).hexdigest()
source_equal=(b["sourceHash"]==c["sourceHash"]==build["sourceSha256"]==input_hash)
same_shot03=(b["checks"]["recovered"]["camera:shot03"]==c["checks"]["recovered"]["camera:shot03"])
no_extra_objects=set(bs)==set(cs) and len(bs)==len(cs)==build["objectCount"]
mcp_success=(mcp["status"]=="MCP_PATCH_TOOL_RETURNED" and mcp["execute_blender_code"]["success"] and edit["status"]=="MCP_PATCH_SAVED")
s2b=b["checks"]["revealed"]["camera:shot02"];s2c=c["checks"]["revealed"]["camera:shot02"]
img_b=Image.open(R/"baseline-shot03-f40.png").convert("RGB")
img_c=Image.open(R/"candidate-shot03-f40.png").convert("RGB")
shot03_pixels_identical=ImageChops.difference(img_b,img_c).getbbox() is None
test={
 "builtFromEmptySceneAccordingToBuilderRecord":build["sceneWasNew"],
 "isolatedMcpReadAndScopedPatch":mcp_success,
 "bothReopenedAuditedCPU":b["pass"]=="INDEPENDENT_REOPEN_AND_AUDIT" and c["pass"]=="INDEPENDENT_REOPEN_AND_AUDIT" and b["render"]["device"]==c["render"]["device"]=="CPU",
 "sourceAndSceneIdentityMatch":scene_identity and source_equal,
 "sameObjectSetAndCount":no_extra_objects,
 "onlyShot02CameraStateChanged":changed==["camera:shot02"],
 "shot03NumericAuditUnchanged":same_shot03,
 "shot03PixelsUnchanged":shot03_pixels_identical,
 "keyVisibilityImproved":s2c["keyPatchClearCount"]>s2b["keyPatchClearCount"],
 "keyProjectedWidthImproved":s2c["keyBox"]["widthPx"]>s2b["keyBox"]["widthPx"],
 "recoveredKeyFullyHiddenFromShot02":c["checks"]["recovered"]["camera:shot02"]["keyPatchClearCount"]==0
}
# Two-row still preview, same frame/scale for before and after.
w,h=960,540
sheet=Image.new("RGB",(w*2,h*2+84),(24,24,24))
drawer=ImageDraw.Draw(sheet)
for col,tag in enumerate(("baseline","candidate")):
 for row,shot in enumerate(("shot02-f20","shot03-f40")):
  p=R/f"{tag}-{shot}.png"
  img=Image.open(p).convert("RGB")
  sheet.paste(img,(col*w,row*(h+42)+32))
  drawer.text((col*w+18,row*(h+42)+10),f"{tag.upper()}  /  {shot.upper()}",fill=(240,240,240))
sheet.save(R/"comparison.png")
summary={
 "task":"WAR-95","stage":"B isolated minimal run","status":"TECHNICAL_SCOPED_EDIT_PASS__CREATIVE_CAMERA_CANDIDATE_REJECT",
 "testResults":test,"changedIds":changed,"sceneObjects":len(bs),
 "cameraPatch":edit,"shot02T1":{
 "baseline":{"clearRaysOf9":s2b["keyPatchClearCount"],"keyBox":s2b["keyBox"],"linHeadInFrame":s2b["linHeadInFrame"],"zhouHeadInFrame":s2b["zhouHeadInFrame"]},
 "candidate":{"clearRaysOf9":s2c["keyPatchClearCount"],"keyBox":s2c["keyBox"],"linHeadInFrame":s2c["linHeadInFrame"],"zhouHeadInFrame":s2c["zhouHeadInFrame"]}},
 "shot02T0T1T2Clear":[
 {"frame":k,"baseline":b["checks"][k]["camera:shot02"]["keyPatchClearCount"],"candidate":c["checks"][k]["camera:shot02"]["keyPatchClearCount"]}
 for k in ("covered","revealed","recovered")],
 "shot03T2PixelsIdentical":shot03_pixels_identical,
 "warnings":[
 "MCP pool client exit reported cleanup warning; after closure port 9877 was found closed and no active pool client found, full shutdown mechanism robustness not proven",
 "Proxy character actions are not physically accurate and not validated as natural human action",
 "Shot02 candidate moves left but has fewer unobstructed rays and slightly smaller key width; do not approve it as a better shot",
 "At T2 camera Shot02 retained 1/9 clear rays; model cannot certify full key coverage from this view",
 "Current ray tests use finite samples; camera projection is not audience recognition",
 "No formal DirectorPlan candidate was created or approved",
 "No negative test invoking MCP with illegal target was conducted"]
}
(R/"comparison-result.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("WAR95_COMPARISON",summary["status"],"CHANGED",changed,"PASS_FIELDS",sum(test.values()),"/",len(test),flush=True)
print("SHOT03_IDENTICAL",shot03_pixels_identical,"SHOT02_REVEAL_RAYS",s2b["keyPatchClearCount"],s2c["keyPatchClearCount"],flush=True)
