"""WAR-105 C4 H3 input and prompt freeze; executes ZERO inference.
Changes from C: calibrated stand-ins (1.62/1.76 at scene visual .45BU/m),
no limb motion in video, shortened WEAK proxy prompt. Other conditions frozen.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,subprocess,hashlib,copy,shutil
ROOT=Path("/home/sean/projects/canvas-lab")
C4=ROOT/"docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121"
S6=ROOT/"docs/validation/WAR-105/s6-h3-handoff-20261121"
FRAMES=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c4-scaled-person-proxy-20261121/frames")
INPUT=Path("/home/sean/projects/ComfyUI/input")
OUT=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s6-c4-scaled-person-proxy-20261121")
RUN=C4/"h3_run_C4"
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
blender=json.loads((C4/"blender_formal_report.json").read_text())
assert blender["status"]=="PASS" and blender["renderedFrames"]==144
assert abs(blender["audit"]["lead_woman"]["fullHeightAnchorBU"]-.729)<.0002
assert abs(blender["audit"]["follow_man"]["fullHeightAnchorBU"]-.792)<.0002
# freeze full Blender review MP4 and H3 reference video
full=OUT/"WAR105_S6_C4_Blender_144f_6s_960x540.mp4"
ref=INPUT/"WAR105_S6_C4_video1_scaled_person_proxy_141f_24fps.mp4"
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
prompt="subject_definitions:\n<Subject 1> the woman in <Picture 1>, 1.62 meters tall, wearing green, leads in front farther from the following camera.\n<Subject 2> the man in <Picture 2>, 1.76 meters tall, wearing navy blue, follows behind Subject 1 closer to the camera.\n<Picture 3> is the EXISTING Japanese courtyard, the authoritative garden reference. Its physical visual composition must not change.\n<Video 1> shows two full-height abstract grey standing human pawns moving through the ACTUAL courtyard, not actors' final appearances. Each pawn's exact floor-to-head-top visible height, scale against nearby garden features, foot anchor, location, orientation, movement route, separation and camera trajectory are the intended spatial reference. The small round face cue indicates forward orientation, not a costume, head accessory, or third character.\n\nsummary:\nONE continuous 5.875-second photorealistic rear tracking shot: the shorter woman in green remains in front and the taller man in navy follows, walking continuously along the original stone path in the garden. Respect the moving pawn positions and their visual heights relative to fixed garden features throughout the entire shot; do not swap leading/following roles.\n\nreference_guidance:\nUse Pictures 1 and 2 for REALISTIC complete human appearance only. Replace each grey pawn in Video 1 by exactly one correctly sized realistic human aligned with that pawn's ground contact and full standing-height envelope. Preserve projected relative person height and garden proportions as much as possible; do not copy the grey silhouette, cone shapes, spherical facial cue or any marker. Use Video 1 as weak movement, heading, camera and scale guidance rather than as a literal animation pose. Generate natural, loose alternating footsteps and arm swing from H3; their movement continues through the FINAL frame, not a freeze or idle motion. Subjects follow the pawn tracks, maintain woman-leading man-following distance and never cross or teleport. Match the real existing scene geometry from the source courtyard reference and video: do NOT create a door, gate frame, doorway, new building, new passage or added architectural structure. Do not alter existing garden path, bridge, bamboo fence, pink flowers or vegetation arrangement. Do not invent a new shot or camera move. No cut or additional people.\n\ndetailed_description:\n[Shot 1] An uninterrupted rear follow shot in the familiar Japanese garden, the woman in green walking first and the man in navy walking second. Both progress naturally and continuously following the prescribed proxies' actual spatial positions, scale and orientation. Existing stepping-stone path, curved bridge, bamboo fencing and garden plants are stable throughout. The rear camera gently follows the subjects. No additional architecture, no text, no dialogue.\n\noverall_soundscape:\nSoft ambient garden sounds and light footsteps.\n\nnon_diegetic_music:\nN/A"
wf=copy.deepcopy(old)
wf["5"]["inputs"]["prompt"]=prompt
wf["19"]["inputs"]["file"]=ref.name
wf["15"]["inputs"]["filename_prefix"]="WAR-105/S6-C4/C4_scaled_person_proxy_1p62_1p76_seed34001"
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
  x["role"]="full-height-pawn-scale-position-route-facing-weak-camera"
 else:
  assert sha(x["path"])==x["sha256"],x["path"]
frozen={"status":"CONDITIONAL_RESEARCH_USE_PREPARED",
        "branch":"C4","task":"WAR-105-S6-H3",
        "userApproval":"2026-11-21 user expressly approved remaking C4 with a 1.62m woman proxy and 1.76m man proxy, weak size/facing/speed/path reference, one H3 test",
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
          "comparison":"C vs C4 multiple coordinated changes, not one-factor"}
unique(C4/"input_manifest.json",json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps({"status":"FROZEN","video":ref.name,"videoSHA":sha(ref),
                  "fullSHA":sha(full),"promptSHA":sha(RUN/"prompt.txt"),
                  "workflowSHA":sha(RUN/"workflow.json"),"probe":probe},ensure_ascii=False,indent=2))
