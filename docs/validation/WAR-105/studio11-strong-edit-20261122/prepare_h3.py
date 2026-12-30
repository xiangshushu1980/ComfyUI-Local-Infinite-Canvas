"""Prepare three independent H3 video editing trials from one stronger Studio 11 Blender shot."""
from pathlib import Path
import json,hashlib,shutil,subprocess
ROOT=Path('/home/sean/projects/canvas-lab')
BASE=ROOT/'docs/validation/WAR-105/studio11-strong-edit-20261122'
VIDEO=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/Studio11_StrongTruckDolly_141f_24fps.mp4')
COMFY=Path('/home/sean/projects/ComfyUI/input')
BN='WAR105_Studio11_STRONG_141f_24fps.mp4'
BASEWF=ROOT/'docs/validation/WAR-108/run_V0_video_edit_dusk_20261122/workflow_execution.json'
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(4*1024*1024),b''):h.update(b)
 return h.hexdigest()
assert VIDEO.is_file() and VIDEO.stat().st_size>100000
stream=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames,avg_frame_rate,width,height','-of','json',str(VIDEO)]))['streams'][0]
assert stream['nb_frames']=='141' and stream['avg_frame_rate']=='24/1'
if (COMFY/BN).exists():
 assert sha(COMFY/BN)==sha(VIDEO),'Input collision'
else:shutil.copy2(VIDEO,COMFY/BN)
assert sha(COMFY/BN)==sha(VIDEO)
baseline=json.loads(BASEWF.read_text())
cases={
 'A_wabisabi':{
  'summary':'Transform the entire contemporary apartment into an unmistakable Japanese wabi-sabi interior; strongly replace style, furnishings and material language, while following the moving perspective of Video 1.',
  'retention':'Keep the source camera\'s continuous lateral move and forward travel, 5.875 seconds, and spatial outline of the room: wide passage into the dining area, existing window positions and depth. Reinterpret the decor and furniture boldly; do not reproduce the modern white showroom look.',
  'detail':'A bold architectural restyling of the SAME room while the camera moves rightward and forward. Replace modern white upholstered sofa with low natural linen floor lounge seating and rough timber, transform brown dining table and modern padded chairs into a low solid oak Japanese dining table with simple wooden chairs, replace white glossy walls with pale warm clay plaster and aged oak slats, replace contemporary framed painting with expressive sumi-e ink art, use woven straw and shoji paper textures, low handmade ceramics and natural branches. Soft diffused overcast daylight. Coherent Japanese wabi-sabi aesthetics across ALL visible surfaces and throughout the moving shot. The room should look significantly different, intentional, serene, tactile and photorealistic.'},
 'B_coffee_bar':{
  'summary':'Replace the entire original dining nook on the RIGHT of the frame with a realistic premium espresso coffee bar, including different furniture and working equipment, while preserving the left lounge and continuous source camera movement.',
  'retention':'Retain the left foreground sofa, architectural doorway dimensions, left wall artwork, windows and camera trajectory. Completely replace the dining table and dining chairs inside the right room with an espresso bar; keep the bar geographically anchored in the original dining zone across the whole camera move.',
  'detail':'Within the RIGHT-hand dining nook beyond the central opening, the original wooden dining table and ALL original dining chairs are gone. In their place stands a beautifully designed specialty COFFEE BAR: long light travertine counter at waist height with warm oak cabinetry, a realistic stainless dual-group espresso machine, two coffee grinders, a shelf of ceramic cups and stacked takeaway cups, small pastry display, three elegant tall bar stools facing the counter, subtle hanging menu board. Keep bar equipment in correct perspective and consistent position while the camera tracks sideways and forward revealing the counter. The sofa at LEFT and existing door opening remain recognizably in place. Daytime daylight is retained. Cinematic photorealistic interior conversion with a clear functional replacement, not merely a material swap.'},
 'C_cyberpunk':{
  'summary':'Transform the WHOLE apartment into a completely different cinematic cyberpunk future lounge: futuristic architecture, new furniture, neon emission, holographic technology, and strongly changed overall aesthetic. Preserve source moving camera and broad room topology.',
  'retention':'Follow Video 1 continuous rightward-and-forward camera path, spatial parallax and 5.875 seconds. The doorway opening, relative room boundaries, window plane and position of lounge zone versus former dining zone remain roughly spatially consistent. Every object and visible material may be profoundly redesigned; this is a scene-wide world transformation.',
  'detail':'A spectacular photorealistic near-future CYBERPUNK LOUNGE in the same two connected rooms during night. Replace white plaster walls with dark graphite architectural panels, brushed titanium ribs and luminous cyan-violet light strips, replace original beige sofa with sculptural black leather low modular lounge, replace traditional wall artwork with a luminous transparent holographic display, replace the dining nook beyond the central passage with a futuristic cocktail lounge containing a hexagonal illuminated table, angular sleek chairs, floating translucent UI panels and softly glowing synthetic plants. Through the window see rainy electric-blue city neon. Rich magenta and teal highlights, reflective flooring, coherent real parallax and spatial depth as the camera moves right and forward. Make a dramatic total scene overhaul, not a subtle color grade. No people.'}
}
for name,case in cases.items():
 d=BASE/name
 if d.exists():raise FileExistsError('Refusing to overwrite frozen run '+str(d))
 d.mkdir(parents=True)
 prompt=f"""subject_definitions:
<Subject 1> is the empty Studio 11 apartment represented in <Video 1>: sofa and branches on the LEFT, doorway to the dining zone on the RIGHT, windows, wall artwork, dining furniture.
<Video 1> is the 141-frame, 24fps, 5.875-second Blender native Gaussian-splatting VIDEO of this SAME room, filmed with a substantial sideways truck combined with forward dolly, revealing strong changing parallax between foreground sofa and the dining-room furniture. The source camera trajectory and spatial structure are the video-editing reference.

summary:
[video editing] The target video is an edited version of <Video 1>. {case['summary']}

retention_analysis:
<Video 1> (throughout [Shot 1]): fully_preserved - Follow the source one-take camera translation and perspective change, without cutting or freezing the opening frame.
<Subject 1> (throughout [Shot 1]): partially_preserved - {case['retention']}

detailed_description:
[Shot 1] {case['detail']}

overall_soundscape:
Quiet room tone; no dialogues.

non_diegetic_music:
N/A
"""
 wf=json.loads(json.dumps(baseline))
 wf['5']['inputs']['prompt']=prompt
 for key in list(wf['5']['inputs']):
  if key.startswith('ref_images.'):del wf['5']['inputs'][key]
 wf['19']['inputs']['file']=BN
 wf['15']['inputs']['filename_prefix']='WAR-105/Studio11-STRONG-'+name+'/Studio11_STRONG_'+name+'_seed34001'
 assert wf['5']['inputs']['ref_videos.ref_video_0']==['20',0]
 assert wf['5']['inputs']['length']==141 and wf['10']['inputs']['steps']==8 and wf['8']['inputs']['noise_seed']==34001
 assert not any(k.startswith('ref_images.') for k in wf['5']['inputs'])
 (d/'prompt.txt').write_text(prompt)
 (d/'workflow_execution.json').write_text(json.dumps(wf,ensure_ascii=False,indent=2)+'\n')
 meta={'variant':name,'sourceVideo':str(VIDEO),'sourceSha256':sha(VIDEO),'comfyInput':str(COMFY/BN),'license':'CC BY 4.0 Goce Milanoski https://superspl.at/scene/c37cb759','promptSha256':sha(d/'prompt.txt'),'workflowSha256':sha(d/'workflow_execution.json'),'parameters':{'seed':34001,'steps':8,'frames':141,'fps':24,'resolution':[1024,576],'refImages':0,'refVideos':1},'inputVideoStream':stream,'userInstruction':'2026-11-22 explicit A+B+C strong H3 editing with more camera travel'}
 (d/'execution_freeze.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 print('PREPARED',name,'sourceSha',meta['sourceSha256'],'promptSha',meta['promptSha256'],flush=True)
