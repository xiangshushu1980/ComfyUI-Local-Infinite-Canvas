"""WAR-95: ephemeral, isolated MCP client; uses existing pool without changing configs.
Call Blender scene query then execute one scoped candidate command. No Canvas or AI model.
"""
import asyncio, json, os, subprocess, tomllib
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

P=Path(__file__).resolve().parents[1]
RUN=P/"run1"
config=tomllib.loads(Path("/home/sean/.codex/config.toml").read_text())["mcp_servers"]["blender"]
assert config["enabled"] is False, "Don't change global user config for this probe"
assert config["args"] == ["/home/sean/projects/3d/scripts/blender-mcp/pool_server.py"]
env=dict(os.environ)
env.update({k:str(v) for k,v in config["env"].items()})
env["DISABLE_TELEMETRY"]="1"
params=StdioServerParameters(command=config["command"],args=config["args"],env=env)
out={"task":"WAR-95","transport":"isolated mcp stdio -> existing blender pool",
     "globalConfigChanged":False,"tools":[],"status":"STARTED"}
def note():
    (RUN/"mcp-session.json").write_text(json.dumps(out,indent=2,ensure_ascii=False)+"\n")

async def main():
    async with stdio_client(params) as (reader, writer):
        async with ClientSession(reader, writer) as session:
            await session.initialize()
            lst=await session.list_tools()
            names=[t.name for t in lst.tools]
            out["tools"]=sorted(names)
            print("WAR95_MCP_TOOLS",len(names),",".join(x for x in names if "scene" in x or "code" in x or "addon" in x),flush=True)
            scene_tool=next(x for x in names if x.endswith("get_scene_info"))
            exec_tool=next(x for x in names if x.endswith("execute_blender_code"))
            # First actual GUI invocation; pool lease, private Blender.
            info=await asyncio.wait_for(session.call_tool(scene_tool,{"user_prompt":"WAR-95 isolated stage B preflight; read-only"}),timeout=120)
            out["get_scene_info"]={"success":not info.isError,"sample":str(info.content)[:600]}
            print("WAR95_MCP_SCENE_INFO",not info.isError,flush=True)
            note()
            if info.isError:
                out["status"]="FAILED_SCENE_QUERY";note();return
            win_script=subprocess.check_output(["wslpath","-w",str(P/"scripts/patch_via_mcp.py")],text=True).strip()
            # Read file inside the Windows Blender process; compile with __file__ preserved
            code="from pathlib import Path\np=Path("+repr(win_script)+")\ng={'__file__':str(p),'__name__':'__main__'}\nexec(compile(p.read_text(encoding='utf8'),str(p),'exec'),g)\n"
            result=await asyncio.wait_for(session.call_tool(exec_tool,{"code":code,"user_prompt":"WAR-95 approved scoped Shot02 camera patch on new isolated baseline. CPU only, do not modify other objects."}),timeout=160)
            out["execute_blender_code"]={"success":not result.isError,"sample":str(result.content)[:1800]}
            out["status"]="MCP_PATCH_TOOL_RETURNED" if not result.isError else "MCP_PATCH_ERROR"
            print("WAR95_MCP_PATCH_RESULT",out["status"],out["execute_blender_code"]["sample"][:500],flush=True)
            note()

if __name__=="__main__":
    try:
        asyncio.run(main())
    except Exception as e:
        out["status"]="CLIENT_ERROR"
        out["error"]=type(e).__name__+": "+str(e)[:350]
        note()
        print("WAR95_MCP_CLIENT_ERROR",out["error"],flush=True)
