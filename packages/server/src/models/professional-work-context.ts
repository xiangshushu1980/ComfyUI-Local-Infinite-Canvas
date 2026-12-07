import {scriptCandidateSchema,scriptObjectView,type ScriptCandidate} from "../../../ai-director/src/director-domain/script-knowledge.js";
import {publicKnowledgeRef,internalKnowledgeRef,nodeTalkIdentity} from "@infinite-canvas/shared/professional-ref";
import {z} from "zod";
import type {ArchiveThread} from "@infinite-canvas/shared/chat";

export const workContextPrefix="【作品知识上下文】";
export const nodeContextPrefix="【节点知识上下文】";
type Message=ArchiveThread["messages"][number];
const entrySchema=z.object({ref:z.string(),kind:z.string(),sha256:z.string(),status:z.string(),title:z.string().optional(),owner:z.string().optional(),decisionRef:z.string().optional(),workKind:z.string().optional(),sourceSha:z.string().optional()});
type Entry=z.infer<typeof entrySchema>;
const catalogSchema=z.object({entries:z.array(entrySchema)});
const revisionSchema=z.object({objectRef:z.string(),ref:z.string(),status:z.enum(["present","removed"])});
type Revision=z.infer<typeof revisionSchema>;
type Read=(project:string,route:"knowledge/catalog"|"script/objects"|"script/object",input?:Record<string,unknown>)=>Promise<unknown>;
type KnowledgeRead=(project:string,ref:string)=>Promise<{status:string;result?:unknown}>;
const clip=(s:string|undefined,n:number)=>s===undefined?undefined:s.length>n?s.slice(0,n)+"…（截短，按精确引用查询全文）":s;
const latest=(entries:Entry[],kind:string)=>entries.filter(e=>e.kind===kind).at(-1);
const version=(ref:string)=>Number(ref.split("@").at(-1));
const presentDocument=(entries:Entry[],identity:string)=>entries.filter(e=>e.kind==="document"&&nodeTalkIdentity(publicKnowledgeRef(e.ref))===identity).sort((a,b)=>version(a.ref)-version(b.ref)).at(-1);
const compactEntry=(e:Entry|undefined)=>e?{ref:e.ref,status:e.status}:null;
const msg=(prefix:string,data:unknown):Message=>({role:"user",content:prefix+"\n"+JSON.stringify(data)});
export function missingContext(messages:Message[],message:Message){
    const content=message.content;
    if(typeof content!=="string")return true;
    const prefix=content.split("\n",1)[0]+"\n";
    for(let i=messages.length-1;i>=0;i--){const m=messages[i];if(m.role==="user"&&typeof m.content==="string"&&m.content.startsWith(prefix))return m.content!==content;}
    return true;
}
type Cached={key:string;snapshotRef?:string;snapshotSha?:string;message:Message;candidate?:ScriptCandidate;revisions:Revision[];nodeMessages:Map<string,Message>};
/** Derived, bounded, disposable cache. Check the authoritative catalog on every use.
 * Cache never owns source text, credentials, chat, or formal knowledge writes. */
export class ProfessionalWorkContext {
    private projects=new Map<string,Cached>();
    constructor(private read:Read,private knowledgeRead:KnowledgeRead){}
    async load(project:string){
        const parsed=catalogSchema.safeParse(await this.read(project,"knowledge/catalog"));
        if(!parsed.success)return {entries:[] as Entry[],cache:undefined,message:msg(workContextPrefix,{status:"unavailable",note:"当前权威作品知识不可用；历史消息不代表当前事实，必要时使用知识查询工具核实。"})};
        const entries=parsed.data.entries;
        const source=latest(entries,"source"),n=latest(entries,"script");
        const key=JSON.stringify([compactEntry(source),source?.sha256,compactEntry(n),n?.sha256]);
        let cache=this.projects.get(project);
        if(cache?.key===key){this.projects.delete(project);this.projects.set(project,cache);return {entries,cache,message:cache.message};}
        let candidate:ScriptCandidate|undefined,revisions:Revision[]=[];
        if(n&&cache?.snapshotRef===n.ref&&cache.snapshotSha===n.sha256){
            candidate=cache.candidate;revisions=cache.revisions;
        }else if(n){
            const [r,objects]=await Promise.all([this.knowledgeRead(project,n.ref),this.read(project,"script/objects",{snapshotRef:n.ref})]);
            const body=z.object({ref:z.string(),sha256:z.string(),body:scriptCandidateSchema}).safeParse(r.result);
            const idx=z.array(revisionSchema).safeParse(objects);
            if(r.status!=="available"||!body.success||body.data.ref!==n.ref||body.data.sha256!==n.sha256||!idx.success)
                return {entries,cache:undefined,message:msg(workContextPrefix,{status:"unavailable",source:compactEntry(source),knowledge:compactEntry(n),note:"正式快照读取未确认；不要将历史分析当当前事实。"})};
            candidate=body.data.body;revisions=idx.data;
        }
        const refs=new Map(revisions.filter(r=>r.status==="present").map(r=>[r.objectRef,r.ref]));
        const ref=(id:string)=>refs.get(id)??id;
        const functionSummary=(id:string|undefined,legacy?:string)=>{
            const a=candidate?.analysis.find(a=>a.ref===id);
            const d=a?.document;
            return {conclusion:clip(a?.text??legacy,100),kind:a?.kind,analysisRef:id?ref(id):undefined,documentRef:d?.status==="bound"?publicKnowledgeRef(d.ref):undefined};
        };
        const summary=candidate?{
            overall:{ref:ref("N"),...Object.fromEntries(Object.entries(candidate.overall).map(([k,v])=>[k,clip(v,240)]))},
            coverage:candidate.coverage?{analyzedThrough:candidate.coverage.chapters.at(-1)?.range.end,sourceLength:candidate.coverage.sourceLength,chapterCount:candidate.chapters.length}:null,
            analyzedSource:candidate.sourceRef,
            chapters:candidate.chapters.slice(0,8).map(c=>({ref:ref(c.ref),title:clip(c.title,70),function:functionSummary(c.functionRef,c.function),sceneCount:c.scenes.length})),
            scenes:candidate.scenes.slice(0,12).map(s=>({ref:ref(s.ref),chapter:ref(s.chapter),title:clip(s.title,70),mode:s.narrativeMode,function:functionSummary(s.functionRef,s.turn)})),
            gaps:candidate.gaps.slice(0,4).map(g=>({ref:ref(g.ref),kind:g.kind,text:clip(g.text,100)})),
            counts:{chapters:candidate.chapters.length,scenes:candidate.scenes.length,gaps:candidate.gaps.length,events:candidate.events.length,reveals:candidate.reveal.length},
        }:undefined;
        const message=msg(workContextPrefix,{status:n?(n.status==="candidate"?"published":"historical_or_disputed"):source?"not_analyzed":"no_source",source:compactEntry(source),knowledge:compactEntry(n),summary,note:"这是当前正式分析的有限摘要（分析可能有错，不是原文事实证明）。目录、精确版本、依据和原文通过 knowledge_catalog / knowledge_read / knowledge_query 按需读取。省略项不等于不存在；较长列表只展示前若干项。"});
        cache={key,snapshotRef:n?.ref,snapshotSha:n?.sha256,message,candidate,revisions,nodeMessages:new Map()};
        // One current version per project; bound inactive projects, no disk cache.
        this.projects.delete(project);this.projects.set(project,cache);
        if(this.projects.size>12)this.projects.delete(this.projects.keys().next().value!);
        return {entries,cache,message};
    }
    async node(project:string,initialRef:string,loaded:Awaited<ReturnType<ProfessionalWorkContext["load"]>>,exact=false):Promise<Message>{
        const id=nodeTalkIdentity(initialRef)!;
        const {entries,cache}=loaded;
        if(!cache)return msg(nodeContextPrefix,{identity:id,initialRef,status:"unavailable",note:"当前版本未确认；按精确历史引用查证，不假定仍是当前事实。"});
        const revision=cache.revisions.find(r=>r.objectRef===id);
        const doc=presentDocument(entries,id);
        const src=id==="S"?latest(entries,"source"):undefined;
        const currentRef=revision?.ref??(doc?publicKnowledgeRef(doc.ref):src?publicKnowledgeRef(src.ref):undefined);
        const target=exact?initialRef:currentRef;
        const currentStatus=revision?.status??(currentRef?"present":"unavailable");
        const cacheKey=JSON.stringify([id,initialRef,target,currentRef,currentStatus,doc?.sha256,doc?.status,doc?.decisionRef]);
        const prior=cache.nodeMessages.get(cacheKey);if(prior)return prior;
        let body:unknown,related:unknown,readStatus="available";
        const c=cache.candidate;
        if(!target||(!exact&&currentStatus==="removed"))readStatus=currentStatus;
        else if(id==="S"){body={note:"原文不预加载，按源版本使用 knowledge_read；S.v1 可用 script_source。"};}
        else if(revision&&target===revision.ref&&revision.status==="present"&&c){
            const value=scriptObjectView(c,id==="N"?"overall":id);
            body=id==="N"?{note:"使用同一知识版本的作品总览；无需重复加载。"}:value;
            const analysis=c.analysis.find(a=>a.ref===id);
            const scope=analysis?.document?.scope.map(r=>r.object)??[];
            const scene=c.scenes.find(s=>s.ref===id||scope.includes(s.ref))||c.scenes.find(s=>s.ref===c.events.find(e=>e.ref===id)?.scene)||c.scenes.find(s=>s.ref===c.reveal.find(e=>e.ref===id)?.scene);
            const chapter=c.chapters.find(ch=>ch.ref===id||ch.ref===scene?.chapter||scope.includes(ch.ref));
            const ref=(key:string)=>cache.revisions.find(r=>r.objectRef===key)?.ref??key;
            const scenes=scene?[scene.ref]:chapter?.scenes??[];
            const func=analysis??c.analysis.find(a=>a.ref===(scene?.functionRef??chapter?.functionRef));
            const doc=func?.document;
            const own=c.events.find(e=>e.ref===id)??c.reveal.find(e=>e.ref===id)??c.gaps.find(e=>e.ref===id)??analysis;
            const evidence=(own?.evidence??(scene?.ref===id?scene.evidence:func?.evidence)??[]).slice(0,3).map(e=>({start:e.start,end:e.end,quote:clip(e.quote,180)}));
            related={chapter:chapter&&ref(chapter.ref),scenes:scenes.slice(0,12).map(ref),events:c.events.filter(e=>scenes.includes(e.scene)).slice(0,12).map(e=>ref(e.ref)),reveals:c.reveal.filter(e=>scenes.includes(e.scene)).slice(0,8).map(e=>ref(e.ref)),analysis:func?{ref:ref(func.ref),kind:func.kind,conclusion:clip(func.text,240),documentRef:doc?.status==="bound"?publicKnowledgeRef(doc.ref):undefined}:undefined,source:c.sourceRef,evidence};
            // Prefer compact scene facts and separately addressable exact evidence/analysis.
            if(scene?.ref===id)body={title:scene.title,location:scene.location,storyTime:scene.storyTime,mode:scene.narrativeMode,mentions:scene.details?.mentions.slice(0,8).map(m=>({surface:clip(m.surface,80),category:m.category,role:clip(m.role,80)})),perspectives:scene.details?.perspectives.slice(0,3).map(p=>clip(p.access,160))};
        }else if(revision&&target!==revision.ref){
            // Historical target is read exactly, not substituted with the latest body.
            const old=z.object({ref:z.string(),snapshotRef:z.string(),status:z.enum(["present","removed"]),body:z.unknown()}).safeParse(await this.read(project,"script/object",{ref:target}));
            if(old.success&&old.data.ref===target){
                readStatus=old.data.status==="present"?"available":"removed";
                body=old.data.body;related={snapshotRef:old.data.snapshotRef,note:"历史对象，相关依据须按其快照及精确版本核对。"};
            }else readStatus="unavailable";
        }else if(doc||/^(MD|WK|CP)/.test(id)){
            const r=await this.knowledgeRead(project,internalKnowledgeRef(target));
            if(r.status==="available"){
                const d=r.result as {body?:unknown;sources?:unknown;title?:string;status?:string;recycledAt?:number};
                body={title:d.title,status:d.recycledAt?"recycled":d.status,markdown:d.body,decisionRef:doc?.decisionRef};
                const sourceRows=z.array(z.object({ref:z.string(),object:z.string().optional(),relation:z.string().optional(),anchor:z.object({start:z.number(),end:z.number(),quote:z.string()}).optional()})).catch([]).parse(d.sources);
                const bound=c?.analysis.find(a=>a.document?.status==="bound"&&a.document.ref===internalKnowledgeRef(target));
                const exactRef=(key:string)=>cache.revisions.find(r=>r.objectRef===key)?.ref??key;
                related={sources:sourceRows.slice(0,5).map(x=>({...x,ref:publicKnowledgeRef(x.ref),anchor:x.anchor?{...x.anchor,quote:clip(x.anchor.quote,180)}:undefined})),sourceCount:sourceRows.length,
                    analysis:bound?{ref:exactRef(bound.ref),scope:bound.document?.scope.slice(0,8).map(r=>({...r,object:exactRef(r.object)})),dependencies:bound.document?.dependencies.slice(0,8).map(r=>({...r,object:exactRef(r.object)}))}:undefined};
            }else readStatus=r.status;
        }else readStatus="unavailable";
        // Keep exact target/related references outside the bounded preview. The
        // preview is descriptive text, never a partial JSON contract or proof.
        const raw=body===undefined?undefined:typeof body==="string"?body:JSON.stringify(body);
        const result=msg(nodeContextPrefix,{identity:id,originalRef:initialRef,targetRef:target??null,currentRef:currentRef??null,currentStatus,readStatus,knowledge:cache.snapshotRef,preview:clip(raw,1600),related,note:"当前与历史版本严格区分；若询问旧版，按其精确引用读取。预览省略内容须查询 knowledge_read / knowledge_query，依据原文核对；不自动更改权威知识。"});
        if(readStatus==="available"||readStatus==="removed"){
            if(cache.nodeMessages.size>=64)cache.nodeMessages.delete(cache.nodeMessages.keys().next().value!);
            cache.nodeMessages.set(cacheKey,result);
        }
        return result;
    }
}
