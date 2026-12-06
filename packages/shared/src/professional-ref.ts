// Public business IDs are independent of internal database keys and snapshot revisions.
export const publicDocumentId=(id:string)=>id.replace(/^(MD|WK|CP|CD)-(?=[1-9][0-9]*$|New)/,"$1");
export const internalDocumentId=(id:string)=>id.replace(/^(MD|WK|CP|CD)(?=[1-9][0-9]*$|New)/,"$1-");
export function publicKnowledgeRef(ref:string):string{
    if(ref==="S@1")return "S.v1";
    return ref.replace(/^(MD|WK|CP)-([1-9][0-9]*)@([1-9][0-9]*)$/,"$1$2.v$3").replace(/^CD-([1-9][0-9]*)$/,"CD$1");
}
export function internalKnowledgeRef(ref:string):string{
    if(ref==="S.v1")return "S@1";
    return ref.replace(/^(MD|WK|CP)([1-9][0-9]*)\.v([1-9][0-9]*)$/,"$1-$2@$3").replace(/^CD([1-9][0-9]*)$/,"CD-$1");
}
export const publicVersionPattern=/^(?:S\.v1|(?:N|(?:CH|SC|EV|RV|GP|AN|MD|WK|CP)[1-9][0-9]*)\.v[1-9][0-9]*)$/;

export function nodeTalkIdentity(ref:string):string|undefined{
    const value=publicKnowledgeRef(ref);
    return publicVersionPattern.test(value)?value.replace(/\.v[1-9][0-9]*$/,""):undefined;
}

export function professionalCanvasNodeRef(node:{metadata?:Record<string,unknown>}):string|undefined{
 const m=node.metadata;
 if(!m||m.projectionStatus==="absent")return;
 const v=String(m.projectionVersion??m.war170Knowledge??"");
 const objectVersion=String(m.scriptObjectVersion??"");
 if(/^(?:N|(?:CH|SC|EV|RV|GP|AN)[1-9][0-9]*)\.v[1-9][0-9]*$/.test(objectVersion))return objectVersion;
 if(m.war170SourceRef==="S@1")return "S.v1";
 if(/^N@[1-9][0-9]*$/.test(v)&&typeof m.war170Projection==="string")return v+":"+m.war170Projection;
 if(/^(?:MD|WK|CP)-[A-Za-z0-9_-]+@[1-9][0-9]*$/.test(v))return publicKnowledgeRef(v);
}
