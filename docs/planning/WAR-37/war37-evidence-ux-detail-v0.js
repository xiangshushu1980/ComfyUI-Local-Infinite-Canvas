  function Detail({ctx,onClose}){
    const s=DATA.shots.find(x=>x.id===ctx.node.metadata?.shotId);
    if(!s)return div("无来源");
    const part=(title,value)=>h("section",{className:"w37part",key:title},
      h("strong",null,title),h("p",null,value||"原文未提供"));
    const reviewed=Boolean(WAR42_REVIEW[s.id]);
    return h("div",{className:"w37detail w37detail-evidence"},
      h("div",{className:"w37head"},
        h("h3",null,s.id+" · 专业镜头详情"),
        button("关闭",onClose,"w37outline")),
      reviewed?h(EvidenceReview,{ctx,id:s.id}):null,
      h("details",{className:"w37eprofessional",open:!reviewed},
        h("summary",null,"完整 R2 专业文本 · Why / Audience / Action / Camera / Continuity"),
        div("R2 是人工已接受文字试点，非正式 WAR-35 批准。白模不证明表演、观众识别或影片质量。","w37risk"),
        part("01 Why · 叙事任务",s.purpose),
        part("02 Audience · 观众可见证据",(s.evidence||[]).join("\n\n")),
        part("03 Action / Blocking · 动作相位",(s.action||[]).map(a=>a.description).join("\n\n")),
        part("04 Camera · 摄影表达",s.camera),
        part("05 Continuity · 切点 / 入态出态",s.boundary?.text),
        part("06 Review · 证据等级","原文/来源 SHA 可核。3D v0 只读技术代理已做且候选不接受；没有正式 typed StateCheck、观众媒体结论及 WAR-35 Gate。No-change 不生成新 revision。任何修订须 Candidate→实际 Diff→复检→正式 Gate。"),
        div("Pilot Rev "+R+" / Source SHA "+SHA.slice(0,24)+"…","w37hint")));
  }
