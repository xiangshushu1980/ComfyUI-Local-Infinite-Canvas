"""WAR-96 reusable research-only isolated Blender MCP runner for 011/012 scene-proposal.
Usage: python3 docs/validation/WAR-96/scripts/mcp_run_layered.py 11
Does not edit MCP config, production code or other Blender sessions.
"""
import asyncio,json,os,subprocess,tomllib,sys,datetime
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
PROJ=Path(__file__).resolve().parents[3]
ROOT=Path(__file__).resolve().parents[1]
SEQ=int(sys.argv[1]);PHASE=sys.argv[2];assert 11 <= SEQ < 1000 and SEQ==13 and PHASE in ('initial','moved')
candidates=list(ROOT.glob(f'experiment-{SEQ:03d}-*-props'))
assert len(candidates)==1,candidates
D=candidates[0]
assert (D/'scene-proposal-v1-support-corrected.json').exists()
assert (D/'da3_run_01/surface.glb').exists()
assert not (D/'blender_run').exists() if PHASE=='initial' else (D/'blender_run/13_initial.blend').exists()
cfg=tomllib.loads(Path('/home/sean/.codex/config.toml').read_text())['mcp_servers']['blender']
assert cfg['enabled'] is False and cfg['args']==['/home/sean/projects/3d/scripts/blender-mcp/pool_server.py']
env=dict(os.environ);env.update({k:str(v) for k,v in cfg['env'].items()});env['DISABLE_TELEMETRY']='1'
params=StdioServerParameters(command=cfg['command'],args=cfg['args'],env=env)
stamp=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
report={'phase':PHASE,'experimentNo':SEQ,'tool':'Blender MCP isolated pool','startedAtUtc':stamp(),
'buildScript':'docs/validation/WAR-96/scripts/blender_build_layered_from_proposal.py',
'configMutated':False,'status':'PREPARING','errors':[]}
receipt=D/('blender-mcp-session-'+PHASE+'.json')
def save():
 receipt.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
async def main():
 print('LAYERED_MCP_CONNECT',SEQ,flush=True)
 async with stdio_client(params) as (reader,writer):
  async with ClientSession(reader,writer) as session:
   await asyncio.wait_for(session.initialize(),timeout=180)
   ts=await asyncio.wait_for(session.list_tools(),timeout=45)
   names=[x.name for x in ts.tools]
   info=next(n for n in names if n.endswith('get_scene_info'))
   execname=next(n for n in names if n.endswith('execute_blender_code'))
   print('LAYERED_MCP_TOOLS',len(names),flush=True)
   check=await asyncio.wait_for(session.call_tool(info,{'user_prompt':f'WAR-96-{SEQ:03d} check fresh isolated Blender pool; do not modify active user scene'}),timeout=150)
   report['preflight']={'isError':check.isError,'summary':str(check.content)[:600]}
   assert not check.isError
   script=D/('build_013_initial.py' if PHASE=='initial' else 'resume_013_moved.py')
   wp=subprocess.check_output(['wslpath','-w',str(script)],text=True).strip()
   wd=subprocess.check_output(['wslpath','-w',str(D)],text=True).strip()
   code=("from pathlib import Path\np=Path("+repr(wp)+")\n"+
      "EXP_ROOT="+repr(wd)+"\n"+
      "g={'__file__':str(p),'__name__':'__main__','EXP_ROOT':EXP_ROOT}\n"+
      "exec(compile(p.read_text(encoding='utf-8'),str(p),'exec'),g)\n")
   report['status']='EXECUTING';save()
   out=await asyncio.wait_for(session.call_tool(execname,{'code':code,
      'user_prompt':f'WAR-96-{SEQ:03d} research-only: build one editable graybox from frozen semantic/Agent pose proposal; true DA3 GLB unregistered reference; two versions with one critical prop action; 4 camera Workbench render; no H3/production edits.'}),timeout=1200)
   sample=str(out.content)
   report['result']={'isError':out.isError,'sample':sample[:5000]}
   report['status']='SUCCESS' if not out.isError and 'Error executing code:' not in sample else 'TOOL_FAILED'
   save()
   print('LAYERED_MCP_DONE',SEQ,report['status'],sample[-1300:],flush=True)
   assert report['status']=='SUCCESS'
if __name__=='__main__':
 try:asyncio.run(main())
 except BaseException as e:
  report['status']='CLIENT_FAILED';report['errors'].append(type(e).__name__+': '+str(e)[:1200]);save()
  print('LAYERED_MCP_ERROR',SEQ,report['errors'][-1],flush=True)
  raise
