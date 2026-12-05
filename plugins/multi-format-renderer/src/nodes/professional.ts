import type {ReadonlyCanvasNode} from "@infinite-canvas/plugin-sdk";
/** The same renderer supports ordinary generation nodes and business views. */
export function isProfessionalView(node:ReadonlyCanvasNode){
    const m=node.metadata;
    return typeof m?.businessProjection==="string"&&m.businessProjection.length>0||typeof m?.war170Projection==="string"||m?.war170ScriptRole==="source";
}
