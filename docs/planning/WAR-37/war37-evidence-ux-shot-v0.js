  function Shot({ctx}){
    const id=ctx.node.metadata?.shotId;
    const s=DATA.shots.find(x=>x.id===id);
    if(!s)return div("未匹配 R2 镜头来源","w37root");
    const v=summaries[id],i=ids.indexOf(id);
    const reviewed=Boolean(WAR42_REVIEW[id]);
    return h("div",{className:"w37root w37shot"},
      div(id+" · R2 四镜试点 / 非正式 Approval","w37eyebrow"),
      h("h3",null,s.title),
      reviewed?
        h(EvidenceCompact,{ctx,id}):
        h("div",null,div("WHY · 镜头任务","w37label"),div(v[0]),
          div("AUDIENCE · 观众必须看见","w37label"),div(v[1])),
      div("CAMERA · "+v[2],"w37hint"),
      div("切点："+v[3],"w37risk"),
      h("div",{className:"w37actions"},
        i>0?button("上一镜",()=>focus(ctx,ids[i-1]),"w37outline"):null,
        button(reviewed?"查看 3D 证据 / 专业详情":"专业详情 / Review",()=>{ctx.applyOps([{type:"select_nodes",ids:[ctx.node.id]}]);ctx.openPanel();},"w37primary"),
        i<ids.length-1?button("下一镜",()=>focus(ctx,ids[i+1]),"w37outline"):null)
    );
  }
