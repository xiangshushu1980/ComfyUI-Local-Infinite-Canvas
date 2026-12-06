import type {ReadonlyCanvasNode} from "@infinite-canvas/plugin-sdk";
/** The same renderer supports ordinary generation nodes and business views. */
export function isProfessionalView(node:ReadonlyCanvasNode){
    const m=node.metadata;
    return typeof m?.businessProjection==="string"&&m.businessProjection.length>0||typeof m?.war170Projection==="string"||m?.war170ScriptRole==="source";
}

export type ProfessionalKind="source"|"overall"|"chapter"|"scene"|"document"|"work"|"candidate";
export function professionalKind(node:ReadonlyCanvasNode):ProfessionalKind|undefined{
    const m=node.metadata;
    if(m?.war170ScriptRole==="source"||m?.businessProjection==="source:S")return "source";
    if(m?.scriptObjectKind==="overall"||m?.war170Projection==="overall")return "overall";
    if(m?.scriptObjectKind==="chapter")return "chapter";
    if(m?.scriptObjectKind==="scene")return "scene";
    if(typeof m?.businessProjection==="string"&&m.businessProjection.startsWith("document:"))return m.workKind==="work"?"work":m.workKind==="candidate"?"candidate":"document";
}
export function professionalHeading(node:ReadonlyCanvasNode){
    const kind=professionalKind(node),m=node.metadata,version=String(m?.projectionVersion??"");
    const identity=kind==="chapter"||kind==="scene"?String(m?.war170Projection??""):version;
    const objectVersion=typeof m?.scriptObjectVersion==="string"?m.scriptObjectVersion:"";
    const ref=objectVersion?objectVersion.replace(/\.v([0-9]+)$/," · V$1"):identity.replace(/^(MD|WK|CP)-([1-9][0-9]*)@([1-9][0-9]*)$/,"$1$2 · V$3").replace(/^S@1$/,"S · V1");
    let title=node.title.trim();
    if((kind==="chapter"||kind==="scene")&&identity&&title.startsWith(identity+" · "))title=title.slice(identity.length+3);
    if(kind==="overall"||kind==="document"||kind==="work"||kind==="candidate")title=title.replace(/ · (最新|历史)$/,"");
    if(version&&title.endsWith(" · "+version))title=title.slice(0,-version.length-3);
    if(kind==="source")title=title.replace(/ · 剧本原文$/,"");
    return {kind,title:title||node.title||"未命名",ref};
}
/** Omit only a verified duplicate leading Markdown heading, never source text or unrelated headings. */
export function professionalBody(node:ReadonlyCanvasNode,source:string){
    const {kind,title}=professionalHeading(node);
    if(!kind||kind==="source")return source;
    const first=/^#\s+([^\r\n]+)\r?\n(?:\r?\n)?/.exec(source);
    if(!first)return source;
    const version=String(node.metadata?.projectionVersion??"");
    const label=first[1].trim();
    if(label===title||kind==="overall"&&(label==="剧本分析成果"||label==="叙事总览 · "+version))return source.slice(first[0].length);
    return source;
}
