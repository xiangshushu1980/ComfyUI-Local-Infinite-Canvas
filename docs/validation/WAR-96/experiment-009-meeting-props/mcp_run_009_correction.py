"""Isolated existing Blender MCP pool entry for WAR-96 007. No production changes."""
import asyncio,json,os,subprocess,tomllib
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
ROOT=Path(__file__).resolve().parent
CFG=tomllib.loads(Path('/home/sean/.codex/config.toml').read_text())['mcp_servers']['blender']
assert CFG['enabled'] is False and CFG['args']==['/home/sean/projects/3d/scripts/blender-mcp/pool_server.py']
env=dict(os.environ);env.update({k:str(v) for k,v in CFG['env'].items()});env['DISABLE_TELEMETRY']='1'
params=StdioServerParameters(command=CFG['command'],args=CFG['args'],env=env)
report={'task':'WAR-96-009','transport':'existing isolated Blender MCP pool','stage':'PREPARED','errors':[]}
def save():
 (ROOT/'blender-mcp-session-009-correction.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
async def main():
 print('009_CORRECT_MCP CONNECTING',flush=True)
 async with stdio_client(params) as (reader,writer):
  async with ClientSession(reader,writer) as session:
   await asyncio.wait_for(session.initialize(),timeout=180)
   ts=await asyncio.wait_for(session.list_tools(),timeout=45)
   names=[t.name for t in ts.tools]
   info=next(n for n in names if n.endswith('get_scene_info'))
   execute=next(n for n in names if n.endswith('execute_blender_code'))
   print('009_CORRECT_MCP INITIALIZED',len(names),flush=True)
   sr=await asyncio.wait_for(session.call_tool(info,{'user_prompt':'WAR-96-009 preflight: isolated Blender MCP pool only, do not change user active scene'}),timeout=150)
   report['preflight']={'isError':sr.isError,'sample':str(sr.content)[:800]}
   assert not sr.isError
   win_path=subprocess.check_output(['wslpath','-w',str(ROOT/'correct_chairs_blender.py')],text=True).strip()
   code="from pathlib import Path\np=Path("+repr(win_path)+")\ng={'__file__':str(p),'__name__':'__main__'}\nexec(compile(p.read_text(encoding='utf8'),str(p),'exec'),g)\n"
   report['stage']='EXECUTING';save()
   print('009_CORRECT_MCP RUNNING_BLENDER',flush=True)
   r=await asyncio.wait_for(session.call_tool(execute,{'code':code,
     'user_prompt':'WAR-96-009 authorized: WAR-96-009: load only owned frozen initial blend, correct four chairs from compass arrangement to two far/two near, then re-test mug moves and pen fixed, preserve original variants as failed semantic layout; no production edits.'}),timeout=1200)
   report['result']={'isError':r.isError,'sample':str(r.content)[:7000]}
   report['stage']='SUCCESS' if not r.isError and 'Error executing code:' not in str(r.content) else 'TOOL_FAILED'
   save()
   print('009_CORRECT_MCP',report['stage'],report['result']['sample'][:900],flush=True)
   assert report['stage']=='SUCCESS'
if __name__=='__main__':
 try:asyncio.run(main())
 except BaseException as e:
  report['stage']='CLIENT_FAILED';report['errors'].append(type(e).__name__+': '+str(e)[:1800]);save()
  print('009_CORRECT_MCP FAILED',report['errors'][-1],flush=True);raise
