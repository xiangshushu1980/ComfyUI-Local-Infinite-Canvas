from pathlib import Path
import json,hashlib,copy,datetime
r=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-59-shotplan')
o=r/'p2/e3-handoff-20261107'
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
src=r/'p1/02-handoff/director/prompt-v2.txt'
base=Path('/home/sean/projects/canvas-lab/docs/validation/XIA-56-dialogue-beat/beat3_focused-api.json')
original=src.read_text()
minimal="""subject_definitions:
<Subject 1> is woman A from <Picture 1>, short dark curly hair, green cardigan and pale purple top.
<Subject 2> is man B from <Picture 2>, short dark hair, navy overshirt and white T-shirt.
<Subject 3> is the café environment from <Picture 3>, including daylight and a round table.

summary:
[reference generation] Eight seconds in a café. A sits left of B at one round table. A passes the single white ceramic cup once to B.

retention_analysis:
Keep A and B's identities and clothes matching their respective Pictures. Keep the café environment and seating orientation. Exactly one white cup; no extra people, no extra dialogue or repeated transfer.

detailed_description:
Realistic café in daylight, A seated on the left and B seated on the right throughout.
[Shot 1] From 00:00.000 to 00:03.500, fixed medium two-shot. One white ceramic cup rests on the tabletop directly in front of A. A leans slightly toward B and asks <Subject 1> (S1): <d>[Chinese] 你还好吗？</d> B looks tired and answers <Subject 2> (S2): <d>[Chinese] 有点累。</d> Both remain seated. The cup stays in front of A until the next shot.
[Shot 2] At 00:03.500 cut to a fixed medium-close shot showing both people's hands and the tabletop. A uses her RIGHT hand to push the same single cup toward B once. B receives it with his LEFT hand and holds it in front of himself. A releases the cup and withdraws her hand. Ownership changes exactly once A to B, with no return transfer. No dialogue during this shot.
[Shot 3] At 00:06.500 cut to a fixed close shot of B with A visible at the left edge. B keeps the same cup in his LEFT hand, looks up to A and says <Subject 2> (S2): <d>[Chinese] 谢谢你。</d> A gives a small reassuring smile. The video ends at 00:08.000 with B holding the cup.

overall_soundscape:
Quiet café room tone, only specified dialogue.

non_diegetic_music:
N/A
"""
refs={'XIA56_ref1_woman.png':'8b846eabbc58600c43c36d322ab341ab13034cdbca38cfb3c1f91ea18b4ae5d7','XIA56_ref2_man.png':'d70ec498a488d6ee57710162e12606e993a3deeb41a3286f183e69ca0c949554','XIA56_ref3_cafe-two-shot.png':'721617ab9d9f761c4c515da270de72fe3c7087b381a1a35e34412c4dbada75bf'}
for n,h in refs.items(): assert sha(Path('/home/sean/projects/ComfyUI/input')/n)==h
skill=r/'upstream/h3/SKILL.md'
guide=r/'upstream/h3/references/ref-en.txt'
lora=Path('/home/sean/projects/ComfyUI/models/loras/minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors')
assert sha(skill)=='12f813d46f7c120c033d538b6c785837b94bdafd41498ed865a099c29331985d'
assert sha(guide)=='1e574f356716ad55612247ffb7bbccbcdb484ad96599d63c7dca1af186b1fab7'
assert sha(lora)=='e56863a7524e0300729cbb7b64cc8b548d90698c1abbf7d83898b0122fbe1e81'
m={'created_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'E3-D + E3-M at most one generation each; no retries','base_api_path':str(base),'base_api_sha256':sha(base),'director_source':str(src),'director_source_sha256':sha(src),'references_sha256':refs,'skill_sha256':sha(skill),'guide_sha256':sha(guide),'lora_sha256':sha(lora),'runs':{}}
b=json.loads(base.read_text())
for key,prompt in [('E3-D',original),('E3-M',minimal)]:
 assert prompt.startswith('subject_definitions:') and prompt.count('<d>[Chinese]')==3 and '[Shot 1]' in prompt and '[Shot 2]' in prompt and '[Shot 3]' in prompt
 pf=o/f'{key}-prompt.txt';pf.write_text(prompt)
 api=copy.deepcopy(b);api['5']['inputs']['prompt']=prompt
 api['15']['inputs']['filename_prefix']=f'XIA-59/e3-handoff-20261107/{key}-s34001-8step'
 assert api['8']['inputs']['noise_seed']==34001 and api['10']['inputs']['steps']==8
 assert api['5']['inputs']['width']==1024 and api['5']['inputs']['height']==576 and api['5']['inputs']['length']==192 and api['14']['inputs']['fps']==24
 assert [api[i]['inputs']['image'] for i in ('16','17','18')]==list(refs)
 af=o/f'{key}-api.json';af.write_text(json.dumps(api,ensure_ascii=False,indent=2)+'\n')
 m['runs'][key]={'prompt_sha256':sha(pf),'api_sha256':sha(af),'submitted':False}
(o/'MANIFEST.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
(o/'REFERENCE-PREFLIGHT.md').write_text("""# E3 Reference Preflight — CONDITIONAL / 已知研究混杂接受
日期 2026-11-07。三张实体/场景参考图均与 XIA-56 SHA 一致，路径与 SHA 见 MANIFEST。
Picture 1 → Woman A 身份与服装，但画面 A 右手握杯；Picture 2 → Man B 身份与服装；Picture 3 → Café、人物空间关系，A 同样握杯（Mixed Reference，不能当纯环境）。
E3 的 Shot 1 计划杯在桌上，Shot 2 才由 A 右手推动；图中的握杯姿态与此初态冲突。用户知悉 XIA-59 E2 的此混杂且明确要求继续 E3，故**仅作为当前研究对照，CONDITIONAL 风险接受**，不把参考图动作偏差归因于 DirectorSKILL。
两组使用相同全部图片/Prompt 结构/模型、8s、1024x576、24fps、8step、seed34001。Speaker S1=A、S2=B，Picture 1→Subject 1，Picture 2→Subject 2，Picture 3→Subject 3。无 Add Guide、无帧锚定；不编辑任何参考图。
E3-D 保留 P1 v2 原稿，E3-M 为新编译的简化状态提示：三镜/切点/对白/杯唯一/右推左接/单次归属及 B 末态对齐，仅精简无测量基础的镜头角度距离与冗余演出要求。结果比较是**提示复杂度诊断**，不是 Skill 胜率与严格单变量实验证据。
GPU 运行还必须另过队列/显存预检。
""")
print('PREPARED',o,m['runs'])
