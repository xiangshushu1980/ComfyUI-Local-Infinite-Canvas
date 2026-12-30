"""WAR-105 C2 H3 input and prompt freeze; executes ZERO inference.
Changes from C: calibrated stand-ins (1.62/1.76 at scene visual .45BU/m),
no limb motion in video, shortened WEAK proxy prompt. Other conditions frozen.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,subprocess,hashlib,copy,shutil
ROOT=Path("/home/sean/projects/canvas-lab")
C2=ROOT/"docs/validation/WAR-105/s6-c2-weak-proxy-20261121"
S6=ROOT/"docs/validation/WAR-105/s6-h3-handoff-20261121"
FRAMES=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c2-weak-proxy-20261121/frames")
INPUT=Path("/home/sean/projects/ComfyUI/input")
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c2-weak-proxy-20261121")
RUN=C2/"h3_run_C2"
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
blender=json.loads((C2/"blender_formal_report.json").read_text())
assert blender["status"]=="PASS" and blender["renderedFrames"]==144
assert abs(blender["audit"]["lead_woman"]["actualHeightBU"]-.729)<.0002
assert abs(blender["audit"]["follow_man"]["actualHeightBU"]-.792)<.0002
# freeze full Blender review MP4 and H3 reference video
full=OUT/"WAR105_S6_C2_Blender_144f_6s_960x540.mp4"
ref=INPUT/"WAR105_S6_C2_video1_neutral_141f_24fps.mp4"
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
<Subject 2> is the man in <Picture 2>: close cropped hair, navy overshirt, pale T-shirt. He is 1.76 m tall, the TALLER person, following BEHIND and CLOSER to the camera.
<Picture 3> shows the real outdoor courtyard with stepping stones, stone bridge, bamboo fence, shaped trees and pink flowering bushes.
<Video 1> uses anonymous identical gray geometry stand-ins. The smaller FRONT stand-in represents Subject 1 (woman); the taller BACK stand-in represents Subject 2 (man).

summary:
A single continuous 5.9-second cinematic shot. The shorter woman leads on the stepping-stone path and the taller man follows at a short steady distance, slightly to one side. Both naturally walk away from the camera as it gently advances behind them.

reference_guidance:
Use <Picture 1> and <Picture 2> for real human identity, faces and clothing; <Picture 3> for environment appearance and layout.
<Video 1> is only a WEAK BLOCKING DIAGRAM for person-to-scene size, who is farther/closer, facing direction, forward path, travel speed and gentle forward camera-follow tendency. Its figures have deliberately frozen limbs and no realistic walk animation. Completely ignore their stiff poses, mannequin shape, gray materials and any puppet-like movement. Do not copy motion literally frame by frame. Invent natural human steps, swinging arms, weight transfers and feet-ground contact appropriate to the walking pace and path.
Keep the woman (Subject 1) in front, the man (Subject 2) behind for the whole shot. Their height relationship remains physically plausible; do not shrink, stretch or resize them during the shot.

detailed_description:
[Shot 1] Daytime Japanese garden courtyard, realistic live action. Both are visible from the rear, walking away across the stepping stones, turning slightly with the path. The woman with curly dark hair and green cardigan stays ahead; the man in navy follows a little behind. Slow unhurried natural human steps, no rigid robot legs, no sliding feet, no abrupt pose or scale changes. Camera floats forward smoothly in a gentle rear follow, with freedom for natural cinematic micro-adjustments. Retain the actual stone path, arch bridge, pink flowers, bamboo fence and plants from <Picture 3>. Do not add an imaginary doorway, room, extra people, new buildings, or a cut. Do not reproduce Gaussian splat white holes, floating noise or geometry clipping visible in the proxy. No dialogue.

overall_soundscape:
Soft garden ambience and subtle natural footsteps on stone.

non_diegetic_music:
N/A"""
wf=copy.deepcopy(old)
wf["5"]["inputs"]["prompt"]=prompt
wf["19"]["inputs"]["file"]=ref.name
wf["15"]["inputs"]["filename_prefix"]="WAR-105/S6-C2/C2_neutral_1p62_1p76_seed34001"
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
  x["role"]="weak-only-person-scene-scale-facing-front-back-speed-path-camera"
 else:
  assert sha(x["path"])==x["sha256"],x["path"]
frozen={"status":"CONDITIONAL_RESEARCH_USE_PREPARED",
        "branch":"C2","task":"WAR-105-S6-H3",
        "userApproval":"2026-11-21 user expressly approved remaking C2 with a 1.62m woman proxy and 1.76m man proxy, weak size/facing/speed/path reference, one H3 test",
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
          "comparison":"C vs C2 multiple coordinated changes, not one-factor"}
unique(C2/"input_manifest.json",json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps({"status":"FROZEN","video":ref.name,"videoSHA":sha(ref),
                  "fullSHA":sha(full),"promptSHA":sha(RUN/"prompt.txt"),
                  "workflowSHA":sha(RUN/"workflow.json"),"probe":probe},ensure_ascii=False,indent=2))
