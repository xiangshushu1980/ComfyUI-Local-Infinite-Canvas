import {readFileSync,realpathSync,lstatSync,existsSync} from "node:fs";
import {join,resolve} from "node:path";
import {ServiceStore,preflightDirector} from "./runtime.js";
import {StoryRegistry} from "../director-domain/story-registry.js";
import {hash} from "../director-domain/store.js";
import type {QueryKind,ListQuery} from "../director-domain/business-query.js";
import type {ShortScope} from "../director-domain/business-resolver.js";
type Scope={projectId:string;canvasId:string;sceneId:string};
type ContextInput={kind:"resume"|"source"|"version"|"gate"|"take";ref?:string};
type FileRef={sha256:string;bytes:number};
type Manifest={scope:Scope&{storyRef:string;sceneRef:string};files:Record<string,FileRef>};
const allowedSource=/^(?:sources\/[A-Za-z0-9_.-]+\.md|evidence\/(?:story\.txt|R2-package\.json|V[12]-(?:prompt\.txt|handoff\.json)|take-assessments\.json|gate-R2\.json))$/;
/** Explicitly bound, schema-current Story reader. No DirectorRuntime, scheduler, execution
 * adapters or credentials. The copied historical Story is never opened for writes. */
export class StoryReadView {
    private readonly store:ServiceStore;
    private readonly registry:StoryRegistry;
    private readonly scope:Scope;
    private readonly resumeRoot:string;
    private readonly manifestSha:string;
    constructor(options:{storyRoot:string;registryRoot:string;scope:Scope;resumeRoot:string;manifestSha:string;python:string}){
        this.scope={...options.scope};this.resumeRoot=realpathSync(options.resumeRoot);this.manifestSha=options.manifestSha;
        this.registry=new StoryRegistry(options.registryRoot);
        const root=realpathSync(options.storyRoot);
        this.registry.assertAuthority(this.scope.projectId,this.scope.canvasId,root);
        this.store=new ServiceStore(root,{user:{},reviewer:{},resource:{}},preflightDirector(options.python),{bindings:[],readOnly:true});
        try {if(!this.store.hasProject(this.scope))throw Error("Story not initialized");this.bindingForCanvas(this.scope.canvasId);}
        catch(e){this.store.close();throw e;}
    }
    close(){this.store.close();}
    bindingForCanvas(canvasId:string){
        if(canvasId!==this.scope.canvasId)throw Error("Canvas scope mismatch");
        this.store.assertScope(this.scope);return {...this.scope};
    }
    private checked(input:{projectId?:string;canvasId:string;sceneId?:string}):ShortScope{
        this.bindingForCanvas(input.canvasId);
        if(input.projectId!==undefined&&input.projectId!==this.scope.projectId||input.sceneId!==undefined&&input.sceneId!==this.scope.sceneId)throw Error("Story scope mismatch");
        return {...this.scope,registry:this.registry};
    }
    listBusiness(input:{projectId?:string;canvasId:string;sceneId?:string}&ListQuery){return this.store.listBusiness(this.checked(input),input);}
    resolveBusiness(input:{projectId:string;canvasId:string;sceneId?:string;ref:string;expected?:QueryKind}){
        const identity=this.store.resolveBusiness(this.checked(input),input.ref,input.expected);
        return {identity,sha256Kind:identity.sha256?(identity.kind==="plan"?"canonical-plan":identity.kind==="batch"||identity.kind==="blocking"?"frozen-manifest":identity.kind==="take"?"media":"version-blob"):undefined,observationOnly:true,authorityGranted:false};
    }
    inspectBusiness(input:{projectId:string;canvasId:string;sceneId?:string;ref:string;expected?:QueryKind}){return this.store.inspectBusiness(this.checked(input),input.ref,input.expected);}
    private identity(ref:string){return this.store.resolveBusiness({...this.scope,registry:this.registry},ref);}
    private version(ref:string){
        const r=this.identity(ref);
        if(!["plan","shot","segment"].includes(r.kind)||!r.objectId||!r.versionId)throw Error("exact creative version required");
        if(r.kind!=="plan"&&!/\.V[1-9][0-9]*$/.test(ref))throw Error("explicit version required");
        const b=this.store.readVersion({projectId:this.scope.projectId,objectId:r.objectId,versionId:r.versionId});
        if(b.length>512*1024)throw Error("version exceeds read limit");
        return {identity:r,sha256:hash(b),raw:b.toString("utf8"),current:this.store.current(this.scope.projectId,r.objectId)?.versionId===r.versionId};
    }
    private readLocal(name:string,entry:FileRef){
        const p=resolve(this.resumeRoot,name);
        if(!p.startsWith(this.resumeRoot+"/")||realpathSync(p)!==p||!lstatSync(p).isFile()||entry.bytes>512*1024)throw Error("invalid Resume file");
        const b=readFileSync(p);
        if(b.length!==entry.bytes||hash(b)!==entry.sha256)throw Error("Resume integrity mismatch");
        return b.toString("utf8");
    }
    private manifest(){
        const p=join(this.resumeRoot,"manifest.json");
        if(realpathSync(p)!==p||!lstatSync(p).isFile())throw Error("invalid manifest");
        const b=readFileSync(p);
        if(hash(b)!==this.manifestSha)throw Error("Resume manifest mismatch");
        const m=JSON.parse(b.toString()) as Manifest;
        const inventory=this.listBusiness({...this.scope});
        if(m.scope.projectId!==this.scope.projectId||m.scope.canvasId!==this.scope.canvasId||m.scope.sceneId!==this.scope.sceneId||m.scope.storyRef!==inventory.binding.storyShortId||m.scope.sceneRef!==inventory.binding.sceneShortId)throw Error("Resume scope mismatch");
        return m;
    }
    context(canvasId:string,input:ContextInput){
        this.bindingForCanvas(canvasId);
        if(input.kind==="resume"){
            if(input.ref!==undefined)throw Error("Resume uses bound scope");
            if(!existsSync(join(this.resumeRoot,"manifest.json")))return {status:"missing",provenance:"no Resume manifest; current work request is unknown; query Story only"};
            const m=this.manifest();
            const request=JSON.parse(this.readLocal("request.json",m.files["request.json"]));
            if(JSON.stringify(request.scope)!==JSON.stringify(m.scope))throw Error("Resume request scope mismatch");
            const checks=Object.entries(request.basisRefs as Record<string,{versionId:string;sha256:string;role:string}>).map(([ref,basis])=>{
                try {
                    const r=this.identity(ref);
                    if(!r.objectId||!r.versionId)throw Error("no version");
                    const raw=this.store.readVersion({projectId:this.scope.projectId,objectId:r.objectId,versionId:r.versionId});
                    const current=r.kind==="take"?this.store.takeViews(this.scope.projectId).find(t=>t.attemptId===r.attemptId)?.applicable===true:this.store.current(this.scope.projectId,r.objectId)?.versionId===r.versionId;
                    const exact=r.versionId===basis.versionId&&hash(raw)===basis.sha256;
                    return {ref,role:basis.role,exact,current,stale:!exact||(basis.role.startsWith("current-")&&!current)};
                }catch{return {ref,role:basis.role,exact:false,current:false,stale:true};}
            });
            return {status:checks.some(c=>c.stale)?"stale":"available",request,checks,stale:checks.some(c=>c.stale),manifestSha256:this.manifestSha,provenance:"validation fixture; not current user authorization or automatic persistence",sources:Object.keys(m.files).filter(k=>allowedSource.test(k))};
        }
        if(!input.ref)throw Error("explicit reference required");
        if(input.kind==="source"){
            const m=this.manifest(),name=input.ref;
            if(!allowedSource.test(name)||!Object.hasOwn(m.files,name))throw Error("source not allowlisted");
            return {file:name,sha256:m.files[name].sha256,content:this.readLocal(name,m.files[name]),provenance:"frozen Resume source; recheck Story current state"};
        }
        if(input.kind==="version")return this.version(input.ref);
        const r=this.identity(input.ref);
        if(input.kind==="gate"){
            if(r.kind!=="plan"||!r.objectId||!r.versionId)throw Error("Plan reference required");
            return {identity:r,gate:this.store.gate({projectId:this.scope.projectId,objectId:r.objectId,versionId:r.versionId})};
        }
        if(r.kind!=="take"||!r.attemptId)throw Error("Take reference required");
        const t=this.store.takeViews(this.scope.projectId).find(t=>t.attemptId===r.attemptId);
        if(!t)throw Error("Take not found");
        const choiceForThisTake="history" in t&&t.history?.some(h=>h.takeId===t.objectId&&h.takeVersionId===t.versionId)===true;
        return {identity:r,take:t,choiceForThisTake};
    }
}
