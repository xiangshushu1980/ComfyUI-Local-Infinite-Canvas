"""Run WAR-96 015 in isolated, preconfigured Blender MCP, with source SHA guard."""
import asyncio,datetime,json,os,subprocess,tomllib
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
D=Path(__file__).resolve().parent
ROOT=D.parents[3]
report={'experimentNo':15,'mode':'isolated-Blender-MCP','startedAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'PREPARING'}
receipt=D/'mcp-positive-session-retry1.json'
def save():receipt.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
async def main():
    cfg=tomllib.loads(Path('/home/sean/.codex/config.toml').read_text())['mcp_servers']['blender']
    assert cfg['enabled'] is False and cfg['args']==['/home/sean/projects/3d/scripts/blender-mcp/pool_server.py']
    env=dict(os.environ);env.update({k:str(v) for k,v in cfg['env'].items()});env['DISABLE_TELEMETRY']='1'
    params=StdioServerParameters(command=cfg['command'],args=cfg['args'],env=env)
    async with stdio_client(params) as (r,w):
      async with ClientSession(r,w) as session:
        await asyncio.wait_for(session.initialize(),timeout=65)
        info=await asyncio.wait_for(session.list_tools(),timeout=60)
        name=next(t.name for t in info.tools if t.name.endswith('execute_blender_code'))
        read=next(t.name for t in info.tools if t.name.endswith('get_scene_info'))
        pre=await asyncio.wait_for(session.call_tool(read,{'user_prompt':'WAR-96 015 isolated CPU Blender experiment; check scene identity, do not modify user session'}),timeout=160)
        assert not pre.isError,'Blender preflight failed'
        def wsl(path):return subprocess.check_output(['wslpath','-w',str(path)],text=True).strip()
        script=wsl(D/'positive_control_test.py')
        source=wsl(D.parent/'experiment-014-dining-props'/'blender_run'/'14_initial.blend')
        wd=wsl(D)
        code=("from pathlib import Path\n"
          +"p=Path("+repr(script)+")\nPOS_ROOT="+repr(wd)+"\nSOURCE_BLEND="+repr(source)+"\n"
          +"g={'__file__':str(p),'__name__':'__main__','POS_ROOT':POS_ROOT,'SOURCE_BLEND':SOURCE_BLEND}\n"
          +"exec(compile(p.read_text(encoding='utf-8'),str(p),'exec'),g)\n")
        report['status']='EXECUTING';report['toolName']=name;save()
        out=await asyncio.wait_for(session.call_tool(name,{'code':code,'user_prompt':
          'WAR-96 experiment 015: reuse frozen 014 .blend, actual procedural body mesh vs graybox triangle intersections, discrete camera mesh path and raycast visibility. CPU research only, no GPU/H3/Canvas/production edits.'}),timeout=1200)
        msg=str(out.content)
        report['toolResult']={'isError':out.isError,'summary':msg[-4000:]}
        report['status']='TOOL_FAILED' if out.isError or 'Error executing code:' in msg or not (D/'blender_run/positive-control-audit.json').exists() else 'SUCCESS'
        report['endedAtUtc']=datetime.datetime.now(datetime.timezone.utc).isoformat();save()
        print('WAR96_015_POSITIVE',report['status'],msg[-2000:],flush=True)
        assert report['status']=='SUCCESS'
if __name__=='__main__':
 try:asyncio.run(main())
 except BaseException as e:
  report['status']='CLIENT_FAILED';report['error']=type(e).__name__+': '+str(e)
  save();print('WAR96_015_POSITIVE_ERROR',report['error'],flush=True);raise
