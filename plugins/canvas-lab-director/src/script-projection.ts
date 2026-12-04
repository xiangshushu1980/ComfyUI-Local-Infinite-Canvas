import type {CanvasSnapshot,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
type Op=Parameters<CanvasSessionCapability["transact"]>[0]["ops"][number];
type Knowledge={
  ref:string;sha256:string;status?:string;
  candidate:{
    sourceSha?:string;
    overall:{story:string;theme:string;arc:string;structure:string;reveal:string};
    chapters:{ref:string;title:string;function:string;scenes:string[]}[];
    scenes:{ref:string;chapter:string;title:string;location:string;seconds:number;goal:string;conflict:string;turn:string;inState:string;outState:string;continuity:string;evidence:{quote:string;start:number;end:number}[]}[];
    events:{ref:string;kind:string;text:string;scene:string;causes:string[]}[];
    reveal:{ref:string;kind:string;text:string;scene:string}[];
    gaps:{ref:string;kind:string;text:string}[];
    analysis:{ref:string;kind:string;text:string}[];
  };
};
export type ScriptKnowledge=Knowledge;
const key=(ref:string)=>"war170-script-"+ref;
export function projectScript(snapshot:CanvasSnapshot,sourceNodeId:string,knowledge:Knowledge):Op[]{
    const nodes=new Map(snapshot.nodes.map(n=>[n.id,n]));
    const source=nodes.get(sourceNodeId);if(!source)throw Error("找不到原文节点");
    const k=knowledge.candidate,ops:Op[]=[];
    const label=knowledge.status==="disputed"?"争议成果":knowledge.status==="superseded"?"历史成果":"候选";
    const x=Math.max(source.position.x+source.width+100,...snapshot.nodes.filter(n=>!n.id.startsWith("war170-script-")).map(n=>n.position.x+n.width+80));
    const y=source.position.y;
    function card(ref:string,title:string,content:string,dx:number,dy:number){
        const id=key(ref),old=nodes.get(id);
        const metadata={content,format:"markdown",status:"success" as const,war170Projection:ref,war170Knowledge:knowledge.ref,war170Source:"S@1",war170KnowledgeSha:knowledge.sha256,war170KnowledgeStatus:knowledge.status??"candidate"};
        if(old){
            if(old.metadata?.war170Projection!==ref)throw Error("投影标识冲突");
            if(old.metadata?.content!==content||old.title!==title||old.metadata?.war170Knowledge!==knowledge.ref||old.metadata?.war170KnowledgeSha!==knowledge.sha256||old.metadata?.war170KnowledgeStatus!==metadata.war170KnowledgeStatus)ops.push({type:"update_node",id,patch:{title},metadata});
        }else ops.push({type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:{x:x+dx,y:y+dy},width:420,height:350,metadata}});
    }
    const claims=(a:{ref:string;kind:string;text:string}[])=>a.map(e=>"- "+e.ref+" · "+e.kind+"："+e.text).join("\n");
    card("overall",knowledge.ref+" · 作品总览",["# 作品总览",label+" · 未批准 · S@1",k.overall.story,"## 主题 / 弧光",k.overall.theme,k.overall.arc,"## 叙事结构",k.overall.structure,"## 信息揭示",k.overall.reveal,"## 缺口",claims(k.gaps),"## 分析依据",claims(k.analysis)].join("\n\n"),0,0);
    k.chapters.forEach((ch,i)=>{
        const cx=520+i*540;
        card(ch.ref,ch.ref+" · "+ch.title,"# "+ch.title+"\n\n"+ch.function+"\n\n"+ch.scenes.join(" · "),cx,0);
        ch.scenes.forEach((ref,j)=>{
            const s=k.scenes.find(v=>v.ref===ref);if(!s)throw Error("场次引用缺失");
            card(ref,ref+" · "+s.title,["# "+s.title,s.location+" · "+s.seconds+" 秒 · "+knowledge.ref+" 未批准","## 目标与冲突",s.goal,s.conflict,"## 转折及状态",s.turn,"进入："+s.inState,"离开："+s.outState,"承接："+s.continuity,"## 事件与因果",claims(k.events.filter(e=>e.scene===ref)),...k.events.filter(e=>e.scene===ref&&e.causes.length).map(e=>e.ref+" 关联："+e.causes.join("、")),"## 揭示",claims(k.reveal.filter(e=>e.scene===ref)),"## 原文依据 S@1",...s.evidence.map(a=>"> "+a.quote+"\n\n范围 "+a.start+"–"+a.end)].join("\n\n"),cx,410+j*410);
        });
        const group=key("group-"+ch.ref),existingGroup=nodes.get(group);
        const members=[key(ch.ref),...ch.scenes.map(key)].filter(id=>!nodes.get(id)?.metadata?.groupId||nodes.get(id)?.metadata?.groupId===group);
        if(existingGroup&&(existingGroup.type!=="group"||(existingGroup.metadata?.war170ProjectionGroup!==ch.ref&&!snapshot.nodes.some(n=>n.metadata?.groupId===group&&n.metadata?.war170Projection===ch.ref))))throw Error("分组标识冲突");
        if(!existingGroup&&members.length>=2){
            ops.push({type:"group_nodes",ids:members,id:group,title:ch.ref+" · "+ch.title});
            ops.push({type:"update_node",id:group,metadata:{war170ProjectionGroup:ch.ref}});
        }else if(existingGroup&&members.some(id=>nodes.get(id)?.metadata?.groupId!==group)){
            const existing=snapshot.nodes.filter(n=>n.metadata?.groupId===group).map(n=>n.id);
            ops.push({type:"set_group_members",groupId:group,nodeIds:[...new Set([...existing,...members])]});
        }
    });
    return ops;
}
