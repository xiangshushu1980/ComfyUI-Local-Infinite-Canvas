from pathlib import Path
import json,copy,hashlib
base=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-105/s6-c4-scaled-person-proxy-20261121")
src=base/"h3_run_C5_cleanrefs"
dst=base/"h3_run_C6_video_scene_only_proposal"
dst.mkdir(exist_ok=True)
wf=json.loads((src/"workflow.json").read_text())
assert wf["5"]["inputs"]["ref_images.ref_image_2"]==["18",0]
assert wf["5"]["inputs"]["ref_videos.ref_video_0"]==["20",0]
del wf["5"]["inputs"]["ref_images.ref_image_2"]
# Historical Picture 3 loader is disconnected from the submitted graph.
wf.pop("18",None)
wf["15"]["inputs"]["filename_prefix"]="WAR-105/S6-C6/C6_video_scene_shot_guidance_seed34001"
prompt="""subject_definitions:
<Subject 1> The woman in <Picture 1>, wearing a green cardigan, is 1.62 meters tall.
<Subject 2> The man in <Picture 2>, wearing a blue jacket, is 1.76 meters tall.
<Video 1> The visual reference for the courtyard environment and the unfolding shot: the stone path, garden layout, the two moving person proxies, their relative size and positions, and the camera viewpoint and movement.

summary:
A continuous photorealistic shot of the woman and man walking naturally through the courtyard shown in Video 1. The woman walks ahead and the man follows.

shot_guidance:
[Shot 1] A single uninterrupted rear tracking shot, following the camera movement and framing demonstrated by Video 1. Start from the same viewpoint and relative person placement as the opening of Video 1. As the camera moves forward, use the reference video's changing composition, perspective, visible garden features and subjects' on-screen positions to guide the shot. Preserve the woman-leading, man-following arrangement, the approximate size of each person relative to the path and garden, and their direction of progress. Finish with a viewpoint and relative framing corresponding to the final part of Video 1. The characters walk smoothly and naturally along the existing stone path, with relaxed footsteps and arm swing.

reference_guidance:
Use Pictures 1 and 2 for each person's appearance and clothing. Use Video 1 as the sole visual reference for the garden, spatial blocking, scene scale and camera progression; the abstract proxies indicate positions and orientation, while H3 completes realistic human movement and appearance.

overall_soundscape:
Soft garden ambience and light footsteps."""
wf["5"]["inputs"]["prompt"]=prompt
(dst/"workflow_proposed.json").write_text(json.dumps(wf,ensure_ascii=False,indent=2))
(dst/"prompt_proposed.txt").write_text(prompt)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifest={"status":"PROPOSAL_ONLY_NOT_SUBMITTED","source":"C5 executed workflow","removed":["Picture 3 image input and loader node 18"],"remaining":["Picture 1 clean woman","Picture 2 clean man","Video 1 Blender proxy scene and movement"],"unchanged":["video path","141 frames","seed34001","8steps","1024x576","24fps","all Blender camera and positions"],"prompt_change":"Video 1 is now sole courtyard reference and has one explicit shot_guidance section","important":"joint removal of Picture3 and prompt change; cannot isolate separate causes","workflowSha256":sha(dst/"workflow_proposed.json"),"promptSha256":sha(dst/"prompt_proposed.txt")}
(dst/"proposal_manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps(manifest,ensure_ascii=False,indent=2))
