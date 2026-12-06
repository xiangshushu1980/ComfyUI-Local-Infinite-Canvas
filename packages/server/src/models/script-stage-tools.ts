// WAR-174: stage-specific tools on the existing ToolLoopAgent. The host owns
// private inputs and stage staging; only Coordinator may publish N.
import {createHash} from "node:crypto";
import {z} from "zod";
import {tool,type ToolSet} from "ai";
import {buildScriptDirectory,readScriptRange} from "../../../ai-director/src/director-domain/script-source-directory.js";
import {stageDisposition,stageImpact,stagePayload,scriptStageSteps,scriptStagePlanSha,scriptCheckpointSha,stageCoverage,validateStageCheckpoint,freezeScriptStagePlan} from "../../../ai-director/src/director-domain/script-stage.js";
import {scriptCandidateSchema,scriptCandidatePartInput,mergeScriptDraft,removeScriptDraftRefs,scriptDraftDirectory,type ScriptDraft} from "../../../ai-director/src/director-domain/script-knowledge.js";
import {stageReadProof,stageHostResult,type StageHostInput} from "../../../ai-director/src/director-service/professional-text.js";
import type {DirectorTextSkill,ScriptAnalysisStage} from "./director-text.js";
const sha=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const ns={openai:{namespace:{name:"canvas_1",description:"Current canvas tools"}}};
const collections=["chapters","scenes","events","reveal","gaps","analysis"] as const;
const chapterDraft=scriptCandidateSchema.omit({role:true,domain:true,sourceRef:true,sourceSha:true,approved:true,overall:true,coverage:true});
export type StageDraftState={
    candidate:ScriptDraft;summary?:string;dispositions?:z.infer<typeof stageDisposition>[];impacts?:z.infer<typeof stageImpact>[];
};
export type StageRunState={stageDraft?:StageDraftState;stageReads?:z.infer<typeof stageReadProof>[];stageResult?:z.infer<typeof stageHostResult>;stageDraftSha?:string;stageResume?:{attemptId:string;requestSha:string;draftSha:string};stageBudget?:{maxSteps:number;started:number;completed:number;batches:number;knownInputTokens:number;knownOutputTokens:number;unknownUsageSteps:number}};
export function validateStageHostInput(input:StageHostInput){
    const {plan,source,parent}=input,directory=buildScriptDirectory(source,input.chapters);
    const rebuilt=freezeScriptStagePlan(source,directory,parent,plan.cumulativeKeys.length,{contractSha:plan.contractSha,skills:plan.skills,maxAttemptsPerStage:plan.maxAttemptsPerStage});
    if(scriptStagePlanSha(rebuilt)!==scriptStagePlanSha(plan))throw Error("STAGE_SCOPE_MISMATCH");
    const steps=scriptStageSteps(plan),index=steps.findIndex(s=>s.key===input.taskKey);
    if(index<0||input.attemptOrdinal>plan.maxAttemptsPerStage||input.settled.length!==index||(input.retryOrigin&&input.retryOrigin.ordinal+1!==input.attemptOrdinal))throw Error("STAGE_SEQUENCE_MISMATCH");
    for(const [i,cp] of input.settled.entries()){
        if(cp.taskKey!==steps[i].key)throw Error("STAGE_SEQUENCE_MISMATCH");
        validateStageCheckpoint(cp,plan,source,directory,parent,input.settled.slice(0,i),{taskKey:cp.taskKey,taskId:cp.taskId,attemptId:cp.attemptId,
            requestSha:cp.requestSha,ordinal:cp.attemptOrdinal,baseConfigSha:cp.baseConfigSha,observedReads:cp.payload.stage==="T1"?cp.payload.reads:undefined});
    }
    return {directory,step:steps[index]};
}
function initial(input:StageHostInput,stage:ScriptAnalysisStage):StageDraftState{
    const candidate:ScriptDraft={events:[],reveal:[],gaps:[],analysis:[]};
    if(stage==="T4"){
        const p=input.settled.find(c=>c.payload.stage==="T2")?.payload;
        if(!p||p.stage!=="T2")throw Error("STAGE_INTEGRATION_MISSING");
        const {role,domain,sourceRef,sourceSha,approved,coverage,...rest}=p.candidate;
        return {candidate:structuredClone(rest),impacts:structuredClone(p.impacts)};
    }
    if(stage==="T2"){
        if(input.parent){
            const {role,domain,sourceRef,sourceSha,approved,coverage,...rest}=input.parent.candidate;
            Object.assign(candidate,structuredClone(rest));
        }
        for(const cp of input.settled)if(cp.payload.stage==="T1"){
            for(const k of collections)Object.assign(candidate,{[k]:[...(candidate[k]??[]),...structuredClone(cp.payload.draft[k])]});
        }
    }
    return {candidate};
}
export function stagePrompt(input:StageHostInput){
    const {directory,step}=validateStageHostInput(input);
    return JSON.stringify({stage:step.stage,taskKey:step.key,chapterKey:step.chapterKey,aliasPrefix:step.stage==="T1"?"New"+step.chapterKey+".":undefined,sourceRef:input.plan.sourceRef,sourceSha:input.plan.sourceSha,
        directorySha:input.plan.directorySha,parentRef:input.plan.expectedParent,previousKeys:input.plan.previousKeys,targetKeys:input.plan.targetKeys,
        chapters:directory.chapters.map(({segments,...c})=>c),previous:input.settled.map(c=>({taskKey:c.taskKey,sha256:scriptCheckpointSha(c),summary:c.payload.summary.slice(0,1200)})),
        remaining:scriptStageSteps(input.plan).slice(input.settled.length).map(s=>({key:s.key,stage:s.stage,chapterKey:s.chapterKey})),
        parentSummary:input.parent?{sha256:input.parent.sha256,overall:Object.fromEntries(Object.entries(input.parent.candidate.overall).map(([k,v])=>[k,typeof v==="string"?v.slice(0,600):v])),gaps:input.parent.candidate.gaps.slice(0,20).map(g=>({ref:g.ref,summary:JSON.stringify(g).slice(0,400)}))}:null,
        attempt:input.attemptOrdinal,maxAttempts:input.plan.maxAttemptsPerStage,remainingRetries:input.plan.maxAttemptsPerStage-input.attemptOrdinal});
}
export function stageDefinition(stage:ScriptAnalysisStage,skill:DirectorTextSkill,execution?:{
    input:StageHostInput;taskId:string;attemptId:string;state:StageRunState;save:()=>Promise<unknown>;signal:AbortSignal;
}):{instructions:string;tools:ToolSet}{
    const ctx=execution&&validateStageHostInput(execution.input);
    const live=()=>{
        if(!execution||!ctx)throw Error("STAGE_INPUT_UNAVAILABLE");
        execution.signal.throwIfAborted();return {...execution,...ctx};
    };
    const readCandidate=(value:unknown,collection?:string,ref?:string)=>{
        if(!collection)return value;
        const v=(value as Record<string,unknown>)[collection];
        if(!Array.isArray(v)||!ref)return v;
        const item=v.find(x=>x.ref===ref);if(!item)throw Error("STAGE_OBJECT_UNAVAILABLE");return item;
    };
    const tools:ToolSet={
        stage_directory:tool({description:"读取绑定章的段键和全局 UTF-16 边界；不返回正文。",inputSchema:z.object({chapterKey:z.string()}).strict(),providerOptions:ns,execute:async({chapterKey})=>{
            const x=live();if(!x.input.plan.cumulativeKeys.includes(chapterKey)||stage==="T1"&&x.step.chapterKey!==chapterKey)throw Error("STAGE_READ_SCOPE");
            return x.directory.chapters.find(c=>c.key===chapterKey);
        }}),
        stage_read_range:tool({description:"读取允许的原文范围，返回精确引文及全局行号；程序持久记录实际范围回执。T1 只能读取本章。",inputSchema:z.object({chapterKey:z.string(),start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict(),providerOptions:ns,execute:async({chapterKey,start,end})=>{
            const x=live();if(stage==="T0"||!x.input.plan.cumulativeKeys.includes(chapterKey)||stage==="T1"&&x.step.chapterKey!==chapterKey||end-start>24000)throw Error("STAGE_READ_SCOPE");
            if(x.state.stageResult)throw Error("STAGE_ALREADY_FINALIZED");
            const {text,...raw}=readScriptRange(x.input.source,x.directory,chapterKey,start,end),proof=stageReadProof.parse(raw);
            const receipts=(x.state.stageReads??=[]);receipts.push(proof);
            try{await x.save();}catch(e){receipts.pop();throw e;}
            let line=x.input.source.text.slice(0,start).split("\n").length;
            return {...proof,text,lines:text.split("\n").map(quote=>({line:line++,quote}))};
        }}),
        stage_read_checkpoint:tool({description:"读取已结算阶段检查点，按需指定集合/对象短引用；非正式知识。",inputSchema:z.object({taskKey:z.string(),collection:z.enum([...collections,"overall"]).optional(),ref:z.string().optional()}).strict(),providerOptions:ns,execute:async({taskKey,collection,ref})=>{
            const x=live(),cp=x.input.settled.find(c=>c.taskKey===taskKey);if(!cp)throw Error("STAGE_CHECKPOINT_UNAVAILABLE");
            const p=cp.payload;return collection&&p.stage!=="T0"?readCandidate(p.stage==="T1"?p.draft:p.candidate,collection,ref):p;
        }}),
        stage_read_parent:tool({description:"读取精确父 N，按需指定集合/对象；旧 MD 正文按精确引用后续查询。",inputSchema:z.object({collection:z.enum([...collections,"overall"]).optional(),ref:z.string().optional()}).strict(),providerOptions:ns,execute:async({collection,ref})=>{
            const x=live();return x.input.parent?readCandidate(x.input.parent.candidate,collection,ref):null;
        }}),
        stage_read_draft:tool({description:"读取本阶段暂存目录；必要时读取指定集合或对象。",inputSchema:z.object({collection:z.enum([...collections,"overall"]).optional(),ref:z.string().optional()}).strict(),providerOptions:ns,execute:async({collection,ref})=>{
            const x=live(),d=x.state.stageDraft??initial(x.input,stage);return collection?readCandidate(d.candidate,collection,ref):{...scriptDraftDirectory(d.candidate),...(stage==="T4"?{missingFunctionRefs:[...(d.candidate.chapters??[]),...(d.candidate.scenes??[])].filter(o=>!o.functionRef).map(o=>o.ref)}:{})};
        }}),
        stage_submit:tool({description:"按1–2场分批暂存专业对象，候选同 ref 替换，未提交对象保留。依据给逐字 quote，重复时给全局 line；T1 提交语义覆盖 dispositions；T2/T4 提交完整 impacts。仅显式 finalize=true 完成阶段，绝不发布 N。",inputSchema:z.object({
            candidate:scriptCandidatePartInput.optional().describe("仅本批对象集合；所有 chapters/scenes/events/reveal/gaps/analysis 都放在 candidate 内，不放根层。顶层对象 kind 仅 fact/inference/candidate/unknown。T1 每批建议一场，使用 aliasPrefix；先暂存，最后单独 finalize。"),removeRefs:z.array(z.string()).max(50).optional(),summary:z.string().min(1).max(4000).optional(),
            dispositions:z.array(stageDisposition).optional(),impacts:z.array(stageImpact).optional(),finalize:z.boolean().optional().describe("省略或 false 仅暂存单批；必须显式 true 才能完成阶段，且仅在全部批次接受并核对覆盖后使用。")
        }).strict(),providerOptions:ns,execute:async({candidate,removeRefs,summary,dispositions,impacts,finalize})=>{
            const x=live(),s=x.state;
            if(s.stageResult)return {status:"finalized",sha256:s.stageResult.sha256,committed:false};
            try{
                const d=structuredClone(s.stageDraft??initial(x.input,stage));
                if(stage==="T0"&&(candidate||removeRefs?.length||dispositions||impacts))throw Error("T0_SCOPE_ONLY");
                if(stage==="T1"&&(candidate?.overall||impacts))throw Error("T1_LOCAL_ONLY");
                if((stage==="T2"||stage==="T4")&&dispositions)throw Error("COVERAGE_PROGRAM_OWNED");
                if(removeRefs?.length)d.candidate=removeScriptDraftRefs(d.candidate,removeRefs);
                if(candidate)d.candidate=mergeScriptDraft(x.input.source,d.candidate,candidate);
                if(stage==="T4"){
                    // A function document explicitly scoped to one chapter/scene
                    // binds only that object's functionRef, preserving all L1 fields.
                    for(const a of candidate?.analysis??[]){
                        const doc=a.document;
                        if(doc?.method!=="scene_function")continue;
                        const targets=doc.scope.filter(r=>!r.key&&[...(d.candidate.chapters??[]),...(d.candidate.scenes??[])].some(o=>o.ref===r.object));
                        if(targets.length!==1||doc.scope.length!==1)throw Error("scene_function requires exactly one chapter or scene scope: "+a.ref);
                        const target=[...(d.candidate.chapters??[]),...(d.candidate.scenes??[])].find(o=>o.ref===targets[0].object)!;
                        if(target.functionRef&&target.functionRef!==a.ref)throw Error("function already bound: "+target.ref+" -> "+target.functionRef);
                        target.functionRef=a.ref;
                    }
                }
                if(summary!==undefined)d.summary=summary;
                if(dispositions!==undefined)d.dispositions=dispositions;
                if(impacts!==undefined)d.impacts=impacts;
                const previousDraft=s.stageDraft;s.stageDraft=d;
                const previousBatches=s.stageBudget?.batches;
                if(s.stageBudget)s.stageBudget.batches++;
                try{await x.save();}catch(e){s.stageDraft=previousDraft;if(s.stageBudget&&previousBatches!==undefined)s.stageBudget.batches=previousBatches;throw e;}
                if(!finalize)return {status:"partial",committed:false,directory:scriptDraftDirectory(d.candidate)};
                const {plan,settled,parent,source}=x.input;
                const reads=s.stageReads??[];
                let payload:unknown;
                if(stage==="T0")payload={stage,summary:d.summary,directorySha:plan.directorySha,targetKeys:plan.targetKeys};
                else if(stage==="T1")payload={stage,chapterKey:x.step.chapterKey,summary:d.summary,reads,dispositions:d.dispositions,draft:chapterDraft.parse(d.candidate)};
                else {
                    const full=scriptCandidateSchema.parse({...d.candidate,role:"script",domain:"N",sourceRef:source.ref,sourceSha:source.sha256,approved:false});
                    const coverage=stageCoverage(plan,x.directory,parent,settled,full);
                    payload={stage,summary:d.summary,candidate:{...full,coverage},impacts:d.impacts??[]};
                }
                const parsed=stagePayload.parse(payload);
                validateStageCheckpoint({planSha:scriptStagePlanSha(plan),taskKey:x.step.key,taskId:x.taskId,attemptId:x.attemptId,requestSha:x.input.requestSha,
                    attemptOrdinal:x.input.attemptOrdinal,skillSha:skill.sha256,baseConfigSha:x.input.baseConfigSha,inputs:x.step.dependencies.map(k=>{
                        const cp=settled.find(c=>c.taskKey===k)!;return {taskKey:k,attemptId:cp.attemptId,sha256:scriptCheckpointSha(cp)};
                    }),payload:parsed},plan,source,x.directory,parent,settled,{taskKey:x.step.key,taskId:x.taskId,attemptId:x.attemptId,requestSha:x.input.requestSha,
                        ordinal:x.input.attemptOrdinal,baseConfigSha:x.input.baseConfigSha,observedReads:reads});
                s.stageResult=stageHostResult.parse({payload:parsed,reads,sha256:sha({payload:parsed,reads})});
                try{await x.save();}catch(e){delete s.stageResult;throw e;}
                return {status:"finalized",sha256:s.stageResult.sha256,committed:false};
            }catch(e){return {status:"invalid",committed:false,error:e instanceof Error?e.message.slice(0,1500):"STAGE_INVALID"};}
        }})
    };
    return {instructions:"你是剧本 Agent，执行冻结的 "+stage+" 阶段。当前角色 Skill 及阶段契约已载入。仅使用本阶段工具；不得修改原文、正式知识或创作决定。T0 核对绑定目录；T1 先读取实际范围再提交章级覆盖；T2/T4 的累计候选已从检查点和父版初始化，按需查看和分批修订，不重新生成未变对象。stage_submit(finalize=true) 必须成功后才自然语言汇报；暂存/检查点不是正式保存。\n"+(skill.agentsMarkdown??"")+"\n"+skill.markdown,tools};
}
