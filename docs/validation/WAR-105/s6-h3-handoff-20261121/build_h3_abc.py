"""Build isolated, reproducible H3 A/B/C ref vs prompt experiments; NO submission."""
from pathlib import Path
import json,copy,hashlib
ROOT=Path("/home/sean/projects/canvas-lab")
BASE=ROOT/"docs/validation/WAR-105/s6-h3-handoff-20261121"
manifest=json.loads((BASE/"input_manifest.json").read_text())
source=ROOT/"docs/validation/XIA-56-pure-beat-p0/run-chase/workflow.json"
original=json.loads(source.read_text())
assert original["5"]["class_type"]=="MiniMaxH3ReferenceToVideo"
assert original["6"]["inputs"]["lora_name"]=="minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors"
assets=manifest["assets"]
core="""subject_definitions:
<Subject 1> is the woman in <Picture 1> with short curly dark hair, green cardigan, and muted purple top. She leads the walk. <Subject 2> is the man in <Picture 2> with close cropped dark hair and navy overshirt over a light T-shirt. He follows behind her. <Picture 3> is the daytime Japanese stone-path courtyard and defines the environment only.

summary:
[one continuous shot] Two adults move steadily forward one behind the other along the stepping stones in the garden. The woman leads and the man follows a little behind, offset to one side. The camera slowly advances behind them, with both staying visible. No dialogue, no cut.

retention_analysis:
<Subject 1> (in [Shot 1]): preserve face, hair, outfit from <Picture 1>, not the seated pose or cafe props.
<Subject 2> (in [Shot 1]): preserve face, hair, outfit from <Picture 2>, not the seated pose or indoor cafe.
<Picture 3>: preserve the courtyard's recognizable bridge, bamboo fence, stepping stones, pink flowers, shrubs and soft daytime light; do not include reference-image humans or cafe furniture.

detailed_description:
[Shot 1] One continuous naturalistic cinematic outdoor shot, about 5.9 seconds. The woman in the green cardigan walks on the irregular stone path ahead of the man in his navy overshirt. The man remains behind at a consistent short distance, slightly to one side so both are visually distinct. Walk at an unhurried believable pace, taking several small steps forward; natural balanced weight shifts and arms. The camera stays behind and moves gradually forward along the path, keeping both people in frame at approximately the same visual scale with a gentle cinematic follow. The path continues into the bamboo-lined garden. Keep the scene spatially coherent from beginning to end; do not add new subjects, a dog, coffee cup, buildings or a sudden cut. No talking.

overall_soundscape:
Quiet outdoor garden ambience, soft footsteps on stone and rustling bamboo. No dialogue.

non_diegetic_music:
N/A"""
motion_note="""
motion_reference:
<Video 1> is a loose visual reference for the two actors' front-back order, walking direction, relative spacing, approximate human scale, pacing and gentle forward-following camera tendency. Follow its overall blocking, not the low-poly actor designs. Keep natural photographic motion."""
strict_note="""
reference_role_separation:
<Picture 1> = ONLY the leading woman's identity, hair and clothing. <Picture 2> = ONLY the following man's identity and clothing. <Picture 3> = courtyard style and background geometry. <Video 1> = approximate BLOCKING, pace, depth relationship, walking path, camera-follow tendency ONLY. Use the Video 1 figures as moving placeholders, never as final costumes, face, color or body shape. Any gray or cartoon-like proxy parts must become believable living humans in the picture-reference outfits. Do not reproduce blank white gaps, floating Gaussian noise, splat holes, incomplete roof or strange clipping from the previsualized video; treat them as capture artifacts, not real architecture. Restore plausible garden continuation, but preserve the distinctive stone path, bamboo fence, bridge and flowering bushes. Camera following is SOFT, not literal frame-by-frame tracking; allow a natural handheld-stabilized feel. The front woman is always from <Picture 1>, the following man is always from <Picture 2>; their order cannot swap. Do not copy seated cafe posture or cups from the historical reference photos."""
def sha(path):
 return hashlib.sha256(Path(path).read_bytes()).hexdigest()
for name in ("A","B","C"):
 directory=BASE/("h3_run_"+name)
 directory.mkdir(parents=True,exist_ok=True)
 wf=copy.deepcopy(original)
 wf["5"]["inputs"]["length"]=141
 wf["5"]["inputs"]["width"]=1024
 wf["5"]["inputs"]["height"]=576
 prompt=core
 if name=="B":prompt+="\n\n"+motion_note
 if name=="C":prompt+="\n\n"+motion_note+"\n\n"+strict_note
 wf["5"]["inputs"]["prompt"]=prompt
 wf["15"]["inputs"]["filename_prefix"]=f"WAR-105/S6/{name}_20261121_seed34001"
 wf["16"]["inputs"]["image"]=assets["picture1_woman_lead"]["inputName"]
 wf["17"]["inputs"]["image"]=assets["picture2_man_follow"]["inputName"]
 wf["18"]={"class_type":"LoadImage","inputs":{"image":assets["picture3_courtyard_cleanplate"]["inputName"]}}
 wf["5"]["inputs"]["ref_images.ref_image_2"]=["18",0]
 if name!="A":
  wf["19"]={"class_type":"LoadVideo","inputs":{"file":assets["video1_B_motion"]["inputName"]}}
  wf["20"]={"class_type":"GetVideoComponents","inputs":{"video":["19",0]}}
  wf["5"]["inputs"]["ref_videos.ref_video_0"]=["20",0]
 else:
  assert "ref_videos.ref_video_0" not in wf["5"]["inputs"]
 frozen=directory/"workflow.json"
 if frozen.exists():
  assert json.loads(frozen.read_text())==wf,"Immutable workflow changed"
 else:frozen.write_text(json.dumps(wf,ensure_ascii=False,indent=2))
 (directory/"prompt.txt").write_text(prompt)
 used=[assets[k] for k in ("picture1_woman_lead","picture2_man_follow","picture3_courtyard_cleanplate")]
 if name!="A":used.append(assets["video1_B_motion"])
 inputrecords=[{"path":o["path"],"sha256":o["sha256"],"role":o["referenceDuty"]} for o in used]
 preflight={
  "status":"CONDITIONAL_RESEARCH_USE_PREPARED",
  "conditionReason":"Video is a moving proxy/GS capture with white holes and mismatch to human clothing; explore leakage, not assert independent reference semantics.",
  "userApproval":"2026-11-21 user explicitly authorized this H3 A/B/C comparative test with ref separation and weak video motion.",
  "branch":name,
  "task":"WAR-105-S6-H3",
  "model":"minimax_h3_ref2va_pruned_int8_convrot.safetensors",
  "textEncoder":"qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors",
  "lora":"minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors",
  "settings":{"seed":34001,"steps":8,"sampler":"res_multistep","scheduler":"simple","fps":24,"frames":141,"width":1024,"height":576},
  "reference":inputrecords,
  "characterMap":{"Subject 1":"woman leader Picture 1, green cardigan","Subject 2":"man following Picture 2, navy shirt"},
  "sceneMap":"Picture 3 clean courtyard, no humans",
  "referenceVideo":name!="A",
  "noAddGuide":True,
  "noFirstLastFrame":True,
  "speaker":"none",
  "workflowSha256":sha(frozen),
  "promptSha256":sha(directory/"prompt.txt"),
  "sourceWorkflow":str(source),"sourceWorkflowSHA":sha(source),
  "notYetSubmitted":True,
  "risk":"Historical portrait faces show indoor setting and seated upper-body pose; cropped to exclude coffee cup and most hands; mismatch with walking remains possible. Weak role control cannot guarantee isolation."
 }
 (directory/"preflight.json").write_text(json.dumps(preflight,ensure_ascii=False,indent=2))
 print("PREPARED",name,"nodes",len(wf),"SHA",preflight["workflowSha256"][:16])
print("ALL_PREPARED_NO_SUBMISSION")
