/** Record explicit task/tool targets only. An unrestricted canvas inventory
 * read does not make every node a work target. IDs are filtered by the UI. */
export function operationTargets(name:string,input:unknown):string[]{
    const v=input as any;
    const ids:unknown[]=[];
    const ref=(r:unknown)=>{
        if(r==="S@1")ids.push("source:S");
        else if(typeof r==="string"&&/^N@[1-9][0-9]*$/.test(r))ids.push("script:overall");
        else if(typeof r==="string"&&/^(?:MD|WK|CP)-[A-Za-z0-9_-]+(?:@[1-9][0-9]*)?$/.test(r))ids.push("document:"+r.replace(/@[1-9][0-9]*$/,""));
    };
    if(name==="script_source"||name==="script_candidate_stage")ids.push("source:S");
    if(name==="candidate_apply"){ref(v?.candidateRef);if(typeof v?.target==="string")ids.push("script:"+v.target);}
    if(name==="script_candidate_revise")for(const p of v?.patches??[]){if(p.kind==="overall")ids.push("script:overall");else if(typeof p.ref==="string")ids.push("script:"+p.ref);}
    if(name==="knowledge_read"){if(typeof v?.object==="string"&&v.object!=="directory"&&v.object!=="overall"&&typeof v?.ref==="string"&&v.ref.startsWith("N@"))ids.push("script:"+v.object);else if(v?.object!=="directory")ref(v?.ref);}
    if(name==="knowledge_document_save"||name==="professional_work_save")ref(v?.documentId);
    if(name==="script_present"){if(v?.ref)ref(v.ref);else ids.push("script:overall");}
    if(name==="canvas_get_nodes"||name==="canvas_get_state"){if(Array.isArray(v?.ids))ids.push(...v.ids);if(v?.groupId)ids.push(v.groupId);}
    if(name==="canvas_apply_ops")for(const op of v?.ops??[]){
        if(op.type==="move_nodes")ids.push(...(op.items??[]).map((x:any)=>x.id));
        if(["group_nodes","ungroup_nodes","select_nodes","delete_node"].includes(op.type))ids.push(...(op.ids??[]),op.id);
        if(op.type==="set_group_members")ids.push(op.groupId,...(op.nodeIds??[]));
    }
    return [...new Set(ids.filter((x):x is string=>typeof x==="string"&&!!x))];
}
export function operationResultTargets(name:string,output:unknown):string[]{
    const v=output as any;
    if(name==="canvas_create_text_nodes")return Array.isArray(v?.createdNodeIds)?v.createdNodeIds.filter((id:unknown)=>typeof id==="string"):[];
    if(name==="professional_work_save"&&typeof v?.ref==="string")return ["document:"+v.ref.replace(/@[1-9][0-9]*$/,"")];
    if(name==="script_present")return Array.isArray(v?.nodeIds)?v.nodeIds.filter((id:unknown)=>typeof id==="string"):[];
    return [];
}
