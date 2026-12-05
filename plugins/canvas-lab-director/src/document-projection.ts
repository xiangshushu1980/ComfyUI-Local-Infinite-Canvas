import type {CanvasSnapshot,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
type Op=Parameters<CanvasSessionCapability["transact"]>[0]["ops"][number];
export const documentIdOf=(ref:string)=>ref.replace(/@[1-9][0-9]*$/,"");
export type DocumentKnowledge={ref:string;sha256:string;status:string;owner:string;title:string;body:string;workKind?:string;sources?:{ref:string;object?:string;relation?:string}[];decisionRef?:string};
export function projectDocument(snapshot:CanvasSnapshot,doc:DocumentKnowledge,latestRef=doc.ref):Op[]{
    const identity="document:"+documentIdOf(doc.ref),id="war170-document-"+documentIdOf(doc.ref);
    const old=snapshot.nodes.find(n=>n.id===id);
    if(old&&old.metadata?.businessProjection!==identity)throw Error("投影标识冲突");
    const title=doc.title+" · "+doc.ref+(doc.ref===latestRef?" · 最新":" · 历史");
    const workKind=doc.workKind;
    const sources=workKind?doc.sources??[]:[];
    const detail=workKind?[doc.body,"## 来源与关联",...sources.map(s=>"- "+s.ref+(s.object?":"+s.object:"")+(s.relation?" · "+s.relation:"")), ...(doc.decisionRef?["## 已生效决定",doc.decisionRef]:[])].join("\n\n"):doc.body;
    const metadata={businessProjection:identity,projectionOwner:doc.owner,projectionVersion:doc.ref,projectionLatest:latestRef,projectionStatus:"present",projectionSha:doc.sha256,format:"markdown",status:"success" as const,content:doc.body,...(workKind?{workKind,scriptDetail:detail,projectionDecision:doc.decisionRef??null}:{})};
    const ops:Op[]=[];
    const related=sources.filter(s=>s.relation==="target"||s.relation==="derived").map(s=>snapshot.nodes.find(n=>{
        const m=n.metadata;
        if(s.ref==="S@1")return m?.war170SourceRef==="S@1";
        if(s.ref.startsWith("N@"))return m?.war170Projection===(s.object??"overall");
        return m?.businessProjection==="document:"+documentIdOf(s.ref);
    })).filter((n):n is CanvasSnapshot["nodes"][number]=>!!n&&n.id!==id);
    if(old){
        if(old.title!==title||!Object.entries(metadata).every(([k,v])=>old.metadata?.[k]===v))ops.push({type:"update_node",id,patch:{title},metadata});
    }else{
        const x=Math.max(0,...snapshot.nodes.map(n=>n.position.x+n.width+80));
        const y=related[0]?.position.y??0;
        ops.push({type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:{x,y},width:420,height:350,metadata}});
    }
    if(workKind){
        const edgePrefix="war170-work:"+id+":";
        const edges=[...new Map(related.map(n=>[n.id,{id:edgePrefix+encodeURIComponent(n.id),fromNodeId:n.id,toNodeId:id,kind:"business" as const}])).values()];
        const stale=snapshot.connections.filter(e=>e.kind==="business"&&e.id.startsWith(edgePrefix)&&!edges.some(v=>v.id===e.id));
        if(stale.length)ops.push({type:"delete_connections",ids:stale.map(e=>e.id)});
        for(const edge of edges)if(!snapshot.connections.some(e=>e.kind==="business"&&e.fromNodeId===edge.fromNodeId&&e.toNodeId===edge.toNodeId))ops.push({type:"connect_nodes",connection:edge});
    }
    return ops;
}
