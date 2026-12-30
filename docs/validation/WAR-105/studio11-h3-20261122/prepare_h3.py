"""Freeze two one-shot H3 video editing trials for WAR-105 Studio11.
Run ONLY after verified 141-frame Blender source.mp4 exists.
"""
from pathlib import Path
import json,hashlib,shutil,subprocess
ROOT=Path('/home/sean/projects/canvas-lab')
BASE=ROOT/'docs/validation/WAR-105/studio11-h3-20261122'
VIDEO=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-h3-20261122/Studio11_Blender_GS_141f_24fps.mp4')
COMFY=Path('/home/sean/projects/ComfyUI/input')
BN='WAR105_Studio11_GS_141f_24fps.mp4'
BASEWF=ROOT/'docs/validation/WAR-108/run_V0_video_edit_dusk_20261122/workflow_execution.json'
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(4*1024*1024),b''):h.update(b)
 return h.hexdigest()
assert VIDEO.is_file() and VIDEO.stat().st_size>100000,'Video source must exist'
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames,avg_frame_rate,width,height','-of','json',str(VIDEO)]))
stream=info['streams'][0]
assert stream['nb_frames']=='141' and stream['avg_frame_rate']=='24/1',stream
if (COMFY/BN).exists():
 assert sha(COMFY/BN)==sha(VIDEO),'Comfy input collision, do not overwrite'
else:shutil.copy2(VIDEO,COMFY/BN)
assert sha(COMFY/BN)==sha(VIDEO)
baseline=json.loads(BASEWF.read_text())
prompts={
 'A_dusk':('''The edited scene is the same bright, empty contemporary studio apartment, now in an unmistakable cinematic blue-hour evening. Natural window light becomes subdued cobalt-blue twilight; soft warm interior lamps and recessed lights create cozy accents on the existing furnishings. The shape, size and position of every sofa, chair, round dark wood dining table, artwork, wall, curtain, window, plant, and opening stay the same. Camera motion, perspective and shot duration follow Video 1. This is a lighting and atmosphere edit only.''','''Change the original daytime apartment to soft cinematic blue-hour dusk. Preserve the existing furnishings and architectural geometry, continuous camera movement, and absence of people.'''),
 'B_marble_table':('''The same empty contemporary apartment is filmed in one uninterrupted moving shot with the same daylight and original camera motion. In the dining area visible through the wide central opening at the RIGHT of the frame, change ONLY the dark brown rounded walnut dining tabletop into a polished WHITE CALACATTA MARBLE tabletop with delicate neutral gray veining. Preserve the tabletop's exact size, rounded shape, height, position, and table legs. All upholstered dining chairs, white sofa at left foreground, wall painting, hanging lamps, potted plant, windows, curtains, wall panels and room openings remain in their original positions, scales, colors and materials. The edited marble surface stays visually consistent in perspective throughout the camera movement. No new objects or people.''','''Replace the brown wooden dining tabletop in Video 1 with white marble with soft gray veining. Retain the exact size, shape, position and supporting legs of the table, preserve all other original surfaces, furniture and camera motion.''')
}
for name,(detail,summary) in prompts.items():
 dest=BASE/name
 if dest.exists():raise RuntimeError('Run directory already exists: '+str(dest))
 dest.mkdir(parents=True)
 prompt=f'''subject_definitions:
<Subject 1> is the unoccupied photorealistic contemporary Studio 11 apartment seen in <Video 1>: white sofa and flower branches in the left foreground, large artwork and wall light on the left wall, a central wide opening into a dining nook with a rounded dark brown wooden dining table and upholstered dining chairs, sheer curtains, hanging lamps, and a potted plant.
<Video 1> is the original Blender 5.3 native Gaussian Splatting render, one uninterrupted 5.875-second slow moving 24fps camera shot, 141 frames; this is the SOURCE VIDEO TO EDIT, not a new scene to invent. It defines all objects, their relative scale, perspective, positions, lighting cues and camera movement.

summary:
[video editing] The target video is an edited version of <Video 1>. {summary}

retention_analysis:
<Subject 1> (throughout [Shot 1]): partially_preserved - Retain the same apartment geometry and all fixed landmarks, furnishings, occlusion relationships and composition, making only the explicit visual edit.
<Video 1> ([Shot 1]): fully_preserved - Preserve the original continuous slow camera dolly, total duration, viewpoint progression, framing, geometry, object position and absence of actors. Use the source video's changing perspective rather than freezing on one still frame.

detailed_description:
[Shot 1] {detail}

overall_soundscape:
Subtle quiet modern apartment ambience; no voices.

non_diegetic_music:
N/A
'''
 wf=json.loads(json.dumps(baseline))
 wf['5']['inputs']['prompt']=prompt
 for k in list(wf['5']['inputs']):
  if k.startswith('ref_images.'):del wf['5']['inputs'][k]
 wf['19']['inputs']['file']=BN
 wf['15']['inputs']['filename_prefix']='WAR-105/Studio11-'+name+'/Studio11_'+name+'_seed34001'
 assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
 assert wf['5']['inputs']['length']==141 and wf['10']['inputs']['steps']==8 and wf['8']['inputs']['noise_seed']==34001
 assert not any(k.startswith('ref_images.') for k in wf['5']['inputs'])
 (dest/'prompt.txt').write_text(prompt)
 (dest/'workflow_execution.json').write_text(json.dumps(wf,indent=2,ensure_ascii=False)+'\n')
 meta={'variant':name,'sourceVideo':str(VIDEO),'sourceSha256':sha(VIDEO),'comfyInput':str(COMFY/BN),'license':'CC BY 4.0 Goce Milanoski https://superspl.at/scene/c37cb759','promptSha256':sha(dest/'prompt.txt'),'workflowSha256':sha(dest/'workflow_execution.json'),'parameters':{'seed':34001,'steps':8,'frames':141,'fps':24,'resolution':[1024,576],'refImages':0,'refVideos':1},'inputVideoStream':stream,'userInstruction':'2026-11-22 choose local 3DGS and generate Blender camera video then H3 including video editing'}
 (dest/'execution_freeze.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
 print('PREPARED',name,meta['sourceSha256'],meta['promptSha256'],flush=True)
