import os,json,hashlib,urllib.request,datetime,subprocess
from pathlib import Path
root=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan')
dest=root/'p2/first-batch-20261107'
dest.mkdir(parents=True,exist_ok=True)
source=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-56-dialogue-beat/beat3_focused-api.json')
assert source.exists()
base=json.loads(source.read_text())
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
refs={'XIA56_ref1_woman.png':'8b846eabbc58600c43c36d322ab341ab13034cdbca38cfb3c1f91ea18b4ae5d7','XIA56_ref2_man.png':'d70ec498a488d6ee57710162e12606e993a3deeb41a3286f183e69ca0c949554','XIA56_ref3_cafe-two-shot.png':'721617ab9d9f761c4c515da270de72fe3c7087b381a1a35e34412c4dbada75bf'}
for k,h in refs.items():assert sha('/home/sean/projects/ComfyUI/input/'+k)==h
assert sha(root/'upstream/h3/SKILL.md')=='12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d'
assert sha(root/'upstream/h3/references/ref-en.txt')=='1e574f356716ad55612247ffb7bbccbcdb484ad96599d63c7dca1af186b1fab7'
assert sha('/home/sean/projects/ComfyUI/models/loras/minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors')=='e56863a7524e0300729cbb7b64cc8b548d90698c1abbf7d83898b0122fbe1e81'
manifest={'start_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'base_api':str(source),'base_api_sha256':sha(source),'references_sha256':refs,'skill_sha256':'12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d','ref_guide_sha256':'1e574f356716ad55612247ffb7bbccbcdb484ad96599d63c7dca1af186b1fab7','lora_sha256':'e56863a7524e0300729cbb7b64cc8b548d90698c1abbf7d83898b0122fbe1e81','seed':34001,'steps':8,'fps':24,'frames':192,'size':[1024,576],'runs':{}}
for key,name in [('E2-A','E2-A-same-shot.md'),('E2-B','E2-B-cross-shot.md')]:
 t=(root/'p2-prep-20261107'/name).read_text();prompt=t.split('## H3 Ref2VA Prompt（静态候选）',1)[1].split('## 静态语法检查',1)[0].strip()+'\n'
 assert prompt.count('subject_definitions:')==1 and prompt.count('non_diegetic_music:')==1
 assert '<cutoff>' not in prompt and ('<scenetrans>' in prompt)==(key=='E2-B')
 assert prompt.count('<scenetrans>')==(2 if key=='E2-B' else 0)
 p=dest/(key+'-prompt.txt');p.write_text(prompt)
 api=json.loads(json.dumps(base))
 api['5']['inputs']['prompt']=prompt
 api['15']['inputs']['filename_prefix']='XIA-59/first-batch-20261107/'+key+'-s34001-8step'
 assert api['8']['inputs']['noise_seed']==34001 and api['10']['inputs']['steps']==8
 assert api['5']['inputs']['length']==192 and api['5']['inputs']['width']==1024 and api['5']['inputs']['height']==576 and api['14']['inputs']['fps']==24
 assert api['9']['inputs']['sampler_name']=='res_multistep'
 assert [api[k]['inputs']['image'] for k in ['16','17','18']]==list(refs)
 a=dest/(key+'-api.json');a.write_text(json.dumps(api,ensure_ascii=False,indent=2)+'\n')
 manifest['runs'][key]={'prompt_file':str(p),'prompt_sha256':sha(p),'api_file':str(a),'api_sha256':sha(a),'submitted':False}
(dest/'MANIFEST.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
q=json.load(urllib.request.urlopen('http://127.0.0.1:8188/queue',timeout=5))
assert not q['queue_running'] and not q['queue_pending'], 'Queue is not empty'
stats=json.load(urllib.request.urlopen('http://127.0.0.1:8188/system_stats',timeout=5))
assert stats['devices'][0]['vram_total']>24000000000
api=json.loads((dest/'E2-A-api.json').read_text())
request=urllib.request.Request('http://127.0.0.1:8188/prompt',data=json.dumps({'prompt':api,'client_id':'xia59-p2-first-batch'}).encode(),headers={'Content-Type':'application/json'})
try:
 result=json.load(urllib.request.urlopen(request,timeout=30))
except Exception as e:
 (dest/'E2-A-submit-error.txt').write_text(repr(e)+'\n')
 raise
(dest/'E2-A-submit-response.json').write_text(json.dumps(result,indent=2))
manifest['runs']['E2-A'].update({'submitted':True,'submit_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'submit_response':result})
(dest/'MANIFEST.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
print('SUBMITTED_E2_A',json.dumps(result))
