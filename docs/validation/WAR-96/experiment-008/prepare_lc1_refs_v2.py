#!/usr/bin/env python3
"""008-LC1 candidate Qwen reference diagrams: layout anchors, not furniture appearance.
CPU-only; normalized placements are hypotheses, not recovered depth/meters. Do not overwrite.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import math,json,time,datetime,hashlib
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'layout-control-lc1-v2'
assert not OUT.exists(),'LC1 already exists; inspect, never overwrite'
OUT.mkdir()
start=datetime.datetime.now(datetime.timezone.utc).isoformat();t0=time.perf_counter_ns()
req=json.loads((ROOT/'request-frozen.json').read_text())
scene=req['scene'];W=1024;H=576;S=2
def rgba(c,a=255):return tuple(c)+(a,)
def pix(v):return int(round(v*S))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pack(im,f):
 p=OUT/f
 assert not p.exists();im.save(p,optimize=True);return {'path':str(p.relative_to(ROOT)),'sha256':sha(p),'bytes':p.stat().st_size,'width':W,'height':H}
# A very sparse spatial anchor image with gentle colors. No furniture icons.
im=Image.new('RGB',(W*S,H*S),(250,251,251));d=ImageDraw.Draw(im)
wall=(104,119,126);muted=(152,162,166);table=(158,177,177);chairs=(102,128,140);route=(212,225,222)
# Room frame chosen from normalized topology, not photometric data.
cx,cy=505,289
scale=97
def xy(x,y):return (pix(cx+x*scale),pix(cy-y*scale))
def line(a,b,c=wall,w=4):d.line([xy(*a),xy(*b)],fill=c,width=pix(w),joint='curve')
def ellipse(pos,r,c,width=3,fill=None):
 x,y=xy(*pos);rr=pix(r*scale)
 d.ellipse((x-rr,y-rr,x+rr,y+rr),outline=c,width=pix(width),fill=fill)
def arrow(a,b,color=(113,135,144),w=3):
 line(a,b,color,w)
 x1,y1=a;x2,y2=b
 dx,dy=x2-x1,y2-y1
 norm=math.hypot(dx,dy);ux,uy=dx/norm,dy/norm
 vx,vy=-uy,ux
 h=.12
 for sign in (-1,1):
  p=(x2-h*ux+sign*h*.45*vx,y2-h*uy+sign*h*.45*vy)
  line(p,b,color,3)
# Do not draw walls as objects; wall segments and a single east gap.
wx,wy=2.75,2.1
for a,b in [((-wx,-wy),(-wx,wy)),((-wx,wy),(wx,wy)),((-wx,-wy),(wx,-wy)),
            ((wx,wy),(wx,-.38)),((wx,-1.32),(wx,-wy))]:
 line(a,b,wall,5)
# Door = location marker and swing tick, not a door design.
line((wx,-.38),(wx+.16,-.38),(111,154,145),3)
line((wx,-1.32),(wx+.16,-1.32),(111,154,145),3)
# Soft circulation band inside right wall. Does not prescribe a hallway.
d.line([xy(1.98,-1.65),xy(2.24,-1.10),xy(2.24,-.52),xy(2.14,.1)],
       fill=(221,233,228),width=pix(22),joint='curve')
# A broad target table zone, not a table contour or shape.
tx,ty=xy(0,0);tw,td=pix(1.3*scale),pix(.63*scale)

# Dashed functional occupancy bounds, NOT the footprint of a modeled table.
for aa,bb in [((tx-tw,ty-td),(tx+tw,ty-td)),((tx+tw,ty-td),(tx+tw,ty+td)),((tx+tw,ty+td),(tx-tw,ty+td)),((tx-tw,ty+td),(tx-tw,ty-td))]:
 vx,vy=bb[0]-aa[0],bb[1]-aa[1]
 for i in range(11):
  x1=aa[0]+vx*i/11;y1=aa[1]+vy*i/11
  x2=aa[0]+vx*(i+.57)/11;y2=aa[1]+vy*(i+.57)/11
  d.line([(int(x1),int(y1)),(int(x2),int(y2))],fill=(172,193,187),width=pix(3))
# Deliberately dotted-zone effect: no furniture geometry, no table legs.
for t in range(9):
 theta=2*math.pi*t/9
 r=.04
 ellipse((.17*math.cos(theta),.13*math.sin(theta)),r,(193,207,201),2)
# Seat centers represented only as hollow anchors, NOT chairs or silhouettes.
dirs={'chair_w':(.28,0),'chair_e':(-.28,0),'chair_n':(0,-.28),'chair_s':(0,.28)}
anchors={}
for ch in scene['chairs']:
 x,y,_=ch['center'];anchors[ch['id']]=[x,y]
 ellipse((x,y),.20,chairs,4,fill=(250,251,251))
 dx,dy=dirs[ch['id']]
 arrow((x,y),(x+dx,y+dy),chairs,3)
# Camera indicator SW with a wedge pointing into scene; can be ignored by Qwen.
camera=(-2.05,-1.65)
ellipse(camera,.075,(154,170,175),3,fill=(154,170,175))
d.line([xy(*camera),xy(-1.64,-1.28)],fill=(172,188,189),width=pix(3))
# North cue through subtle arrow only, no text to bleed into Qwen image.
arrow((-2.32,1.25),(-2.32,1.62),(177,183,186),2)
im=im.resize((W,H),Image.Resampling.LANCZOS)
top=pack(im,'C-anchor-only-topdown.png')
# D adds ONE guide only: spatial view scaffold with 2D anchor marks in perspective.
im=Image.new('RGB',(W*S,H*S),(250,251,251));d=ImageDraw.Draw(im)
eye=np.array([-4.6,-6.4,3.0]);target=np.array([0.,0.,1.05])
fw=target-eye;fw/=np.linalg.norm(fw)
right=np.cross(fw,np.array([0.,0.,1.]));right/=np.linalg.norm(right)
up=np.cross(right,fw)
focal=640
def project(p):
 v=np.array(p)-eye;z=float(np.dot(v,fw))
 return (pix(W/2+focal*np.dot(v,right)/z),pix(H/2-focal*np.dot(v,up)/z))
def pl(points,c,width=3):
 d.line([project(p) for p in points],fill=c,width=pix(width),joint='curve')
def circle3(p,rad=9,c=(118,148,152),width=3):
 x,y=project(p);r=pix(rad);d.ellipse((x-r,y-r,x+r,y+r),outline=c,width=pix(width))
# Structural line only: north/east wall seams; no furniture contours.
g=(174,188,190)
pl([(-wx,wy,0),(wx,wy,0),(wx,wy,2.8)],g,3)
pl([(-wx,wy,2.8),(wx,wy,2.8),(wx,-wy,2.8)],(201,209,209),2)
pl([(wx,-wy,0),(wx,wy,0)],(191,205,205),3)
# One east wall doorway opening, topology only.
for q in [[(wx,-1.32,0),(wx,-1.32,2.05)],
          [(wx,-.38,0),(wx,-.38,2.05)],
          [(wx,-1.32,2.05),(wx,-.38,2.05)]]:
 pl(q,(125,165,158),3)
# Table occupancy only indicated as low opacity dashed perimeter on the floor,
# not a box, top face, render or table silhouette.
p4=[(-1.28,-.63,.02),(1.28,-.63,.02),(1.28,.63,.02),(-1.28,.63,.02)]
for a,b in zip(p4,p4[1:]+p4[:1]):
 aa=np.array(a);bb=np.array(b)
 for i in range(6):
  e1=tuple(aa+(bb-aa)*i/6);e2=tuple(aa+(bb-aa)*(i+.53)/6)
  pl([e1,e2],(170,195,185),3)
# Free-floating anchor dots near floor, no chair boxes or fixed chair size.
for ch in scene['chairs']:
 x,y,_=ch['center'];circle3((x,y,.07),8,(118,150,160),3)
# Camera/region guide not in image; prompt determines photorealistic viewpoint.
im=im.resize((W,H),Image.Resampling.LANCZOS)
view=pack(im,'D-minimal-view-scaffold.png')
end=datetime.datetime.now(datetime.timezone.utc).isoformat()
manifest={
 'identity':'008-LC1-v2',
 'purpose':'Only constrain room boundary topology, east door, table zone, four seat anchors, walkable east access, rough camera; Qwen controls shape/material/visual style/realistic proportions.',
 'inputSceneSha256':sha(ROOT/'request-frozen.json'),
 'images':[top,view],
 'roles':{'C':['C-anchor-only-topdown.png'],'D':['C-anchor-only-topdown.png','D-minimal-view-scaffold.png']},
 'locked':'one room, east door, table central region, 4 functional chair anchors around, circulation intent, no people',
 'soft':'furniture footprint dimensions; room metric measurements; exact table/seat placement and camera projection',
 'unlocked':'furniture shape/color/material, architectural style, detailed proportions, decoration, lights, realistic photography',
 'props':'red mug and pen controlled by frozen TEXT only; deliberately omitted from images to avoid small object silhouettes',
 'noTextLabels':True,
 'notMeasuredGeometry':True,
 'notGeneratedByQwen':True,
 'modelRunsThisStage':0,'usesGpu':False,
 'startedAtUtc':start,'endedAtUtc':end,'wallDurationMs':round((time.perf_counter_ns()-t0)/1e6)
}
p=OUT/'reference-manifest.json';p.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
guide=OUT/'reference-control-spec.md'
guide.write_text('''# 008-LC1 · Qwen 参考图控制尺度候选

## 控制原则
**只控制拓扑、功能锚点、通道意图，不控制家具外形和视觉风格。**

| 控制层 | 参考图表达 | Qwen 的自由度 |
| --- | --- | --- |
| 强约束 | 东侧单门、中央一桌、四椅围绕、进门通道 | 不能颠倒功能关系 |
| 弱约束 | 房间形状、桌区和椅子锚点的位置 | 可调整精确形状、间距、比例 |
| 不约束 | 桌腿、椅背、款式、家具外观、装修、色彩、灯光 | 自行设计 |
| 文字专管 | 唯一红杯、唯一笔、无人 | 不画在布局图里 |

**C** 输入：一张俯视功能锚点图，不含具体家具轮廓。
**D** 输入：同一张 C 图 + 一张稀疏透视视角关系图，避免白模风格继承。

图中区域轮廓只是容许区域，不是精确家具尺寸；位置来自冻结的假设场景而非真实 DA3 测量。
绘图为 CPU 程序输出，尚未拿去跑 Qwen；不能根据图本身宣称约束一定生效。

## 重要的实验设计提醒
008 原始 A/B 提示词包含 2.35m 长桌、木/金属材质等具体词汇。
如 C/D 复用原提示词可以隔离“参考图类型”变量，但仍会受原提示词限制；
如要研究“完全释放材质与比例”应另开提示词变量，不能与 A/B 直接比较归因。
''',encoding='utf-8')
with (ROOT/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':8,'stageId':'LC1_reference_design_v2','event':'cpu_spatial_reference_design','attemptNo':1,'startedAtUtc':start,'endedAtUtc':end,'wallDurationMs':manifest['wallDurationMs'],'status':'PASS_CPU_ONLY','inputPathsWithSha256':[{'path':'request-frozen.json','sha256':sha(ROOT/'request-frozen.json')}],'outputPathsWithSha256':top and [top,view],'toolOrModel':'Python Pillow 2D reference guide','gpuInferenceMs':None,'agentThinkingMs':None,'notes':'No Qwen generation; references for review only'},ensure_ascii=False)+'\n')
print('LC1_REFERENCES_READY',json.dumps(manifest,ensure_ascii=False))
