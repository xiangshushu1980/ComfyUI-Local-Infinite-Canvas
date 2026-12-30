import asyncio,json
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
async def main():
 cmd='/home/sean/projects/3d/scripts/blender-mcp/.venv/bin/python'
 spec=StdioServerParameters(command=cmd,args=['/home/sean/projects/3d/scripts/blender-mcp/pool_server.py'],env={'BLENDER_MCP_PROJECT_ROOT':'/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2i-isolated-mcp'})
 async with stdio_client(spec) as (read,write):
  async with ClientSession(read,write) as session:
   await session.initialize()
   tools=await session.list_tools()
   for t in tools.tools:
    if any(z in t.name for z in ['scene','code','info','status']):
     print('TOOL',t.name,json.dumps(t.inputSchema,ensure_ascii=False)[:1200])
   print('TOTAL_TOOLS',len(tools.tools))
asyncio.run(main())
