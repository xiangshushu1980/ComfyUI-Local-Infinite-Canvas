import requests,uuid,json,hashlib,zipfile,datetime,copy
from pathlib import Path
from PIL import Image
base=Path('docs/validation/WAR-186'); run=base/'r2e-run'
api='http://127.0.0.1:3000'; client='war186-review-'+uuid.uuid4().hex; pid=uuid.uuid4().hex
s=requests.Session()
def req(method,path,**kw):
 r=s.request(method,api+path,timeout=30,**kw);r.raise_for_status();return r
before=req('GET','/api/storage/projects').json()
assert not any(x['key']==pid for x in before)
plugins=req('GET','/api/plugins').json()
pano=any(x.get('enabled') and x.get('package',{}).get('infiniteCanvas',{}).get('id')=='panorama' for x in plugins)
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
nodes=[]; assets={}; uploaded=[]
def add_asset(data,mime):
 key='image:'+uuid.uuid4().hex
 assets[key]=(data,mime,hashlib.sha256(data).hexdigest());return key
def note(title,content,x,y,w=1800,h=150):
 nodes.append({'id':uuid.uuid4().hex,'type':'text','title':title,'position':{'x':x,'y':y},'width':w,'height':h,'metadata':{'content':content,'status':'success','fontSize':22,'issueId':'WAR-186','studyOnly':True}})
def image(title,path,x,y,w,viewer=False):
 p=base/path; data=p.read_bytes();im=Image.open(p);nw,nh=im.size;mime='image/jpeg' if p.suffix=='.jpg' else 'image/png';key=add_asset(data,mime)
 m={'storageKey':key,'content':'','status':'success','mediaKind':'image','naturalWidth':nw,'naturalHeight':nh,'bytes':len(data),'mimeType':mime,'sourcePath':str(p.resolve()),'sha256':assets[key][2],'issueId':'WAR-186','studyOnly':True}
 nodes.append({'id':uuid.uuid4().hex,'type':'panorama:viewer' if viewer and pano else 'image','title':title,'position':{'x':x,'y':y},'width':w,'height':round(w*nh/nw),'metadata':m})
note('WAR-186 · 360°场景编辑对照','R2e 实测：C0整图编辑改变其他方向；C1局部编辑删除第三把椅子并保持原光心。遮罩外像素完全一致；窗侧通道仍未达到要求。双击3D全景节点可交互观察（插件启用时）。以下全部为实验候选，不替换WAR-184。',0,0,1880,160)
for i,(title,path) in enumerate([('B0 · 原始室内全景','r2d-run/B0/output-9-0.png'),('C0 · 整图编辑（负对照）','r2e-run/C0/output-9-0.png'),('C1 · 局部回贴后的全景','r2e-run/C1-patched/edited-erp.png')]):
 image(title,path,i*640,200,610,True)
note('R2e · 透视编辑前后','C0耗时8.03秒，C1耗时6.02秒（已有缓存，非冷启动）。C1同一相机原图→编辑图→回贴图。新旧家具在编辑遮罩内；其他球面区域不变。',0,550,1880,125)
for i,(title,path) in enumerate([('原始透视裁图','r2e-prep/cpu-check/cutout.png'),('C1 · Qwen编辑输出','r2e-run/C1/output-9-0.png'),('C1 · 回贴再取景','r2e-run/C1-patched/edited-roundtrip.png')]):
 image(title,path,i*640,705,610)
image('多方向验证 · B0 / C0 / C1','r2e-run/multi-angle-review.jpg',0,1240,1050)
image('C1 · 编辑范围','r2e-prep/cpu-check/mask-preview.png',1090,1240,760)
note('历史实验 · R2b/R2d','以下保留原始输入、历史失败补图、A0–A3、B0/B1以及各方向取景。',0,2210,1880,95)
with zipfile.ZipFile(base/'r2e-prep/WAR-186-panorama-review-v1.zip') as z:
 old=json.loads(z.read('projects.json'))['projects'][0]; f={x['storageKey']:x for x in old['files']}
 for n0 in old['project']['nodes']:
  n=copy.deepcopy(n0);n['id']=uuid.uuid4().hex;n['position']['y']+=2330
  if n['type']=='image':
   m=n['metadata']; a=f[m['storageKey']];data=z.read(a['path']);assert hashlib.sha256(data).hexdigest()==m['sha256'];m['storageKey']=add_asset(data,a['mimeType']);m['content']='';m['mediaKind']='image'
  nodes.append(n)
doc={'id':pid,'schemaVersion':1,'title':'WAR-186 · 360°全景编辑实验审阅','createdAt':now,'updatedAt':now,'nodes':nodes,'connections':[]}
(run/'canvas-review-document.json').write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
manifest={'projectId':pid,'clientId':client,'panoramaPluginEnabled':pano,'nodeCount':len(nodes),'assets':[{ 'key':k,'sha256':v[2],'bytes':len(v[0])} for k,v in assets.items()]}
(run/'canvas-publish-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
try:
 for k,(data,mime,sha) in assets.items():
  from urllib.parse import quote
  p='/api/assets/images/'+quote(k,safe='')
  # new unique keys only; never overwrite existing assets
  r=s.get(api+p,timeout=10);assert r.status_code==404,(k,r.status_code)
  req('PUT',p,data=data,headers={'x-canvas-client-id':client,'content-type':mime});uploaded.append(k)
  got=req('GET',p).content;assert hashlib.sha256(got).hexdigest()==sha
 req('PUT','/api/storage/projects/'+pid,json={'value':doc,'clientId':client})
 rec=req('GET','/api/storage/projects/'+pid).json()
 assert rec['value']['id']==pid and len(rec['value']['nodes'])==len(nodes)
 after=req('GET','/api/storage/projects').json()
 assert any(x['key']==pid and x['value'] for x in after)
 oldafter={x['key']:x for x in after if x['key']!=pid}
 # Other browser may legitimately modify unrelated project; never modify them ourselves.
 manifest.update(status='created_and_verified',url='http://canvas.localhost/canvas/'+pid,mediaVerified=len(uploaded),oldProjectKeysPreserved=all(x['key'] in oldafter for x in before))
 (run/'canvas-publish-result.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(json.dumps({k:v for k,v in manifest.items() if k!='assets'},ensure_ascii=False))
except Exception as e:
 print('publish failed',str(e),'uploaded new keys',len(uploaded));raise
