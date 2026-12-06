/** One existing Director runtime per canvas, created only on explicit preparation.
 * The registry is internal persistence, not a user-facing project system. */
import {createHash} from "node:crypto";
import {existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {StoryRegistry,type StoryEntry} from "../director-domain/story-registry.js";
import {hash} from "../director-domain/store.js";
import {DirectorRuntime} from "./runtime.js";
import {nativeTextExecutor,nativeScriptStageExecutor,type TextExecutor,type ScriptStageExecutor} from "./professional-text.js";

const valid=(id:string)=>/^[A-Za-z0-9_-]{1,128}$/.test(id);
export class PersonalCanvasPool{
    private readonly root:string;
    private readonly registry:StoryRegistry;
    private readonly workspace:string;
    private readonly runner:{script:string;sha256:string};
    private readonly runtimes=new Map<string,DirectorRuntime>();
    private stopped=false;
    constructor(root:string,private readonly python="python3",private readonly executor:TextExecutor=nativeTextExecutor(),private readonly stageExecutor:ScriptStageExecutor=nativeScriptStageExecutor()){
        this.root=resolve(root);
        this.workspace=join(this.root,"registry");
        mkdirSync(this.workspace,{recursive:true,mode:0o700});
        this.registry=new StoryRegistry(this.workspace);
        this.registry.initialize();
        const script=join(this.root,"deny-runner.py");
        if(!existsSync(script))writeFileSync(script,"raise RuntimeError('execution is disabled in integration test')\n",{flag:"wx",mode:0o600});
        this.runner={script,sha256:hash(readFileSync(script))};
        // Recover existing work (including the original two legacy bindings).
        try{for(const entry of this.registry.list())if(entry.authorityRoot)this.open(entry);}
        catch(e){for(const r of this.runtimes.values())r.close();throw e;}
    }
    lookup=(canvasId:string)=>this.runtimes.get(canvasId);
    private open(entry:StoryEntry){
        if(!entry.authorityRoot)throw Error("canvas authority unavailable");
        const existing=this.runtimes.get(entry.canvasId);
        if(existing)return existing;
        const marker=join(entry.authorityRoot,"director-scope.json");
        const sceneId=existsSync(marker)?JSON.parse(readFileSync(marker,"utf8")).sceneId:"SC-SCRIPT";
        const runtime=new DirectorRuntime(entry.authorityRoot,{projectId:entry.projectId,canvasId:entry.canvasId,sceneId},this.python,undefined,
            {storyWorkspace:this.workspace,professional:true,professionalText:this.executor,scriptStage:this.stageExecutor,workflowRunner:this.runner});
        try{if(!runtime.snapshot().initialized)runtime.initialize();}
        catch(e){runtime.close();throw e;}
        this.runtimes.set(entry.canvasId,runtime);
        return runtime;
    }
    prepare=(canvasId:string)=>{
        if(this.stopped||!valid(canvasId))throw Error("invalid canvas");
        const existing=this.lookup(canvasId);
        if(existing)return existing;
        let entry=this.registry.list().find(e=>e.canvasId===canvasId);
        if(!entry){
            const projectId="canvas-"+createHash("sha256").update(canvasId).digest("hex");
            entry=this.registry.register(projectId,canvasId);
        }
        if(!entry.authorityRoot){
            const root=join(this.root,"stories",entry.projectId);
            mkdirSync(root,{recursive:true,mode:0o700});
            entry=this.registry.bindAuthority(entry.projectId,entry.canvasId,root);
        }
        return this.open(entry);
    };
    async stop(){
        this.stopped=true;
        await Promise.all([...this.runtimes.values()].map(r=>r.stop()));
        this.runtimes.clear();
    }
}
