import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import type {ProfessionalSkillLoader} from "./director-text.js";

// Re-read only the selected role's actual files at conversation creation/turn.
// The Director's existing packaged SKILL.md source is src/skills.json.
export function professionalSkillFiles(root:string):ProfessionalSkillLoader{
    return async role=>{
        const dir=join(root,"skills",role+"-skill");
        const [markdown,agentsMarkdown]=await Promise.all([
            role==="director"
                ?readFile(join(root,"src","skills.json"),"utf8").then(raw=>{
                    const text=JSON.parse(raw)["SKILL.md"]?.markdown;
                    if(typeof text!=="string"||!text.trim())throw Error("DIRECTOR_SKILL_UNAVAILABLE");
                    return text;
                })
                :readFile(join(dir,"SKILL.md"),"utf8"),
            readFile(join(dir,"AGENTS.md"),"utf8")
        ]);
        return {markdown,agentsMarkdown,sha256:createHash("sha256").update(markdown).digest("hex")};
    };
}
