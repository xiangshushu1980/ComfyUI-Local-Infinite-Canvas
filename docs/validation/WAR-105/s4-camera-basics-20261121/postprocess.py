"""Postprocess WAR-105 S4 original Blender PNG frames to review MP4, preview MP4 and filmstrips."""
import json,subprocess,hashlib,time,math
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
BASE=Path(__file__).resolve().parent
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121")
SHOTS=["A_push","B_pull","C_pan","D_truck"]
def run(args):subprocess.run(args,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def sha(p):
 h=hashlib.sha256()
 with p.open("rb") as f:
  while b:=f.read(2*1024*1024):h.update(b)
 return h.hexdigest()
man={"status":"started","shotResults":{},"startedUnix":time.time(),"sourceScene":"WAR105-S0, frozen 3DGS"}
all_rows=[]
for name in SHOTS:
 path=OUT/name;frames=path/"frames";items=sorted(frames.glob("frame_*.png"))
 assert len(items)==144,(name,len(items))
 mp4=path/(name+"_6s_original_960x540.mp4")
 preview=BASE/(name+"_canvas_800x450.mp4")
 run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24","-start_number","1",
      "-i",str(frames/"frame_%04d.png"),"-c:v","libx264","-preset","medium","-crf","18",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(mp4)])
 run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(mp4),
      "-vf","scale=800:450:flags=lanczos","-c:v","libx264","-preset","medium","-crf","26",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(preview)])
 meta=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
                  "-show_entries","stream=width,height,duration,nb_frames,r_frame_rate",
                  "-of","json",str(mp4)],text=True)
 ff=json.loads(meta)["streams"][0]
 assert int(ff["nb_frames"])==144 and abs(float(ff["duration"])-6.0)<0.001,ff
 pics=[frames/f"frame_{i:04d}.png" for i in (1,72,144)]
 w,h=640,360
 img=Image.new("RGB",(w*3,h+38),"#11191d");draw=ImageDraw.Draw(img)
 for i,src in enumerate(pics):
  im=Image.open(src).convert("RGB").resize((w,h))
  x=i*w;img.paste(im,(x,38));draw.text((x+15,12),["START / 0.0s","MIDDLE / 3.0s","END / 6.0s"][i],fill="white")
 film=BASE/(name+"_filmstrip.jpg");img.save(film,quality=89,optimize=True)
 # Quick motion continuity quantification, not physical GT
 diffs=[];last=None
 for src in items:
  im=np.array(Image.open(src).convert("RGB").resize((160,90)),dtype=np.int16)
  if last is not None:diffs.append(float(np.abs(im-last).mean()))
  last=im
 blend=path/(name+"_gaussian_camera_6s.blend")
 result={"shot":name,"frames":144,"seconds":6,"fps":24,"originalMP4":{"path":str(mp4),"sha256":sha(mp4),"bytes":mp4.stat().st_size},
         "previewMP4":{"path":str(preview),"sha256":sha(preview),"bytes":preview.stat().st_size},
         "filmstrip":{"path":str(film),"sha256":sha(film)},
         "blend":{"path":str(blend),"sha256":sha(blend),"bytes":blend.stat().st_size},
         "trajectory":{"path":str(BASE/(name+"_trajectory.json")),"sha256":sha(BASE/(name+"_trajectory.json"))},
         "maxSmallPixelDiff":max(diffs),"meanSmallPixelDiff":float(np.mean(diffs)),
         "fullVideoInfo":ff}
 man["shotResults"][name]=result
 print("POST_SHOT_OK",name,"mp4bytes",mp4.stat().st_size,"previewBytes",preview.stat().st_size,"maxFrameDiff",round(max(diffs),2),flush=True)
man["status"]="PASS";man["elapsedSeconds"]=round(time.time()-man["startedUnix"],3)
(BASE/"postprocess_manifest.json").write_text(json.dumps(man,ensure_ascii=False,indent=2),encoding="utf8")
print("POST_ALL_PASS",man["elapsedSeconds"],flush=True)
