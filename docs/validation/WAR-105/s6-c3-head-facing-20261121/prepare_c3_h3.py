"""WAR-105 C3 H3 input and prompt freeze; executes ZERO inference.
Changes from C: calibrated stand-ins (1.62/1.76 at scene visual .45BU/m),
no limb motion in video, shortened WEAK proxy prompt. Other conditions frozen.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,subprocess,hashlib,copy,shutil
ROOT=Path("/home/sean/projects/canvas-lab")
C3=ROOT/"docs/validation/WAR-105/s6-c3-head-facing-20261121"
S6=ROOT/"docs/validation/WAR-105/s6-h3-handoff-20261121"
FRAMES=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c3-head-facing-20261121/frames")
INPUT=Path("/home/sean/projects/ComfyUI/input")
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c3-head-facing-20261121")
RUN=C3/"h3_run_C3"
RUN.mkdir(exist_ok=True)
def sha(p):
 z=hashlib.sha256()
 with Path(p).open("rb") as f:
  while b:=f.read(2<<20):z.update(b)
 return z.hexdigest()
def cmd(args):
 p=subprocess.run(args,capture_output=True,text=True,check=True)
 return p.stdout
def unique(path,bytes_or_text):
 if path.exists():raise FileExistsError("Do not overwrite frozen asset "+str(path))
 if isinstance(bytes_or_text,bytes):path.write_bytes(bytes_or_text)
 else:path.write_text(bytes_or_text,encoding="utf8")
assert len(list(FRAMES.glob("frame_*.png")))==144
blender=json.loads((C3/"blender_formal_report.json").read_text())
assert blender["status"]=="PASS" and blender["renderedFrames"]==144
assert abs(blender["audit"]["lead_woman"]["fullHeightAnchorBU"]-.729)<.0002
assert abs(blender["audit"]["follow_man"]["fullHeightAnchorBU"]-.792)<.0002
# freeze full Blender review MP4 and H3 reference video
full=OUT/"WAR105_S6_C3_Blender_144f_6s_960x540.mp4"
ref=INPUT/"WAR105_S6_C3_video1_head_facing_141f_24fps.mp4"
if not full.exists():
 cmd(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24",
      "-start_number","1","-i",str(FRAMES/"frame_%04d.png"),"-frames:v","144",
      "-c:v","libx264","-preset","medium","-crf","20",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(full)])
if not ref.exists():
 cmd(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","24",
      "-start_number","1","-i",str(FRAMES/"frame_%04d.png"),"-frames:v","141",
      "-c:v","libx264","-preset","medium","-crf","19",
      "-pix_fmt","yuv420p","-movflags","+faststart","-an",str(ref)])
probe=json.loads(cmd(["ffprobe","-v","error","-select_streams","v:0",
     "-show_entries","stream=width,height,nb_frames,duration,r_frame_rate",
     "-of","json",str(ref)]))["streams"][0]
assert probe["nb_frames"]=="141" and abs(float(probe["duration"])-141/24)<.01,probe
# Read prior frozen C workflow, inputs and seed, only swap Video 1 and Prompt
old=json.loads((S6/"h3_run_C/workflow.json").read_text())
oldinput=json.loads((S6/"input_manifest.json").read_text())
assert old["5"]["inputs"]["length"]==141 and old["8"]["inputs"]["noise_seed"]==34001
assert old["5"]["inputs"]["ref_videos.ref_video_0"]==["20",0]
assert old["19"]["class_type"]=="LoadVideo"
prompt="""subject_definitions:
<Subject 1> is the woman in <Picture 1>: short curly dark hair, green cardigan, muted purple top. She is 1.62 m tall, the SHORTER person, walking IN FRONT and FARTHER from the camera.
<Subject 2> is the man in <Picture 2>: close cropped hair, navy overshirt, pale T-shirt. He is 1.76 m tall, the TALLER person, walking BEHIND and CLOSER to the camera.
<Picture 3> is the actual courtyard environment with stepping-stone path, bridge, bamboo fencing, greenery and pink flowers.
<Video 1> is an abstract motion-position diagram: each moving neutral head marker and facing wedge stands for ONE person at their respective head-height location. The leading marker is Subject 1, the following marker is Subject 2. The markers are NOT physical heads or people.

summary:
One uninterrupted 5.875-second photorealistic rear-following shot. The shorter woman continues to lead, the taller man continues to follow, both steadily WALK FORWARD along the stepping-stone path throughout the ENTIRE clip, including the final seconds. Their relative positions must not swap, overlap unnaturally or jump ahead.

reference_guidance:
Use Picture 1 and Picture 2 ONLY for the identities and full realistic human appearances. Use Picture 3 for the true courtyard structure and appearance. Use Video 1 to follow the TWO MOVING POSITION TRACKS, heading, relative head positions, distance, walking pace and gradual rearward camera follow as faithfully as possible. The video markers are intentionally ONLY a head-location indicator and facing direction; DO NOT create floating heads, spheres, arrows or puppets. Do not infer a frozen body, locked feet or in-place standing from this diagram. Invent relaxed, fluent natural walking with continuous alternating steps, natural weight shifts, arm swings and contact with the path. Motion must remain visible and progressive from start through the LAST frame: neither actor may stop or freeze in the second half. Do not replace the marked path with a newly imagined walking route in order to make the gait natural. Avoid abrupt teleporting, backwards walking, clipping, body crossings, sudden changes in scale or disappearing limbs.

detailed_description:
[Shot 1] Daylight outdoor Japanese garden courtyard, continuous cinematic shot from behind two people moving away across existing stepping stones. The woman in green, with short curly hair, stays in front and the man in navy stays a short steady distance behind and slightly offset. They walk continuously and naturally with human footfalls, unconstrained arms and fluid balance while remaining faithful to the forward path and turning direction shown by Video 1. The camera gently follows forward without a cut. Maintain the stone path, bridge, bamboo fence, flowering bushes, garden vegetation and their arrangement from Picture 3. No invented doors, buildings, interior, third person, Gaussian white holes or splat debris. No dialogue.

overall_soundscape:
Quiet garden environment with subtle footsteps.

non_diegetic_music:
N/A"""
wf=copy.deepcopy(old)
wf["5"]["inputs"]["prompt"]=prompt
wf["19"]["inputs"]["file"]=ref.name
wf["15"]["inputs"]["filename_prefix"]="WAR-105/S6-C3/C3_head_facing_1p62_1p76_seed34001"
assert wf["5"]["inputs"]["ref_images.ref_image_0"]==["16",0]
assert wf["5"]["inputs"]["ref_images.ref_image_1"]==["17",0]
assert wf["5"]["inputs"]["ref_images.ref_image_2"]==["18",0]
assert wf["5"]["inputs"]["ref_videos.ref_video_0"]==["20",0]
assert wf["8"]["inputs"]["noise_seed"]==34001
assert wf["10"]["inputs"]["steps"]==8
p=RUN/"prompt.txt";unique(p,prompt)
p=RUN/"workflow.json";unique(p,json.dumps(wf,ensure_ascii=False,indent=2))
reference=copy.deepcopy(json.loads((S6/"h3_run_C/preflight.json").read_text())["reference"])
for x in reference:
 if "video" in x["path"]:
  x["path"]=str(ref)
  x["sha256"]=sha(ref)
  x["role"]="head-track-and-facing-continuous-natural-walk-weak-camera"
 else:
  assert sha(x["path"])==x["sha256"],x["path"]
frozen={"status":"CONDITIONAL_RESEARCH_USE_PREPARED",
        "branch":"C3","task":"WAR-105-S6-H3",
        "userApproval":"2026-11-21 user expressly approved remaking C3 with a 1.62m woman proxy and 1.76m man proxy, weak size/facing/speed/path reference, one H3 test",
        "source":"S6 C generated and reviewed; frozen inputs unchanged except proxy-motion video and shortened role prompt",
        "changeBundle":"JOINT intervention: proxy geometry heights + neutral appearance + no limb keyframe + simplified weak-video prompt. Cannot isolate individual cause.",
        "scale":"1.62m/1.76m assigned user heights at candidate visual 0.45BU/m; physical meter calibration NOT CONFIRMED",
        "refRisk":"Video includes GS capture white holes; model may still copy stand-in silhouette or confuse leads. Historical portraits originally seated; cropped to exclude cups.",
        "model":"minimax_h3_ref2va_pruned_int8_convrot.safetensors",
        "textEncoder":"qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors",
        "lora":"minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors",
        "settings":{"seed":34001,"steps":8,"sampler":"res_multistep","scheduler":"simple","fps":24,"frames":141,"width":1024,"height":576},
        "reference":reference,
        "characterMap":{"Subject 1":"shorter leading woman 1.62m from Picture 1","Subject 2":"taller following man 1.76m from Picture 2"},
        "sceneMap":"Picture 3 clean courtyard, no humans",
        "referenceVideo":True,"noAddGuide":True,"noFirstLastFrame":True,"speaker":"none",
        "workflowSha256":sha(RUN/"workflow.json"),"promptSha256":sha(RUN/"prompt.txt"),
        "parentCWorkflowSha256":sha(S6/"h3_run_C/workflow.json"),
        "notYetSubmitted":True}
unique(RUN/"preflight.json",json.dumps(frozen,ensure_ascii=False,indent=2))
manifest={"status":"FROZEN_INPUTS_NO_GPU","videoReference":{"path":str(ref),"sha256":sha(ref),"probe":probe},
          "fullPreview":{"path":str(full),"sha256":sha(full)},"femaleHeightM":1.62,"maleHeightM":1.76,
          "femaleHeightBU":.729,"maleHeightBU":.792,
          "refImageIdentitiesPreserved":True,"sceneRefPreserved":True,
          "comparison":"C vs C3 multiple coordinated changes, not one-factor"}
unique(C3/"input_manifest.json",json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps({"status":"FROZEN","video":ref.name,"videoSHA":sha(ref),
                  "fullSHA":sha(full),"promptSHA":sha(RUN/"prompt.txt"),
                  "workflowSHA":sha(RUN/"workflow.json"),"probe":probe},ensure_ascii=False,indent=2))
