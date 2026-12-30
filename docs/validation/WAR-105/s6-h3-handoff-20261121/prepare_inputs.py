#!/usr/bin/env python3
"""Prepare WAR-105 S6 formal H3 reference assets, no inference.
Never overwrite frozen outputs. Character crops are lossless content selection, not inpainting.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,hashlib,subprocess,shutil
ROOT=Path("/home/sean/projects/canvas-lab")
BASE=ROOT/"docs/validation/WAR-105/s6-h3-handoff-20261121"
FRAMES=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-formal-h3-handoff-20261121/frames")
IN=Path("/home/sean/projects/ComfyUI/input")
ID="WAR105_S6_20261121"
assert FRAMES.is_dir() and IN.is_dir()
assert len(list(FRAMES.glob("frame_*.png")))==144
def hash_file(p):
 h=hashlib.sha256()
 with p.open("rb") as f:
  while b:=f.read(2<<20):h.update(b)
 return h.hexdigest()
def checked_new(path):
 if path.exists():return False
 path.parent.mkdir(parents=True,exist_ok=True);return True
def ff(*args):
 return subprocess.run(list(args),stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True,text=True).stdout
assets={}
srcs=[("picture1_woman_lead","XIA56_ref1_woman.png",(30,0,455,398)),
      ("picture2_man_follow","XIA56_ref2_man.png",(26,0,477,381))]
for key,raw,area in srcs:
 src=IN/raw;assert src.is_file()
 dest=IN/(ID+"_"+key+".png")
 if checked_new(dest):
  with Image.open(src) as im:im.convert("RGB").crop(area).save(dest,optimize=True)
 assets[key]={"path":str(dest),"inputName":dest.name,"sha256":hash_file(dest),
              "origin":str(src),"originSHA256":hash_file(src),"cropBox":area,
              "size":Image.open(dest).size,"referenceDuty":"identity-and-clothes-only"}
scene_src=BASE/"cleanplate_frame_0001.png"
scene_dst=IN/(ID+"_picture3_courtyard_cleanplate.png")
if checked_new(scene_dst):shutil.copy2(scene_src,scene_dst)
assets["picture3_courtyard_cleanplate"]={"path":str(scene_dst),"inputName":scene_dst.name,"sha256":hash_file(scene_dst),
  "origin":str(scene_src),"size":Image.open(scene_dst).size,
  "referenceDuty":"environment-and-style"}
motion_dst=IN/(ID+"_video1_B_141f_24fps_h264.mp4")
if checked_new(motion_dst):
 ff("ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24",
    "-start_number","1","-i",str(FRAMES/"frame_%04d.png"),"-frames:v","141",
    "-c:v","libx264","-preset","medium","-crf","19","-pix_fmt","yuv420p",
    "-movflags","+faststart","-an",str(motion_dst))
probe=json.loads(ff("ffprobe","-v","error","-select_streams","v:0","-show_entries",
                   "stream=width,height,r_frame_rate,nb_frames,duration",
                   "-of","json",str(motion_dst)))["streams"][0]
assert probe.get("nb_frames")=="141",probe
assets["video1_B_motion"]={"path":str(motion_dst),"inputName":motion_dst.name,"sha256":hash_file(motion_dst),
         "origin":str(FRAMES),"sourceFrames":144,"h3AlignedFrames":141,"probe":probe,
         "referenceDuty":"soft-blocking-motion-camera-only",
         "caveat":"Video duration 141/24s; last 3 of original Blender 144 frames excluded for 17n+5 alignment"}
# Independent exact full six seconds archive, separately from official 141-frame condition
full=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-formal-h3-handoff-20261121/WAR105_S6_B_FORMAL_144f_6s_960x540.mp4")
if checked_new(full):
 ff("ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24","-start_number","1",
    "-i",str(FRAMES/"frame_%04d.png"),"-frames:v","144","-c:v","libx264",
    "-preset","medium","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart","-an",str(full))
assets["formal_144f_video"]={"path":str(full),"sha256":hash_file(full),"sourceFrames":144}
# few review frames
for label,n in (("first",1),("middle",72),("last",141)):
 source=FRAMES/f"frame_{n:04d}.png"
 target=BASE/f"selected_B_{label}_{n:04d}.png"
 if checked_new(target):shutil.copy2(source,target)
 assets[label+"_frame"]={"path":str(target),"sha256":hash_file(target)}
out={"status":"ASSET_PREPARED_NO_GPU","test":"WAR105-S6-H3-A-B-C",
     "approval":{"route":"P0-P5 approved","speed":"B=0.20 BU/s approved",
                 "visualScale":"0.45 BU/m UNAPPROVED"},
     "characterSource":"XIA-56 historical refs, cropped to exclude cafe cups and hand interactions",
     "alignment":{"blenderFrameCount":144,"referenceFrameCount":141,"fps":24,"durationSeconds":141/24},
     "assets":assets,"referenceRisk":"Proxy colors/lighting and Gaussian holes remain in Video 1; potential reference leakage",
     "preflightGate":"CONDITIONAL: historical character refs cropped to remove visible cups, scene clean plate; proxy appearance leakage unproven"}
(BASE/"input_manifest.json").write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps({"status":out["status"],"videoProbe":probe,
                  "assets":{k:{"name":Path(v["path"]).name,"sha256":v["sha256"][:16]} for k,v in assets.items()}},ensure_ascii=False,indent=2))
