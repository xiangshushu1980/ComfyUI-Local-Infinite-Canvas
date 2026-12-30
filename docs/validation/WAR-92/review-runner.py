"""WAR-92 true independent Codex reviewing, read only; 2 specialists + main."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor,as_completed
import json,hashlib,subprocess,os,tempfile,shutil,time
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-92')
OUT=R/'review-v4';OUT.mkdir(exist_ok=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def store(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
main=json.loads((R/'v4/results.json').read_text())
full=json.loads((R/'v4/full-path-audit.json').read_text())
extra=json.loads((R/'v4/extra-contact-audit.json').read_text())
bpath=Path('/home/sean/projects/canvas-lab/docs/planning/WAR-90/pilot-D/runs/d23b8bdab90f43ef8ff0098fb8021f78/result.txt')
B=json.loads(bpath.read_text())
short=[]
for f in (20,40,41,50,52,54,58,60,64,68,72,73,76,77,80,82,84,86,90,94):
 x=next(z for z in extra['records'] if z['f']==f)
 short.append({'f':f,'K':x['key_ring_world'],
  'desk_triangle_overlaps':x['mesh_surface_overlaps_with_desk'],
  'LinR_to_K_surface_m':x['hand_to_prop_surface_m']['LinR_to_key_mesh_nearest_m'],
  'LinL_to_folder_surface_m':x['hand_to_prop_surface_m']['LinL_to_blue_folder_surface_nearest_m'],
  'ZhouR_to_K_surface_m':x['hand_to_prop_surface_m']['ZhouR_to_key_mesh_nearest_m'],
  'Zhou_to_K':x['eye_to_K_first_hit'],
  'Zhou_folder_near9':[q['clear_or_folder'] for q in x['Zhou_see_folder_near9']],
  'Lin_head_proxy_to_K':x['Lin_head_offset_proxy_to_K_first_hit']})
snap=[{k:x[k] for k in ('frame','delta_lin_x','Lin_wrists','ownership',
 'left_IK_reachable','right_IK_reachable','zhou_right_IK_reachable','key_delta')}
 for x in main['states'] if x['frame'] in (41,50,52,54,58,68,72,73,76,77,82,84,86,94)]
images=[R/'v4'/f'proxy_f{f:02d}_{cam}.png' for f,cam in [(52,'WAR92_SHOT03_32MM'),(68,'WAR92_SHOT03_32MM'),(82,'WAR92_SHOT04_28MM'),(94,'WAR92_SHOT04_28MM')]]
packet={'B_sha256':sha(bpath.read_bytes()),'B_plan':B['proposal'],
  'blocking_candidate':(R/'blocking-derived-candidate-01.md').read_text(),
  'WAR92_CPU_results':{'model':main['derived_name'],'source_sha':main['frozen_source_sha256'],
    'T1_eye':main['t1_eye_K_first_hit'],'T1_cam_K':main['t1_camera_K_patch_count'],
    'step':main['candidate_step_linx_m'],'states':snap,'full_path_summary':full['summary'],
    'selected_contact_and_los':short,'limitations':main['limitations']},
  'image_paths':[str(p) for p in images],
  'scripts':[str(R/'execute-derived-final-v4.py'),str(R/'full-path-verify.py')],
  'deterministic_assertions':'35/35 passed, but asserts validate own evidence, not human viewing.'}
pfile=OUT/'frozen-input.json';store(pfile,packet)
store(OUT/'input-hashes.json',{'packet':sha(pfile.read_bytes()),'approvedB':sha(bpath.read_bytes()),
  'v4_scene':sha((R/'v4/derived-blocking-scene.blend').read_bytes()),
  'v4_result':sha((R/'v4/results.json').read_bytes()),
  'v4_fullpath':sha((R/'v4/full-path-audit.json').read_bytes()),
  'v4_contact':sha((R/'v4/extra-contact-audit.json').read_bytes())})
def run(label,model,effort,special,imgs=False):
 dest=OUT/label;dest.mkdir(exist_ok=False)
 prompt=('你是 Canvas Lab WAR-92 的独立严格审阅人。必须区分具体 Blender CPU 低模几何代理和实际真人/观众视觉。'
  '严查实质时间状态、手/物归属和源约束，禁止自签用户 B 或正式 WAR-35。'
  '注意 Blender 旧源 f40 右前臂穿桌与 f41 新姿态衔接可能不自然，'
  '脚本里的 owner 是预设而非物理所有权检测。'
  '复核林侧移0.4m后周看到文件夹且未先看到 K、T2 K 被盖，'
  'f52周发问后 f52-54 停手、f54-58 复抓、f68 第二次显露、f72 林回答完、'
  'f76 右手接 K、f82/84 共同接触、f86 周右手独占和 f94 离开。'
  '找真实代码/模型错误、数据不能证明的结论，以及是否存在必须用户批准的结构变更。'
  '明确建议 limited_proxy_pass / must_fix_measurement / needs_user_structural_approval，'
  '不要把通过图像或数据格式等价于真实可拍。'
  '\n审阅重点：'+special+'\n\n冻结数据：\n'+pfile.read_text())
 (dest/'prompt.md').write_text(prompt)
 home=Path(tempfile.mkdtemp(prefix='isolated-auth-',dir=dest))
 try:
  au=Path.home()/'.codex/auth.json'
  if au.exists():
   (home/'auth.json').write_bytes(au.read_bytes());(home/'auth.json').chmod(0o600)
  args=['codex','exec','--ignore-user-config','--ephemeral','--skip-git-repo-check',
    '--sandbox','read-only','--json','-m',model,
    '-c',f'model_reasoning_effort="{effort}"','-c','approval_policy="never"',
    '-c','features.shell_tool=false','-c','project_doc_max_bytes=0',
    '-C',str(dest),'-o',str(dest/'result.md')]
  if imgs:
   for img in images:args+=['-i',str(img)]
  args+=['-']
  st=time.monotonic()
  with (dest/'events.jsonl').open('wb') as fo,(dest/'stderr.txt').open('wb') as fe:
   proc=subprocess.run(args,input=prompt.encode('utf8'),stdout=fo,stderr=fe,
     env=dict(os.environ,CODEX_HOME=str(home)),timeout=840)
  result={'label':label,'model':model,'effort':effort,'exit':proc.returncode,
    'images':imgs,'elapsed_sec':round(time.monotonic()-st,1),
    'prompt_sha256':sha(prompt.encode('utf8')),
    'result_sha256':sha((dest/'result.md').read_bytes()) if (dest/'result.md').exists() else None}
  store(dest/'run.json',result)
  print('REVIEW_DONE',label,result['exit'],result['elapsed_sec'],flush=True)
  return result
 finally:
  shutil.rmtree(home,ignore_errors=True)
jobs=[
 ('geometry-reviewer','gpt-6-astra','medium','独立几何/状态核证，特别关注采样范围、所有权硬编码、最坏帧、旧f40→f41不连续风险。',False),
 ('director-visual-reviewer','gpt-6-luna','medium','导演动作/镜间/观众信息差；附四张真实低模图片，指出姿态、画面叙述何处不自然，不要凭截图宣称真实观众已看懂。',True)]
with ThreadPoolExecutor(max_workers=2) as ex:
 results=[f.result() for f in as_completed([ex.submit(run,*j) for j in jobs])]
if not all(x['exit']==0 and x['result_sha256'] for x in results):
 store(OUT/'summary.json',{'complete':False,'reviews':results});raise SystemExit(4)
old='\n\n'.join((OUT/j[0]/'result.md').read_text() for j in jobs)
lead=('你是主审阅，对两份真实独立意见做证据裁决，不得投票平均。'
 '重点纠正误把全帧 lowpoly K 接触近距/owner 为握持完成的过度断言，'
 '区分已通过的局部空间条件和原旧姿态 f40→f41 / 真实人物步态未证风险。'
 '明确最后结论 limited_proxy_pass、must_fix_measurement 或 needs_user_structural_approval，'
 '若要结构性改动必须指出要改变的原 B/Source 事实，否则不需要打断用户。'
 '用中文 450-900 字，包含后续最小路径。\n'
 '两份原始审阅：\n'+old)
leadres=run('main-reviewer','gpt-6-luna','medium',lead,False)
store(OUT/'summary.json',{'complete':leadres['exit']==0 and bool(leadres['result_sha256']),
 'independent':results,'lead':leadres,'real_B_approval_unchanged':True})
print('WAR92_REVIEW_DONE',flush=True)
