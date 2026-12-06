import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import type {ProfessionalSkillLoader,ScriptAnalysisStage} from "./director-text.js";

export const scriptMethodNames=["fact-analysis","temporal-analysis","narrative-analysis","character-arc","perspective-reveal","motif-theme"] as const;
export type ScriptMethodName=typeof scriptMethodNames[number];
const required:Record<ScriptAnalysisStage,readonly ScriptMethodName[]>={
    T0:[],T1:["fact-analysis","temporal-analysis","perspective-reveal"],
    T2:["fact-analysis","temporal-analysis","narrative-analysis","perspective-reveal"],
    T4:["narrative-analysis","character-arc","perspective-reveal","motif-theme","temporal-analysis"]
};
const digest=(text:string)=>createHash("sha256").update(text).digest("hex");
export async function readScriptMethod(root:string,name:ScriptMethodName){
    if(!scriptMethodNames.includes(name))throw Error("SCRIPT_METHOD_UNKNOWN");
    const markdown=await readFile(join(root,"skills","script-skill","methods",name+".md"),"utf8");
    if(!markdown.trim())throw Error("SCRIPT_METHOD_EMPTY");
    return {name,markdown,sha256:digest(markdown)};
}
// Default calls retain D6 instruction bytes. Stage selection belongs to the host,
// not the model; the effective configuration hashes the composed instructions.
export function professionalSkillFiles(root:string):ProfessionalSkillLoader{
    return async (role,stage)=>{
        if(stage&&(role!=="script"||!Object.hasOwn(required,stage)))throw Error("SCRIPT_STAGE_INVALID");
        const dir=join(root,"skills",role+"-skill");
        const agentsMarkdown=await readFile(join(dir,"AGENTS.md"),"utf8");
        let markdown:string;
        if(role==="director"){
            const raw=await readFile(join(root,"src","skills.json"),"utf8");
            const content=JSON.parse(raw)["SKILL.md"]?.markdown;
            if(typeof content!=="string"||!content.trim())throw Error("DIRECTOR_SKILL_UNAVAILABLE");
            markdown=content;
        }else if(role==="script"&&stage){
            const [core,contract,...methods]=await Promise.all([
                readFile(join(dir,"SKILL.md"),"utf8"),
                readFile(join(dir,"contracts",stage+".md"),"utf8"),
                ...required[stage].map(name=>readScriptMethod(root,name).then(m=>m.markdown))
            ]);
            if([core,contract,...methods].some(x=>!x.trim()))throw Error("SCRIPT_STAGE_SKILL_EMPTY");
            markdown=[core,contract,...methods].join("\n\n");
        }else{
            const path=join(dir,"SKILL.md");
            markdown=role==="script"
                ?await readFile(join(dir,"contracts","d6-legacy.md"),"utf8").catch((e:NodeJS.ErrnoException)=>{if(e.code!=="ENOENT")throw e;return readFile(path,"utf8");})
                :await readFile(path,"utf8");
        }
        return {markdown,agentsMarkdown,sha256:digest(markdown)};
    };
}
