import json, re, pathlib, hashlib, time, requests, subprocess, datetime, sys
ROOT=pathlib.Path(__file__).resolve().parent
COMFY=pathlib.Path('/home/sean/projects/ComfyUI')
API='http://127.0.0.1:8188'
raw=(ROOT/'agent-output.raw').read_text()
a=raw.find('{'); b=raw.rfind('}')
if a<0 or b<a: raise RuntimeError('AGENT_OUTPUT_NOT_JSON '+raw[-500:])
obj=json.loads(raw[a:b+1])
(ROOT/'agent-output.json').write_text(json.dumps(obj,indent=2,ensure_ascii=False))
refs=json.loads((pathlib.Path('/home/sean/projects/canvas-lab/docs/validation/XIA-56-dialogue-beat/references.json')).read_text())
for ref in refs:
 p=pathlib.Path(ref['path'])
 assert p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==ref['sha256']
base=json.loads((pathlib.Path('/home/sean/projects/canvas-lab/docs/validation/XIA-33-actual-skill-comparison/official-fox-api.json')).read_text())
results={}
for number,key in enumerate(('beat1','beat2','beat3_coarse','beat3_focused'),1):
 prompt=obj[key]
 if not isinstance(prompt,str): raise TypeError(key+' not a string')
 required=['subject_definitions:','summary:','retention_analysis:','detailed_description:','overall_soundscape:','non_diegetic_music:']
 positions=[prompt.find(x) for x in required]
 assert all(x>=0 for x in positions) and positions==sorted(positions),(key,positions)
 labels=sorted(set(int(x) for x in re.findall(r'<Picture\s+(\d+)>',prompt)))
 assert labels==[1,2,3],(key,labels)
 assert not re.search(r'<(?:Video|Audio)\s+\d+>',prompt),key
 (ROOT/f'{key}-prompt.txt').write_text(prompt)
 api=json.loads(json.dumps(base))
 api['5']['inputs']['prompt']=prompt
 for i,ref in enumerate(refs):
  node=str(16+i)
  api[node]={'class_type':'LoadImage','inputs':{'image':pathlib.Path(ref['path']).name}}
  api['5']['inputs'][f'ref_images.ref_image_{i}']=[node,0]
 api['5']['inputs']['length']=192
 api['6']['inputs']['lora_name']='minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors'
 api['10']['inputs']['steps']=8
 api['6']['inputs']['strength_model']=1.0
 api['8']['inputs']['noise_seed']=34001
 api['15']['inputs']['filename_prefix']=f'XIA-56/{key}-s34001-8step'
 assert not any('AddGuide' in v['class_type'] for v in api.values())
 (ROOT/f'{key}-api.json').write_text(json.dumps(api,indent=2))
 if (ROOT/f'{key}-submission.json').exists():
  pid=json.loads((ROOT/f'{key}-submission.json').read_text())['response']['prompt_id']
  print('RESUME_EXISTING',key,pid,flush=True)
 else:
  print('SUBMIT',key,len(prompt),labels,'shots',sorted(set(re.findall(r'\[Shot\s+\d+\]',prompt))),flush=True)
  resp=requests.post(API+'/prompt',json={'prompt':api,'client_id':'xia55-controlled'},timeout=50)
  (ROOT/f'{key}-submission.json').write_text(json.dumps({'http_status':resp.status_code,'response':resp.json()},indent=2))
  resp.raise_for_status()
  r=resp.json()
  assert not r.get('node_errors'),r
  pid=r['prompt_id']
 ts=time.monotonic()
 while True:
  time.sleep(5)
  hist=requests.get(API+'/history/'+pid,timeout=15).json()
  if pid in hist:
   item=hist[pid]
   if 'outputs' in item and item['outputs']:
    (ROOT/f'{key}-history.json').write_text(json.dumps(item,indent=2))
    videos=[]
    for o in item['outputs'].values():
     videos.extend(o.get('gifs',[]));videos.extend(o.get('videos',[]));videos.extend(o.get('images',[]))
    videos=[x for x in videos if str(x.get('filename','')).lower().endswith('.mp4')]
    if not videos: raise RuntimeError('no MP4 '+key+' '+str(item)[-2000:])
    vid=videos[-1]
    path=COMFY/'output'/vid.get('subfolder','')/vid['filename']
    for z in range(15):
     if path.exists() and path.stat().st_size>10000:break
     time.sleep(1)
    if not path.exists():raise RuntimeError('missing video '+str(path))
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))
    photos=[]
    for second in [0.25,1,2,3,4,5,6,7,7.7]:
     image=ROOT/f'{key}-t{second:g}.jpg'
     subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(second),'-i',str(path),'-frames:v','1','-q:v','3',str(image)],check=False)
     if image.exists():photos.append(str(image))
    scene=subprocess.run(['ffmpeg','-hide_banner','-i',str(path),'-vf',"select='gt(scene,0.3)',showinfo",'-an','-f','null','-'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
    cuts=[round(float(n)*24) for n in re.findall(r'pts_time:\s*([0-9.]+)',scene.stderr)]
    results[key]={'prompt_id':pid,'video':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'size_bytes':path.stat().st_size,'duration':float(probe['format']['duration']),'streams':[{k:s.get(k) for k in ('codec_type','codec_name','width','height','nb_frames','r_frame_rate')} for s in probe['streams']],'scene_gt_0_3_selected_frame_indexes':cuts,'frames':photos,'elapsed_s':round(time.monotonic()-ts,1),'human_review':'PENDING'}
    (ROOT/'results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
    print('FINISHED',key,json.dumps({k:results[key][k] for k in ('video','duration','elapsed_s','sha256')}),flush=True)
    break
   status=item.get('status',{})
   if status.get('status_str') in ('error','failed'):raise RuntimeError(key+' error '+str(status)[-1500:])
  if time.monotonic()-ts>1200:raise TimeoutError(key)
print('ALL_DONE',flush=True)
