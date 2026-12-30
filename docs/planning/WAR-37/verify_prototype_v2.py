#!/usr/bin/env python3
"""WAR-37 v2 Chromium/CDP isolated smoke. No Canvas APIs, no network requests by page."""
import json, os, shutil, socket, subprocess, tempfile, time, urllib.request
from pathlib import Path
from websocket import create_connection

ROOT=Path(__file__).resolve().parent
HTML=(ROOT / "shot-panel-prototype-v2.html").resolve()
CANDIDATES=[
 os.environ.get("CHROME_HEADLESS_SHELL", ""),
 "/home/sean/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell"
]
BINARY=next((x for x in CANDIDATES if x and Path(x).is_file()),None)
RESULT=ROOT / "prototype-v2-smoke.report.json"
checks=[]
def check(name, cond):
    item={"name":name,"passed":bool(cond)}
    checks.append(item)
    print(("PASS " if cond else "FAIL ")+name)
    if not cond: raise AssertionError(name)
def port():
    s=socket.socket();s.bind(("127.0.0.1",0));v=s.getsockname()[1];s.close();return v
def main():
    if not BINARY: raise RuntimeError("Cached Chrome Headless Shell not installed")
    temp=Path(tempfile.mkdtemp(prefix="war37-v2-cdp-"))
    bindport=port()
    cmd=[BINARY,"--headless","--disable-gpu","--no-sandbox","--disable-dev-shm-usage",
         "--remote-allow-origins=*","--remote-debugging-port="+str(bindport),
         "--user-data-dir="+str(temp),"about:blank"]
    proc=subprocess.Popen(cmd,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    ws=None
    try:
        pages=None
        for i in range(100):
            try:
                pages=json.load(urllib.request.urlopen("http://127.0.0.1:"+str(bindport)+"/json/list",timeout=.5))
                if pages: break
            except Exception: pass
            time.sleep(.075)
        if not pages: raise RuntimeError("CDP did not start")
        page=next(p for p in pages if p["type"]=="page")
        ws=create_connection(page["webSocketDebuggerUrl"],timeout=5)
        seq=[0]
        def call(method,params=None):
            seq[0]+=1
            i=seq[0];ws.send(json.dumps({"id":i,"method":method,"params":params or {}}))
            while True:
                item=json.loads(ws.recv())
                if item.get("id")==i:
                    if "error" in item: raise RuntimeError(str(item["error"]))
                    return item.get("result",{})
        def js(code):
            raw=call("Runtime.evaluate",{"expression":code,"returnByValue":True,"awaitPromise":True})
            if "exceptionDetails" in raw: raise RuntimeError(str(raw["exceptionDetails"]))
            return raw.get("result",{}).get("value")
        call("Page.enable")
        call("Page.navigate",{"url":HTML.as_uri()})
        for i in range(100):
            if js("typeof window.WAR37_V2_TEST")=="object":break
            time.sleep(.075)
        check("actual Chromium page loaded v2 and JS API",js("typeof window.WAR37_V2_TEST")=="object")
        check("initial four Shot cards and three provisional Beats",js("document.querySelectorAll('.shotTile').length===4 && document.querySelectorAll('.beat').length===3"))
        check("default selected R2 Shot02",js("WAR37_V2_TEST.getSelection()")=="Shot02")
        check("R2 Beat groups are display only, 2+1+1",js("WAR37_V2_TEST.getBeats().map(x=>x.shots.length).join(',')")=="2,1,1")
        js("document.getElementById('card-Shot04').click()")
        check("shot card selection synchronizes detail",js("WAR37_V2_TEST.getSelection()==='Shot04' && document.getElementById('rightContent').textContent.includes('Shot04')"))
        js("document.getElementById('focus02').click()")
        check("Agent focus Shot02 and right detail",js("WAR37_V2_TEST.getSelection()==='Shot02' && document.getElementById('rightContent').textContent.includes('Shot02') && document.getElementById('focusLog').textContent.includes('定位成功')"))
        js("document.getElementById('focus03').click()")
        check("Agent focus Shot03",js("WAR37_V2_TEST.getSelection()==='Shot03'"))
        js("document.getElementById('badRev').click()")
        check("expired revision rejects without changing selection",js("WAR37_V2_TEST.getSelection()==='Shot03' && document.getElementById('focusLog').textContent.includes('planRevision 已过期')"))
        js("document.getElementById('toggleBinding').click();document.getElementById('focus02').click()")
        check("stale node binding rejects without selecting incorrect Shot",js("WAR37_V2_TEST.getSelection()==='Shot03' && document.getElementById('focusLog').textContent.includes('绑定陈旧')"))
        js("document.getElementById('toggleBinding').click()")
        check("different project rejected",js("!WAR37_V2_TEST.focusShot(Object.assign(WAR37_V2_TEST.makeRef('Shot02'),{projectKey:'OTHER'})) && WAR37_V2_TEST.getSelection()==='Shot03'"))
        check("wrong source SHA rejected",js("!WAR37_V2_TEST.focusShot(Object.assign(WAR37_V2_TEST.makeRef('Shot02'),{sourceSHA:'bad-sha'})) && WAR37_V2_TEST.getSelection()==='Shot03'"))
        check("unknown Shot rejected",js("!WAR37_V2_TEST.focusShot(WAR37_V2_TEST.makeRef('Shot99')) && WAR37_V2_TEST.getSelection()==='Shot03'"))
        js("document.getElementById('openContext').click()")
        check("Story Basis drawer opens with entities",js("document.getElementById('drawer').hidden===false && document.getElementById('contextContent').textContent.includes('唯一银钥匙')"))
        js("document.getElementById('closeContext').click()")
        check("Story Basis closes",js("document.getElementById('drawer').hidden===true"))
        js("document.getElementById('reviewTab').click()")
        check("Review is not a fake formal approval UI",js("document.getElementById('rightContent').textContent.includes('不提供正式批准按钮') && !Array.from(document.querySelectorAll('#rightContent button')).some(x=>x.textContent==='正式批准')"))
        js("Array.from(document.querySelectorAll('#rightContent button')).find(x=>x.textContent==='No-change').click()")
        check("No-change does not claim new revision",js("document.getElementById('reviewMessage').textContent.includes('不生成新 revision')"))
        js("document.getElementById('sourceTab').click()")
        check("source/identity visibly marks demo node mapping",js("document.getElementById('rightContent').textContent.includes('demo-node:Shot03 (mock)')"))
        check("does not contain real media or preview iframe",js("document.querySelectorAll('video,audio,iframe').length===0"))
    finally:
        if ws: ws.close()
        proc.terminate()
        try: proc.wait(timeout=4)
        except subprocess.TimeoutExpired: proc.kill()
        shutil.rmtree(temp,ignore_errors=True)
if __name__=="__main__":
    status="PASS"
    try: main()
    except Exception as exc:
        status="FAIL"
        checks.append({"name":"test exception","passed":False,"detail":str(exc)})
        print("ERROR",type(exc).__name__,str(exc))
    report={"task":"WAR-37","scope":"v2 actual Chromium local file, offline and isolated","status":status,
            "passed":sum(c["passed"] for c in checks),"total":len(checks),
            "html":"shot-panel-prototype-v2.html","checks":checks,
            "note":"No real Canvas Agent, WAR-35 Gate, localStorage, Playwright account or media tested"}
    RESULT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"status":status,"passed":report["passed"],"total":report["total"]},ensure_ascii=False))
    raise SystemExit(0 if status=="PASS" else 1)
