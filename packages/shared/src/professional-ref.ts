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
