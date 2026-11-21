#!/usr/bin/env python3
"""Postprocess the one WAR-108 run after confirmed history success; no GPU or resubmission."""
from pathlib import Path
import subprocess,json,hashlib,urllib.parse
BASE=Path(__file__).resolve().parent
OUT=json.loads((BASE/"outcome.json").read_text())
assert OUT["status"]=="SUCCESS_HISTORY"
h3=Path(OUT["video"])
assert h3.is_file()
old=Path("/home/sean/projects/ComfyUI/output/WAR-105/S6-C11/C11_white_floor_spatial_seed34001_00001_.mp4")
reference=Path("/home/sean/projects/ComfyUI/input/WAR105_S6_C11_video1_white_floor_two_landmarks_141f_24fps.mp4")
assert old.is_file() and reference.is_file()
def run(command):
    return subprocess.run(command,check=True,capture_output=True,text=True).stdout.strip()
def ffinfo(p):
    return json.loads(run(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=width,height,nb_frames,r_frame_rate,duration","-of","json",str(p)]))
run(["ffmpeg","-hide_banner","-loglevel","error","-y",
     "-i",str(reference),"-i",str(h3),
     "-filter_complex",
     "[0:v]scale=640:360,drawtext=text='BLENDER VIDEO 1':x=16:y=14:fontsize=22:fontcolor=black:box=1:boxcolor=white@0.88[a];"+
     "[1:v]scale=640:360,drawtext=text='H3 OFFICIAL SIX PART':x=16:y=14:fontsize=22:fontcolor=black:box=1:boxcolor=white@0.88[b];"+
     "[a][b]hstack=inputs=2[v]",
     "-map","[v]","-an","-r","24","-t","5.875","-c:v","libx264","-preset","veryfast","-crf","25","-pix_fmt","yuv420p","-movflags","+faststart",
     str(h3.parent/"C12_official_vs_Blender.mp4")])
run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(h3),
     "-vf","fps=1,scale=480:-2,tile=3x2","-frames:v","1",str(BASE/"h3_contact.jpg")])
run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(reference),
     "-vf","fps=1,scale=480:-2,tile=3x2","-frames:v","1",str(BASE/"blender_contact.jpg")])
run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(old),
     "-vf","fps=1,scale=480:-2,tile=3x2","-frames:v","1",str(BASE/"c11_contact.jpg")])
newname=h3.name
sub=h3.parent.relative_to(Path("/home/sean/projects/ComfyUI/output")).as_posix()
url=lambda name:"http://127.0.0.1:8188/view?"+urllib.parse.urlencode({"filename":name,"subfolder":sub,"type":"output"})
def sha(p):
 h=hashlib.sha256()
 with open(p,"rb") as f:
  for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
 return h.hexdigest()
comp=h3.parent/"C12_official_vs_Blender.mp4"
record={"h3":str(h3),"comparison":str(comp),
        "h3Url":url(newname),"comparisonUrl":url(comp.name),
        "h3VideoInfo":ffinfo(h3),"referenceVideoInfo":ffinfo(reference),
        "h3Sha256":sha(h3),"comparisonSha256":sha(comp)}
(BASE/"postprocess.json").write_text(json.dumps(record,ensure_ascii=False,indent=2))
print(json.dumps(record,ensure_ascii=False,indent=2))
