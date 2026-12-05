import type {CanvasSnapshot,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
type Op=Parameters<CanvasSessionCapability["transact"]>[0]["ops"][number];
export const documentIdOf=(ref:string)=>ref.replace(/@[1-9][0-9]*$/,"");
export type DocumentKnowledge={ref:string;sha256:string;status:string;owner:string;title:string;body:string};
export function projectDocument(snapshot:CanvasSnapshot,doc:DocumentKnowledge,latestRef=doc.ref):Op[]{
    const identity="document:"+documentIdOf(doc.ref),id="war170-document-"+documentIdOf(doc.ref);
    const old=snapshot.nodes.find(n=>n.id===id);
    if(old&&old.metadata?.businessProjection!==identity)throw Error("投影标识冲突");
    const title=doc.title+" · "+doc.ref+(doc.ref===latestRef?" · 最新":" · 历史");
    const metadata={businessProjection:identity,projectionOwner:doc.owner,projectionVersion:doc.ref,projectionLatest:latestRef,projectionStatus:"present",projectionSha:doc.sha256,format:"markdown",status:"success" as const,content:doc.body};
    if(old){
        if(old.title===title&&Object.entries(metadata).every(([k,v])=>old.metadata?.[k]===v))return [];
        return [{type:"update_node",id,patch:{title},metadata}];
    }
    const x=Math.max(0,...snapshot.nodes.map(n=>n.position.x+n.width+80));
    return [{type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:{x,y:0},width:420,height:350,metadata}}];
}
