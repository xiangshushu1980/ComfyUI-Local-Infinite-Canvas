"""Independent visual HTML smoke test. Does not touch Canvas project or Agent."""
import json,base64,time,hashlib,importlib.util,tempfile
from pathlib import Path
BASE=Path('/home/sean/projects/canvas-lab')
ROOT=BASE/'docs/validation/WAR-42/r2-four-shot-visual-run-20261118'
GEO=ROOT/'geometry-v0.2'
original=BASE/'docs/planning/WAR-90/canvas-agent-smoke-20261115/smoke_canvas_agent.py'
spec=importlib.util.spec_from_file_location('war90_browser',str(original))
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
CDP=mod.BrowserCDP
url='http://127.0.0.1:3000/study/war42-four-shot-r2-v02/director-review-final.html'
reportfile=GEO/'browser-review-smoke-final.json'
screen=GEO/'director-review-browser-shot02-final.png'
assert not reportfile.exists() and not screen.exists()
results=[]
def check(name,cond,observed=''):
    results.append({'test':name,'passed':bool(cond),'observed':str(observed)[:250]})
    print(('PASS ' if cond else 'FAIL ')+name,flush=True)
    if not cond:raise AssertionError(name+str(observed)[:150])
with tempfile.TemporaryDirectory(prefix='war42-review-browser-') as temp:
 b=CDP(temp)
 try:
  b.launch()
  b.send('Page.navigate',{'url':url})
  for i in range(90):
   ok=b.evaluate("document.readyState==='complete' && document.querySelectorAll('.frame').length===15")
   if ok:break
   time.sleep(.2)
  check('15 actual Shot frames + page loaded',ok)
  check('6 Beat navigation entries',b.evaluate("document.querySelectorAll('.beat').length") ==6)
  check('4 Shot sections',b.evaluate("document.querySelectorAll('.shot').length")==4)
  dialog=b.evaluate("(()=>({n:document.querySelectorAll('.shot .dialogue').length,txt:document.body.textContent}))()")
  check('Four Shot dialogue/action summaries are visible',
        dialog['n']==4 and '刚才还在桌上。' in dialog['txt'] and '你刚刚是不是盖住了什么？' in dialog['txt'])

  check('First frame decodes',b.evaluate("document.getElementById('player-image').complete && document.getElementById('player-image').naturalWidth===960"))
  first=b.evaluate("document.getElementById('player-marker').textContent")
  b.evaluate("document.getElementById('next').click()")
  after=b.evaluate("document.getElementById('player-marker').textContent")
  check('Sequential storyboard controls work',first!=after,str(first)+' > '+str(after))
  b.evaluate("document.getElementById('next').click()")
  mark=b.evaluate("(()=>({count:document.querySelectorAll('figure.frame .key-marker').length,player:document.querySelectorAll('.playerphoto .key-marker').length,legend:document.body.textContent.includes('黄色 K 圈')}))()")
  check('13 sourced key projection overlays + player marker',mark['count']==13 and mark['player']==1 and mark['legend'],str(mark))
  b.evaluate("Array.from(document.querySelectorAll('.player button')).find(x=>x.textContent.includes('隐藏 K 定位圈')).click()")
  check('Optional key-marker toggle works',b.evaluate("document.body.classList.contains('hide-anchors')"))
  b.evaluate("Array.from(document.querySelectorAll('.player button')).find(x=>x.textContent.includes('显示 K 定位圈')).click()")
  check('Markers can be restored',not b.evaluate("document.body.classList.contains('hide-anchors')"))

  b.evaluate("document.getElementById('Shot02').scrollIntoView()")
  time.sleep(.6)
  shot2=b.evaluate("document.querySelectorAll('#Shot02 .frame img').length")
  check('Shot02 has four chronological real frames',shot2==4,shot2)
  image=b.evaluate("(()=>{let a=Array.from(document.querySelectorAll('#Shot02 .frame img'));return {total:a.length,ready:a.filter(x=>x.complete && x.naturalWidth===960).length}})()")
  check('Shot02 stills decode',image['ready']==4,str(image))
  b.evaluate("document.querySelector('#Shot02 figure.frame').click()")
  check('Click frame opens full-size lightbox',b.evaluate("document.getElementById('lightbox').classList.contains('show')"))
  b.evaluate("document.getElementById('close-lightbox').click()")
  check('Lightbox closes',not b.evaluate("document.getElementById('lightbox').classList.contains('show')"))
  b.evaluate("document.getElementById('Shot02').scrollIntoView()")
  time.sleep(.4)
  data=b.send("Page.captureScreenshot",{"format":"png","captureBeyondViewport":False})
  screenshot=base64.b64decode(data['data'])
  screen.write_bytes(screenshot)
  check('Visual screenshot produced',len(screenshot)>10000)
  b.evaluate("document.getElementById('checks').scrollIntoView()")
  # The four comparison images use loading=lazy. Scroll each into view,
  # as a reader would, before requiring the browser to decode it.
  for i in range(4):
   b.evaluate("document.querySelectorAll('.compare img')["+str(i)+"].scrollIntoView({block:'center'})")
   for j in range(25):
    ready=b.evaluate("(()=>{let x=document.querySelectorAll('.compare img')["+str(i)+"];return x.complete && x.naturalWidth>0})()")
    if ready:break
    time.sleep(.2)
   check('Baseline comparison image '+str(i+1)+' decodes after scroll',ready)
  comp=b.evaluate("(()=>{let a=Array.from(document.querySelectorAll('.compare img'));return {all:a.length,loaded:a.filter(x=>x.complete && x.naturalWidth>0).length}})()")
  check('Old-vs-new evidence images decode',comp['all']==4 and comp['loaded']==4,str(comp))
  assert not (GEO/'approved-plan.json').exists()
  report={'status':'PASS','checks':results,'pageUrl':url,'shots':4,'beatLabels':6,'frames':15,
          'browserScreenshot':screen.name,'screenshotSha256':hashlib.sha256(screenshot).hexdigest(),
          'canvasMutation':False,'agentConnected':False,'formalApproval':False}
  reportfile.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
  print('BROWSER_REPORT',reportfile,hashlib.sha256(reportfile.read_bytes()).hexdigest(),flush=True)
 finally:b.close()
