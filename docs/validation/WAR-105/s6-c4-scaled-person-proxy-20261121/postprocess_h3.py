"""Archive successfully completed H3 output, evidence and Canvas-friendly preview; no inference."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,subprocess,shutil,hashlib,sys
ROOT=Path("/home/sean/projects/canvas-lab")
BASE=ROOT/"docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121"
ARCH=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c4-scaled-person-proxy-20261121/H3_results")
ARCH.mkdir(exist_ok=True)
def hash_file(p):
 h=hashlib.sha256()
 with p.open("rb") as f:
  while chunk:=f.read(4<<20):h.update(chunk)
 return h.hexdigest()
def run(args):
 p=subprocess.run(args,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 return p.stdout
for variant in sys.argv[1:] or ["C4"]:
 folder=BASE/("h3_run_"+variant)
 outcome_file=folder/"outcome.json"
 if not outcome_file.exists():
  print("SKIP_NO_OUTCOME",variant);continue
 out=json.loads(outcome_file.read_text())
 if out.get("status")!="SUCCESS_HISTORY":
  print("SKIP_NOT_SUCCESS",variant,str(out.get("status")));continue
 items=[z for z in out["outputs"] if z["node"]=="15" and z["name"].lower().endswith((".mp4",".webm"))]
 if not items:
  print("SKIP_NO_MP4",variant,out);continue
 src=Path(items[0]["path"]);assert src.exists()
 per=ARCH/variant;per.mkdir(exist_ok=True)
 dst=per/("WAR105_S6_H3_"+variant+"_SaveVideo_output"+src.suffix)
 if not dst.exists():shutil.copy2(src,dst)
 assert hash_file(dst)==hash_file(src)
 probe=json.loads(run(["ffprobe","-v","error","-select_streams","v:0",
    "-show_entries","stream=codec_name,width,height,duration,nb_frames,r_frame_rate",
    "-of","json",str(dst)]))["streams"][0]
 canvas=BASE/("S6_H3_"+variant+"_SaveVideo_canvas.mp4")
 if not canvas.exists():
  run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(dst),
      "-an","-vf","scale=800:-2","-c:v","libx264","-preset","veryfast",
      "-crf","30","-pix_fmt","yuv420p","-movflags","+faststart",str(canvas)])
 # Only capture 3 exact time positions in real generated video
 dur=float(probe.get("duration") or 5.875)
 pics=[]
 for i,t in enumerate((min(.2,dur*.1),dur*.5,max(.2,dur-.3))):
  img=folder/f"SaveVideo_frame_{i}.jpg"
  if not img.exists():run(["ffmpeg","-hide_banner","-loglevel","error","-y","-ss",str(t),"-i",str(dst),
     "-frames:v","1","-q:v","3",str(img)])
  pics.append(img)
 montage=Image.new("RGB",(3*640,360+32),"#131c24")
 draw=ImageDraw.Draw(montage)
 for i,p in enumerate(pics):
  img=Image.open(p).convert("RGB").resize((640,360),Image.Resampling.LANCZOS)
  montage.paste(img,(i*640,32))
  draw.text((i*640+12,9),f"H3 {variant}  |  "+["start","middle","end"][i],fill="white")
 film=BASE/("S6_H3_"+variant+"_SaveVideo_filmstrip.jpg")
 montage.save(film,quality=88,optimize=True)
 meta={"status":"H3_GENERATED_ASSETS_VERIFIED","branch":variant,
   "original":str(dst),"originalSHA256":hash_file(dst),"source":str(src),
   "probe":probe,"canvasPreview":str(canvas),"canvasSHA256":hash_file(canvas),
   "filmstrip":str(film),"filmstripSHA256":hash_file(film),
   "judgment":"MACHINE_ENCODING_ONLY; VISUAL_QUALITY_REQUIRES_REVIEW"}
 (folder/"postprocess_receipt.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2))
 print("OUTPUT_ARCHIVED",variant,json.dumps({"probe":probe,"canvasBytes":canvas.stat().st_size},ensure_ascii=False),flush=True)
