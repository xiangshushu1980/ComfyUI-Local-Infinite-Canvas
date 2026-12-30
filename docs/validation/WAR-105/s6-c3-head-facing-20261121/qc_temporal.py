"""H3 S6-C2 temporal QC and comparison: extracts actual SaveVideo only, 12 timestamps."""
from pathlib import Path
import json,subprocess,hashlib
from PIL import Image,ImageDraw
BASE=Path(__file__).resolve().parent
OLD=BASE.parent/"s6-c2-weak-proxy-20261121"
TIMES=[.12,.56,1.04,1.52,2.00,2.48,2.96,3.44,3.92,4.40,4.88,5.50]
def sha(p):
 return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(run,rep):
 data=json.loads((run/"postprocess_receipt.json").read_text())
 assert data["status"]=="H3_GENERATED_ASSETS_VERIFIED"
 assert sha(data["original"])==data["originalSHA256"]
 video=Path(data["original"])
 imgs=[]
 for i,t in enumerate(TIMES):
  out=BASE/(rep+"_frame_"+str(i).zfill(2)+".jpg")
  if not out.exists():
   subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-ss",str(t),"-i",str(video),
                   "-frames:v","1","-q:v","3",str(out)],check=True)
  imgs.append(Image.open(out).convert("RGB").resize((480,270),Image.Resampling.LANCZOS))
 output=Image.new("RGB",(480*4,300*3),"#1b2128")
 dr=ImageDraw.Draw(output)
 for i,(t,im) in enumerate(zip(TIMES,imgs)):
  x=(i%4)*480;y=(i//4)*300
  output.paste(im,(x,y+30))
  dr.text((x+13,y+10),rep+"  t="+format(t,".2f")+"s",fill="white")
 out=BASE/(rep+"_12frame_temporal.jpg")
 output.save(out,quality=88,optimize=True)
 return {"path":str(out),"sha256":sha(out),"timestampsSeconds":TIMES,
         "h3OriginSha256":data["originalSHA256"]}
receipts={"oldC":extract(OLD/"h3_run_C2","C2"),"newC2":extract(BASE/"h3_run_C3","C3")}
(BASE/"temporal_qc_receipt.json").write_text(json.dumps(receipts,ensure_ascii=False,indent=2))
print("TEMPORAL_QC_12FRAMES_EACH_PASS",json.dumps({k:v["sha256"] for k,v in receipts.items()},ensure_ascii=False))
