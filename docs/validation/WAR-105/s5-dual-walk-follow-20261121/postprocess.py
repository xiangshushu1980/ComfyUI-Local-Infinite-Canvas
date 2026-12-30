"""Encode S5 three *unapproved* 6s Blender previews and gather reproducible evidence."""
import json,subprocess,hashlib,time
from pathlib import Path
from PIL import Image,ImageDraw
BASE=Path(__file__).resolve().parent
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s5-walk-follow-20261121")
SPEEDS={"slow":.16,"normal":.20,"brisk":.24}
def h(p):
 z=hashlib.sha256()
 with Path(p).open("rb") as f:
  while b:=f.read(2**20):z.update(b)
 return z.hexdigest()
def cmd(args):
 x=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 return x.stdout.decode()
receipt={"phase":"S5_SPEED_CHOICES_UNAPPROVED","date":"2026-11-21","status":"PENDING","shots":{}}
for k,speed in SPEEDS.items():
 folder=OUT/k
 frames=folder/"frames"
 count=len(list(frames.glob("frame_*.png")))
 assert count==144,(k,count)
 full=folder/("S5_"+k+"_preview_6s_640x360.mp4")
 small=BASE/("S5_"+k+"_canvas_6s_640x360.mp4")
 cmd(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24","-start_number","1",
      "-i",str(frames/"frame_%04d.png"),"-c:v","libx264","-preset","medium","-crf","20",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(full)])
 cmd(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(full),
      "-c:v","libx264","-preset","fast","-crf","28",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(small)])
 x=json.loads(cmd(["ffprobe","-v","error","-select_streams","v:0",
                   "-show_entries","stream=width,height,duration,nb_frames,r_frame_rate",
                   "-of","json",str(full)]))["streams"][0]
 assert x["nb_frames"]=="144" and abs(float(x["duration"])-6)<.002
 pic=Image.new("RGB",(3*640,360+38),"#142027")
 draw=ImageDraw.Draw(pic)
 for i,n in enumerate((1,72,144)):
  frame=Image.open(frames/f"frame_{n:04d}.png").convert("RGB")
  pic.paste(frame,(i*640,38))
  draw.text((i*640+14,12),f"{k.upper()} | frame {n:03d}",fill="white")
 contact=BASE/("S5_"+k+"_filmstrip.jpg")
 pic.save(contact,quality=88,optimize=True)
 blend=folder/("S5_"+k+"_DRAFT.blend")
 receipt["shots"][k]={"speedBUPerS":speed,"file":str(full),"bytes":full.stat().st_size,"sha256":h(full),
        "canvasVideo":str(small),"canvasBytes":small.stat().st_size,"canvasSHA":h(small),
        "editableBlend":str(blend),"blendSHA":h(blend),
        "filmstrip":str(contact),"filmstripSHA":h(contact),"frames":144,
        "resolution":[640,360],"fps":24,"seconds":6,
        "fullVideoProbe":x}
 print("POST_OK",k,"video",full.stat().st_size,"canvas",small.stat().st_size,flush=True)
receipt["sourceGS"]="C:/Users/xiang/Pictures/360/scene.ply"
receipt["sourceGSCalibration"]="UNKNOWN; visual 0.45 BU/m unapproved"
receipt["pathStatus"]="PROJECTED_FROM_GAUSSIAN_SURFACES_NOT_COLLISION_PROVEN"
receipt["approval"]="AWAITING_USER_REVIEW"
receipt["status"]="PASS_PREVIEW_NOT_H3"
(BASE/"preview_manifest.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print("ALL_POST_PASS",flush=True)
