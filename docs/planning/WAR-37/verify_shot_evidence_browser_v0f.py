#!/usr/bin/env python3
"""Real native Canvas browser smoke, isolated Chromium profile; no Agent or real projects.

The plugin loads directly into a new private Canvas and renders four *existing*
Blender preview JPEG data URIs as two Shot evidence review components.
"""
import base64
import hashlib
import importlib.util
import io
import json
import tempfile
import time
from pathlib import Path

from PIL import Image

ROOT=Path("/home/sean/projects/canvas-lab")
HERE=ROOT/"docs/planning/WAR-37"
EVIDENCE=ROOT/"docs/validation/WAR-42/r2-four-shot-3d-v0"
REPORT=HERE/"shot-evidence-browser-v0f.report.json"
PNG=HERE/"shot-evidence-browser-v0f.png"
assert not REPORT.exists() and not PNG.exists(), "Refuse to overwrite browser test evidence"
ORIGINAL=ROOT/"docs/planning/WAR-90/canvas-agent-smoke-20261115/smoke_canvas_agent.py"
spec=importlib.util.spec_from_file_location("war90_private_browser",str(ORIGINAL))
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
BrowserCDP=module.BrowserCDP

manifest=json.loads((EVIDENCE/"canvas-evidence-import.json").read_text())
source=manifest["sourceSha"]
revision=manifest["pilotRevision"]
scene=manifest["sceneSpecSha256"]
shots=["Shot02","Shot03"]
nodes=[]
for i,shot in enumerate(shots):
    nodes.append({
      "id":"war37-isolated-"+shot.lower(),"type":"war37-director-preview:shot",
      "title":"导演 · "+shot,"position":{"x":95+i*465,"y":190},
      "width":415,"height":425,
      "metadata":{"war37Study":"war37-director-preview","shotId":shot,
                  "sourceSha":source,"pilotRevision":revision,
                  "formalWar35Approval":False}
    })
for row in manifest["imageNodes"]:
    file=EVIDENCE/{"Shot02":{18:"shot02-key-visible.png",35:"shot02-blue-folder-covers.png"},
                   "Shot03":{41:"shot03-entry-continuous.png",61:"shot03-folder-lift-reveals.png"}}[row["shot"]][row["frame"]]
    with Image.open(file) as original:
        io_buf=io.BytesIO()
        original.convert("RGB").save(io_buf,format="JPEG",quality=82,optimize=True)
    data="data:image/jpeg;base64,"+base64.b64encode(io_buf.getvalue()).decode()
    nodes.append({
      "id":row["nodeId"],"type":"image","title":"WAR42 failed evidence "+str(row["frame"]),
      "position":{"x":1550,"y":1300+row["frame"]*6},"width":250,"height":160,
      "metadata":{"content":data,"mimeType":"image/jpeg","naturalWidth":800,"naturalHeight":450,
                  "status":"success","sourceSha":source,"pilotRevision":revision,
                  "sceneSpecSha256":scene,"shotId":row["shot"],"frame":row["frame"],
                  "originalPngSha256":row["pngSha256"],"studyOnly":True,
                  "formalApproval":False,"candidateVerdict":"NOT_ACCEPTED"}
    })
assert len(nodes)==6
steps=[]
def ck(label,passed,details=""):
    steps.append({"name":label,"passed":bool(passed),"details":details})
    print(("PASS " if passed else "FAIL ")+label,flush=True)
    if not passed:raise AssertionError(label+" "+details)

with tempfile.TemporaryDirectory(prefix="war37-evidence-browser-v0-") as tmp:
    b=BrowserCDP(tmp)
    try:
        b.launch()
        b.send("Page.navigate",{"url":"http://127.0.0.1:3000/canvas?mode=new"})
        for _ in range(95):
            ready=b.evaluate("document.readyState==='complete' && Boolean(document.querySelector('body'))")
            if ready:break
            time.sleep(.2)
        ck("Isolated Canvas loads in private Chromium",ready)
        # Do not connect this browser to the running real Agent.
        mod=b.evaluate("""(async()=>{try{
          const m=await import('/src/lib/canvas/plugin-loader.ts');
          const p=await m.installPluginFromUrl('/plugins/war37-evidence-review-v0.js');
          const s=await import('/src/stores/canvas/use-canvas-store.ts');
          await s.useCanvasStore.persist.rehydrate();
          return {ok:true, id:p.id,version:p.version,types:p.nodes.length};
        }catch(e){return {ok:false,error:String(e)}}})()""")
        ck("Real plugin installed and v0.2 enabled",mod and mod.get("ok") is True and mod.get("version")=="0.2.0",str(mod))
        script="""(async()=>{try{
          const s=await import('/src/stores/canvas/use-canvas-store.ts');
          await s.useCanvasStore.persist.rehydrate();
          const id=s.useCanvasStore.getState().importProject({
            title:"WAR37 Evidence UX isolated browser test",
            nodes:WINDOW_NODES_PLACEHOLDER, connections:[],viewport:{x:42,y:68,k:0.82}});
          return {ok:true,id,count:s.useCanvasStore.getState().openProject(id)?.nodes?.length};
        }catch(e){return {ok:false,error:String(e)}}})()"""
        script=script.replace("WINDOW_NODES_PLACEHOLDER",json.dumps(nodes,ensure_ascii=False))
        result=b.evaluate(script)
        ck("Private project holds 2 Shot + 4 evidence nodes",result and result.get("ok") is True and result.get("count")==6,str(result)[:240])
        project_id=result["id"]
        time.sleep(1.1)
        b.send("Page.navigate",{"url":"http://127.0.0.1:3000/canvas/"+project_id})
        for _ in range(115):
            count=b.evaluate("document.querySelectorAll('.w37ecompact').length")
            if count==2:break
            time.sleep(.2)
        ck("Native Canvas renders two Shot evidence cards",count==2,str(count))
        for _ in range(30):
            img=b.evaluate("""(()=>({n:document.querySelectorAll('.w37ecompact img').length,
              ready:Array.from(document.querySelectorAll('.w37ecompact img'))
              .filter(x=>x.complete && x.naturalWidth>10).length}))()""")
            if img.get("ready")==4:break
            time.sleep(.2)
        diagnostic=b.evaluate("""(()=>({
          cards:Array.from(document.querySelectorAll('.w37ecompact')).map(x=>x.textContent.slice(0,350)),
          shotNodes:Array.from(document.querySelectorAll('.w37shot')).length,
          imgNodes:document.querySelectorAll('img').length,
          imageDom:Array.from(document.querySelectorAll('.w37ecompact img')).map(x=>({src:x.src.slice(0,25),complete:x.complete,w:x.naturalWidth})),
          location:location.href
        }))()""")
        print("PREVIEW_DIAG",json.dumps(diagnostic,ensure_ascii=False)[:1800],flush=True)
        record=b.evaluate("""(async()=>{
          const s=await import('/src/stores/canvas/use-canvas-store.ts');
          const q=s.useCanvasStore.getState().projects.find(x=>x.id===location.pathname.split('/').pop());
          return {nodes:q?.nodes?.length,items:q?.nodes?.filter(n=>n.type==='image').map(n=>({
             id:n.id,frame:n.metadata.frame,shot:n.metadata.shotId,source:n.metadata.sourceSha,
             rev:n.metadata.pilotRevision,spec:n.metadata.sceneSpecSha256,
             contentLen:n.metadata.content?.length,contentStart:n.metadata.content?.slice(0,38),
             imageKey:n.metadata.storageKey, candidate:n.metadata.candidateVerdict,
             approved:n.metadata.formalApproval, png:n.metadata.originalPngSha256
          })),origin:location.origin};
        })()""")
        print("DIAG_IMAGE_STORE",json.dumps(record,ensure_ascii=False)[:3400],flush=True)

        ck("All four actual Blender previews decode in native Shot cards",
           img and img.get("n")==4 and img.get("ready")==4,str(img))
        text=b.evaluate("""(()=>Array.from(document.querySelectorAll('.w37ecompact'))
           .map(x=>x.textContent.slice(0,420)))()""")
        ck("Shot02 and Shot03 each show failure + purpose + f18/f35 or f41/f61",
           len(text)==2 and "纸叠" in text[0] and "f18" in text[0] and
           "f35" in text[0] and "f41" in text[1] and "f61" in text[1])
        click=b.evaluate("""(()=>{const btn=Array.from(document.querySelectorAll('.w37shot button'))
          .find(x=>x.textContent.includes('查看 3D 证据'));if(!btn)return false;btn.click();return true})()""")
        ck("Shot review button invokes native Canvas Panel",click)
        time.sleep(.5)
        panel=b.evaluate("""(()=>({panels:document.querySelectorAll('.w37ereview').length,
          photos:document.querySelectorAll('.w37ecompare img').length,
          diagnosis:document.body.textContent.includes('为什么不成立'),
          copyright:document.body.textContent.includes('正式 WAR-35 批准'),
          source:document.querySelectorAll('.w37esource').length,
          buttons:Array.from(document.querySelectorAll('.w37eactions button')).map(x=>x.textContent)}))()""")
        ck("Native Panel shows two images, diagnosis, evidence tier and actions",
           panel.get("panels")==1 and panel.get("photos")==2 and panel.get("diagnosis") and
           panel.get("copyright") and panel.get("source")==1 and "复制问题给 Agent" in panel.get("buttons",[]),str(panel))
        screen=b.send("Page.captureScreenshot",{"format":"png","captureBeyondViewport":False})
        pic=base64.b64decode(screen["data"])
        PNG.write_bytes(pic)
        ck("Visual screenshot saved from real browser",len(pic)>15000)
        report={"status":"PASS","testType":"isolated native Canvas browser / real WAR42 still images",
                "time":"2026-11-18","projectId":"private-temp-not-user",
                "pluginVersion":"0.2.0","checks":steps,
                "screenshotFile":PNG.name,"screenshotSha256":hashlib.sha256(pic).hexdigest(),
                "userCanvasModified":False,"agentConnected":False}
        REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
        print("REPORT",REPORT.name,"sha256",hashlib.sha256(REPORT.read_bytes()).hexdigest())
    finally:
        b.close()
