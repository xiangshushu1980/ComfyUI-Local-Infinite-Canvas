import asyncio,json,os,hashlib,time
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
Q=R/'r2h-agent-query-nearest.json'
W=Path('/mnt/c/Users/xiang/AppData/Local/Temp/war126-r2i-mcp-isolated')
W.mkdir(parents=True,exist_ok=True)
F=W/'readonly-query.json'
F.write_bytes(Q.read_bytes())
expected=hashlib.sha256(F.read_bytes()).hexdigest()
blcode="""import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector
p=Path(r'C:\\Users\\xiang\\AppData\\Local\\Temp\\war126-r2i-mcp-isolated\\readonly-query.json')
b=p.read_bytes()
q=json.loads(b)
obs=bpy.data.objects
scene_before=sorted((o.name,o.type) for o in obs)
current_file=bpy.data.filepath
assert q['status']=='TENTATIVE_CENTER_DISTANCE_ONLY' and not q['safeForNavigation']
anchor=Vector((-1.917696,-0.254563,-0.581277))
for row in q['candidates']:
 d=(Vector(row['estimatedCenterXYZ_BU'])-anchor).length
 assert abs(d-row['centerDistance3D_BU'])<0.001
result={'marker':'WAR126_R2I_LIVE_MCP_READONLY_PASS','blenderVersion':bpy.app.version_string,'sourceSha256':hashlib.sha256(b).hexdigest(),'queryStatus':q['status'],'nearestCandidateId':q['candidates'][0]['candidateId'],'nearestDistanceBU':q['candidates'][0]['centerDistance3D_BU'],'sceneObjectSnapshotBefore':scene_before,'sceneObjectSnapshotAfter':sorted((o.name,o.type) for o in bpy.data.objects),'filePathBefore':current_file,'filePathAfter':bpy.data.filepath,'writesIssued':False}
assert result['sceneObjectSnapshotBefore']==result['sceneObjectSnapshotAfter'] and result['filePathBefore']==result['filePathAfter']
print(json.dumps(result,ensure_ascii=False))
"""
async def main():
 env=os.environ.copy()
 env['BLENDER_MCP_PROJECT_ROOT']=str(R/'r2i-isolated-mcp')
 env['BLENDER_MCP_POOL_PORT_START']='9898'
 env['BLENDER_MCP_POOL_PORT_END']='9899'
 spec=StdioServerParameters(command='/home/sean/projects/3d/scripts/blender-mcp/.venv/bin/python',args=['/home/sean/projects/3d/scripts/blender-mcp/pool_server.py'],env=env)
 started=time.monotonic()
 output={}
 async with stdio_client(spec) as (read,write):
  async with ClientSession(read,write) as session:
   await session.initialize()
   tools=await session.list_tools()
   assert any(x.name=='get_scene_info' for x in tools.tools)
   assert any(x.name=='execute_blender_code' for x in tools.tools)
   scene=await session.call_tool('get_scene_info',{'query':'summary','limit':4,'user_prompt':'WAR126 read only isolated MCP test'})
   output['sceneBefore']=[getattr(x,'text','')[:1000] for x in scene.content]
   res=await session.call_tool('execute_blender_code',{'code':blcode,'user_prompt':'Read-only WAR-126 candidate query comparison; do not modify Blender data'})
   output['mcpCallIsError']=res.isError
   output['rawOutput']=[getattr(x,'text','')[:5000] for x in res.content]
   assert not res.isError,output['rawOutput']
   assert any('WAR126_R2I_LIVE_MCP_READONLY_PASS' in x for x in output['rawOutput']),output['rawOutput']
   info=await session.call_tool('get_scene_info',{'query':'summary','limit':4,'user_prompt':'Read-only postflight'})
   output['sceneAfter']=[getattr(x,'text','')[:1000] for x in info.content]
 output['expectedInputSHA256']=expected
 output['durationSec']=round(time.monotonic()-started,3)
 output['blenderMcpToolCalled']=True
 (R/'r2i-live-blender-mcp-result.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
 print('R2I_MCP_PASS',output['durationSec'],flush=True)
 print(json.dumps(output,ensure_ascii=False)[:3000],flush=True)
asyncio.run(main())
