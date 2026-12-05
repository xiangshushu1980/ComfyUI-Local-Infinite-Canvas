import type { CanvasNodeData, CanvasGraph } from "../schema/canvas.js";

/** Managed professional presentation identity is independent of data version.
 * Legacy Script cards are recognized until their next normal refresh. */
export function projectionIdentity(node: {readonly metadata?: Readonly<Record<string,unknown>>}):string|undefined {
    const m=node.metadata;
    if(typeof m?.businessProjection==="string"&&m.businessProjection)return m.businessProjection;
    if(typeof m?.war170Projection==="string"&&m.war170Projection)return "script:"+m.war170Projection;
    if(m?.war170ScriptRole==="source")return "source:S";
    return undefined;
}
export function assertProjectionIntegrity(before:CanvasGraph,after:CanvasGraph){
    const next=new Map(after.nodes.map(n=>[n.id,n]));
    const seen=new Set<string>();
    for(const n of after.nodes){
        const key=projectionIdentity(n);
        if(key){if(seen.has(key))throw Error("PROJECTION_ID_EXISTS");seen.add(key);}
    }
    for(const n of before.nodes){
        const key=projectionIdentity(n);if(!key)continue;
        const current=next.get(n.id);
        if(!current||projectionIdentity(current)!==key)throw Error("PROJECTION_PROTECTED");
    }
}
/** A professional data change is not a layout undo operation. */
export function projectionDataChanged(before:CanvasGraph,after:CanvasGraph){
    const old=new Map(before.nodes.map(n=>[n.id,n]));
    return after.nodes.some(n=>{
        if(!projectionIdentity(n))return false;
        const p=old.get(n.id);
        return !p||projectionIdentity(p)!==projectionIdentity(n)||p.title!==n.title||p.metadata?.content!==n.metadata?.content||p.metadata?.projectionVersion!==n.metadata?.projectionVersion||p.metadata?.projectionStatus!==n.metadata?.projectionStatus||p.metadata?.war170KnowledgeSha!==n.metadata?.war170KnowledgeSha;
    });
}
