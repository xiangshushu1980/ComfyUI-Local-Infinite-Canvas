"""WAR-96 isolation: existing Blender MCP pool only; no Blender executable or config writes."""
import asyncio
import json
import os
import subprocess
import tomllib
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

P=Path(__file__).resolve().parents[1]
RUN=P
config=tomllib.loads(Path("/home/sean/.codex/config.toml").read_text())["mcp_servers"]["blender"]
assert config["enabled"] is False, "This probe must not mutate global Codex MCP settings"
assert config["args"]==["/home/sean/projects/3d/scripts/blender-mcp/pool_server.py"]
env=dict(os.environ)
env.update({k:str(v) for k,v in config["env"].items()})
env["DISABLE_TELEMETRY"]="1"
params=StdioServerParameters(command=config["command"],args=config["args"],env=env)
report={"task":"WAR-96","transport":"isolated MCP stdio existing Blender pool",
        "changed_mcp_config":False,"blender_executable_direct":False,
        "stage":"INITIALIZED","errors":[]}

def log(stage,msg):
    print("WAR96_X1_MCP",stage,msg,flush=True)

def save_report():
    (RUN/"proxy-mcp-session.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")

async def main():
    log("START", "opening dedicated stdio transport")
    async with stdio_client(params) as (reader,writer):
        log("STDIO_READY", "initializing MCP client")
        async with ClientSession(reader,writer) as session:
            await asyncio.wait_for(session.initialize(),timeout=180)
            log("HANDSHAKE_OK", "listing tools")
            tools=await asyncio.wait_for(session.list_tools(),timeout=45)
            names=[t.name for t in tools.tools]
            info_name=next(n for n in names if n.endswith("get_scene_info"))
            exec_name=next(n for n in names if n.endswith("execute_blender_code"))
            log("TOOLS",str(len(names)))
            result=await asyncio.wait_for(session.call_tool(info_name,{
                "user_prompt":"WAR-96 isolate read-only preflight: freshly leased Blender pool scene, no production project mutation."
            }),timeout=150)
            report["scene_preflight"]={"success":not result.isError,
                "sample":str(result.content)[:800]}
            save_report()
            log("SCENE_PREFLIGHT","success="+str(not result.isError))
            assert not result.isError,"Blender MCP scene query returned error"
            win_path=subprocess.check_output(["wslpath","-w",str(P/"scripts/build_proxy_via_mcp.py")],text=True).strip()
            code="from pathlib import Path\np=Path("+repr(win_path)+")\ng={'__file__':str(p),'__name__':'__main__'}\nexec(compile(p.read_text(encoding='utf8'),str(p),'exec'),g)\n"
            report["stage"]="EXECUTING"
            save_report()
            log("BUILD_CALL_START","CPU static image-guided proxy scaffold, 2 variants x 4 cameras x rgb/depth")
            res=await asyncio.wait_for(session.call_tool(exec_name,{
                "code":code,
                "user_prompt":"WAR-96 approved Plan X, isolated fresh Blender MCP instance, CPU reference box geometry, 2 variants and arbitrary view depth for static room. No people, no GPU, no production scene mutation."
            }),timeout=1200)
            report["execute"]={"success":not res.isError,"sample":str(res.content)[:3800]}
            report["stage"]="TOOL_COMPLETED" if not res.isError else "TOOL_ERROR"
            save_report()
            log("BUILD_CALL_END",report["stage"]+" "+report["execute"]["sample"][:600])
            assert not res.isError and "Error executing code:" not in str(res.content), "Blender MCP execute returned error"

if __name__=="__main__":
    try:
        asyncio.run(main())
    except BaseException as e:
        report["stage"]="CLIENT_ERROR"
        report["errors"].append(type(e).__name__+": "+str(e)[:1000])
        save_report()
        log("ERROR",report["errors"][-1])
        raise
