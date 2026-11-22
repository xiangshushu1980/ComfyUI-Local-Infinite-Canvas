"""Prepare WAR-108 close-GS A/B H3 video editing; offline, no GPU calls."""
from pathlib import Path
import json,shutil,hashlib
ROOT=Path('/home/sean/projects/canvas-lab')
BASE=ROOT/'docs/validation/WAR-108/run_V4_close_splat_20261122'
source=Path('/mnt/i/BlenderAssets/Incoming/WAR108-r0-close-20261122/roof_approach/R0_roof_approach_GSonly_141f_24fps.mp4')
EXPECTED='0f40c4267a97d3cb135ab09554f60ea179a3fa28ec90404c8e0fa72708d3901f'
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
assert sha(source)==EXPECTED
comfy=Path('/home/sean/projects/ComfyUI/input/WAR108_R0_GSonly_roof_approach_141f_24fps.mp4')
if comfy.exists():assert sha(comfy)==EXPECTED
else:shutil.copy2(source,comfy)
assert sha(comfy)==EXPECTED
baseline=json.loads((ROOT/'docs/validation/WAR-108/run_V0_video_edit_dusk_20261122/workflow_execution.json').read_text())
variants={
 'A_generic':{
 'summary':'[video editing] The target video is an edited version of <Video 1>. Produce a naturally coherent, professional live-action garden video from the source footage. Make the scene visually clean, believable and complete, with realistic outdoor surfaces and convincing natural material transitions. Preserve the original garden and the original uninterrupted camera shot.',
 'detail':'The edited result depicts the same genuine Japanese garden in even daylight, photographed in one uninterrupted moving camera shot. Make all visible outdoor materials, plant surfaces, architecture and the transitions between them look naturally coherent, clean and convincing as live-action photography. The stone bridge, stepping stones, left house roof, bamboo fence, pine tree, taller bamboo, trees, bushes, rock edging and water feature remain in their original positions. Across the beginning, middle and end of the shot, keep the changing foreground perspective, object scale relationships and original camera trajectory. Reinterpret only the visual presentation where required to achieve a professional, natural-looking image; preserve the same buildings, plants and paths. Keep the garden unoccupied, as in the source.'
 },
 'B_explicit':{
 'summary':'[video editing] The target video is an edited version of <Video 1>. As the camera moves past the house roof in the LEFT foreground, repair the visibly unnatural, bright-white semi-transparent Gaussian-splat blob and smeared sheet that stretches across the LOWER EDGE OF THE LEFT ROOF and covers nearby plants. Reconstruct continuous real roof eaves, coherent roof tiles, the adjacent wall and surrounding natural foliage in that exact region. Preserve everything else: garden layout, object sizes, the bridge, fence, vegetation, lighting and camera movement.',
 'detail':'The edited video preserves the same Japanese garden and the exact uninterrupted source camera trajectory. At the opening, a large opaque-looking white translucent smear occupies the LEFT FOREGROUND near the lower edge of the dark tiled house roof, spilling into the surrounding leaves and garden. This is an unintended 3D Gaussian splatting reconstruction artifact, not genuine sunlight, atmospheric fog, lens flare or a physical object. Replace that region with credible continuous roof tiles, a stable roof edge and eave, the existing wooden wall where visible, and natural vegetation with reasonable detail and occlusion. The reconstructed surfaces must remain solid and temporally consistent as the camera changes viewpoint and the affected region moves toward the left edge of the frame. Keep the stone bridge at lower center, path, bamboo fence, sculpted pine, pink flowers and tall bamboo in their original relative positions, proportions and perspective. Preserve the same daytime lighting, the originally empty courtyard, scene timing and camera movement.'
 }
}
for stage,v in variants.items():
 d=BASE/stage;d.mkdir(exist_ok=True)
 prompt=f"""subject_definitions:
<Subject 1> is the existing Japanese-style courtyard in <Video 1>: a small arched stone bridge, stepping-stone path, pink flowering shrubs, sculpted pine, bamboo fence, trees, rocks, garden structures, and the dark tiled roof of a house at the far-left foreground.
<Video 1> is the original unedited 3D Gaussian Splatting render of that courtyard. It is the source video for editing, defining the uninterrupted camera motion and duration, garden geometry, fixed landmark relationships, foreground occlusion, daylight and apparent object sizes. The garden contains no people.

summary:
{v['summary']}

retention_analysis:
<Subject 1> (throughout [Shot 1]): partially_preserved - Preserve the recognizable courtyard architecture, the left roof and adjacent wall, the arched bridge, shrubs, stones, pathways, trees and bamboo fence, including each object's location, proportion, orientation and occlusion sequence. Allow realistic reconstruction of visual surfaces and material appearances to meet the edit goal.
<Video 1> (the source for [Shot 1]): fully_preserved - Maintain the same shot duration, continuous moving camera, original framing evolution, daytime environment, perspective, landmark layout and absence of actors or new objects. Use the source video's spatial and temporal progression as the structural foundation for the edit.

detailed_description:
{v['detail']}

overall_soundscape:
Quiet natural daylight garden ambience, subdued leaf rustle, no voices.

non_diegetic_music:
N/A
"""
 assert prompt.count('[video editing]')==1
 assert all(prompt.count(k+':')==1 for k in ('subject_definitions','summary','retention_analysis','detailed_description','overall_soundscape','non_diegetic_music'))
 (d/'prompt.txt').write_text(prompt)
 wf=json.loads(json.dumps(baseline))
 wf['5']['inputs']['prompt']=prompt
 for k in list(wf['5']['inputs']):
  if k.startswith('ref_images.'):del wf['5']['inputs'][k]
 wf['19']['inputs']['file']=comfy.name
 wf['15']['inputs']['filename_prefix']='WAR-108/V4-close-GS-'+stage+'/V4_'+stage+'_seed34001'
 assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
 assert wf['5']['inputs']['length']==141
 assert wf['8']['inputs']['noise_seed']==34001
 assert wf['10']['inputs']['steps']==8
 (d/'workflow_execution.json').write_text(json.dumps(wf,ensure_ascii=False,indent=2)+'\n')
 freeze={'stage':stage,'sourceSha256':EXPECTED,'sourceVideo':str(source),'ComfyVideoCopy':str(comfy),
 'promptSha256':sha(d/'prompt.txt'),'workflowSha256':sha(d/'workflow_execution.json'),
 'model':wf['1']['inputs']['unet_name'],'seed':34001,'steps':8,'frames':141,'fps':24,
 'resolution':[1024,576],'refImages':0,'refVideos':1,'sourceRender':[960,540],
 'consent':'User approved next WAR-108 A/B round (generic vs explicit repair) and prior continuous GPU testing'}
 (d/'execution_freeze.json').write_text(json.dumps(freeze,ensure_ascii=False,indent=2)+'\n')
 print(stage,'wordCount',len(prompt.split()),'promptSHA',freeze['promptSha256'],'workflowSHA',freeze['workflowSha256'])
print('SOURCE_INPUT_SHA',sha(comfy))
