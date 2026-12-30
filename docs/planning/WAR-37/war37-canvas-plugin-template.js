export default function(runtime) {
  "use strict";
  const h=runtime.React.createElement;
  const DATA=/*__R2_DATA__*/;
  const P="war37-director-preview",R=DATA.revision,SHA=DATA.sourceSha;
  const TYPES={beat:P+":beat",shot:P+":shot",context:P+":context"};
  const ids=DATA.shots.map(s=>s.id);
  const summaries={
    Shot01:["提出寻找问题，不提前揭示钥匙","文件仍遮 K；整理提移已启动","同侧斜向中全景","同一纸叠动作切至 Shot02"],
    Shot02:["观众先认出 K，再看蓝夹重新遮住","纸边让开 → K 可辨 → 蓝夹覆盖","斜俯桌面近景","同一次右手轻理在镜尾启动"],
    Shot03:["周的问句打断轻理；林首次发现 K","右手停手 · 左手移夹 · K 尚未拿","同侧双人中景","切至 Shot04 时 K 仍在桌上"],
    Shot04:["完成唯一银钥匙的可见交付","桌面 → 林右手 → 共同接触 → 周右手","较宽双人关系景","不重演起取和交接"]
  };
  const beats=[["Beat A · 观众先知",["Shot01","Shot02"],"寻找 → 看见 K → 再遮挡"],
   ["Beat B · 发现",["Shot03"],"同一轻理被打断 → 林发现 K"],
   ["Beat C · 交付",["Shot04"],"唯一钥匙由林交给周"]];
  const div=(v,cls)=>h("div",{className:cls||""},v);
  const button=(v,click,cls)=>h("button",{type:"button",className:"w37btn "+(cls||""),
      onPointerDown:e=>e.stopPropagation(),onMouseDown:e=>e.stopPropagation(),
      onClick:e=>{e.stopPropagation();click();}},v);
  const getShots=ctx=>ctx.getNodes().filter(n=>n.type===TYPES.shot&&n.metadata?.war37Study===P&&
      n.metadata?.sourceSha===SHA&&n.metadata?.pilotRevision===R);
  function focus(ctx,id){
    const n=getShots(ctx).find(n=>n.metadata.shotId===id);
    if(n)ctx.applyOps([{type:"select_nodes",ids:[n.id]}]);
  }
  function create(ctx){
    if(getShots(ctx).length)return;
    const {x,y}=ctx.node.position,stamp=Date.now();
    const ops=DATA.shots.map((s,i)=>({
      type:"add_node",nodeType:TYPES.shot,id:"war37-preview-"+stamp+"-"+s.id,
      title:"导演 · "+s.id,position:{x:x+i*390,y:y+390},width:365,height:315,
      metadata:{war37Study:P,shotId:s.id,sourceSha:SHA,pilotRevision:R,formalWar35Approval:false}
    }));
    ops.push({type:"add_node",nodeType:TYPES.context,
      id:"war37-preview-"+stamp+"-context",title:"Story Basis · 轻量上下文",
      position:{x:x+1150,y:y-315},width:365,height:285,
      metadata:{war37Study:P,sourceSha:SHA,pilotRevision:R}});
    ctx.applyOps(ops);
  }
  function Overview({ctx}){
    return h("div",{className:"w37root"},
      div("DIRECTOR PLAN / BEAT OVERVIEW / UI 演示分组","w37eyebrow"),
      h("h2",null,"《错过的钥匙》 · 专业导演台"),
      div("四镜真实 R2 试点文本投影；Beat 分组仅用于阅读，不是正式 Plan Beat。","w37hint"),
      h("div",{className:"w37grid"},
        beats.map((b,i)=>h("section",{key:i,className:"w37cell"},
          h("strong",null,b[0]),div(b[2],"w37hint"),
          h("div",{className:"w37actions"},b[1].map(id=>button(id,()=>focus(ctx,id),"w37outline")))))),
      h("div",{className:"w37bottom"},
        getShots(ctx).length===4?
          div("已显示四个原生 Shot 节点：选择节点后，在节点内打开专业详情。","w37good"):
          button("在此测试画布创建四个 Shot 卡和 Story Basis",()=>create(ctx),"w37primary")),
      div("只读演示，不创建叙事 CanvasConnection，不触发生成/审批。","w37hint")
    );
  }
  function Shot({ctx}){
    const id=ctx.node.metadata?.shotId;
    const s=DATA.shots.find(x=>x.id===id);
    if(!s)return div("未匹配 R2 镜头来源","w37root");
    const v=summaries[id],i=ids.indexOf(id);
    return h("div",{className:"w37root w37shot"},
      div(id+" · 仅文本 / 媒体未证","w37eyebrow"),h("h3",null,s.title),
      div("WHY · 镜头任务","w37label"),div(v[0]),
      div("AUDIENCE · 观众必须看见","w37label"),div(v[1]),
      div("CAMERA · "+v[2],"w37hint"),
      div("接缝：" + v[3],"w37risk"),
      h("div",{className:"w37actions"},
        i>0?button("上一镜",()=>focus(ctx,ids[i-1]),"w37outline"):null,
        button("专业详情 / Review",()=>ctx.openPanel(),"w37primary"),
        i<ids.length-1?button("下一镜",()=>focus(ctx,ids[i+1]),"w37outline"):null)
    );
  }
  function Context(){
    return h("div",{className:"w37root"},div("STORY BASIS · 试点文字来源","w37eyebrow"),
      h("h3",null,DATA.scene),div("轻量引用，不创建正式实体","w37hint"),
      h("div",{className:"w37context"},DATA.context.map((c,i)=>div(c.label+" / "+c.kind,"w37ctxitem"))),
      div(DATA.facts.join("；"),"w37hint"));
  }
  function Detail({ctx,onClose}){
    const s=DATA.shots.find(x=>x.id===ctx.node.metadata?.shotId);
    if(!s)return div("无来源");
    const part=(title,value)=>h("section",{className:"w37part",key:title},
      h("strong",null,title),h("p",null,value||"原文未提供"));
    return h("div",{className:"w37detail"},
      h("div",{className:"w37head"},h("h3",null,s.id+" · 专业镜头详情"),button("关闭",onClose)),
      div("R2 是人工已接受文字试点，不是 WAR-35 正式批准。真实几何、H3 视频及观众效果未证。","w37risk"),
      part("01 Why · 叙事任务",s.purpose),
      part("02 Audience · 观众可见证据",(s.evidence||[]).join("\n\n")),
      part("03 Action / Blocking · 动作相位",(s.action||[]).map(a=>a.description).join("\n\n")),
      part("04 Camera · 摄影表达",s.camera),
      part("05 Continuity · 切点 / 入态出态",s.boundary?.text),
      part("06 Review · 证据等级","文本和来源 SHA 可核；但没有 typed Action/Beat/StateCheck、几何/媒体的正式通过。No-change 不生成 revision，任何修改需 Candidate→actual Diff→复检→WAR-35 Gate。"),
      div("Pilot Rev "+R+" / Source SHA "+SHA.slice(0,24)+"…","w37hint"));
  }
  const css=[
   ".w37root{width:100%;height:100%;overflow:auto;padding:12px;background:#142337;color:#eaf4ff;border-radius:8px;box-sizing:border-box;font:12px/1.48 system-ui,Arial,sans-serif}",
   ".w37root *,.w37detail *{box-sizing:border-box}.w37root h2{font-size:22px;margin:5px 0}.w37root h3{font-size:15px;margin:6px 0 10px}",
   ".w37eyebrow{font-size:10px;letter-spacing:.11em;color:#93caff}.w37hint{font-size:11px;color:#adc6d9;margin:8px 0}",
   ".w37grid{display:grid;grid-template-columns:repeat(3,1fr);gap:11px}.w37cell{background:#20374d;border:1px solid #426384;border-radius:8px;padding:10px;min-height:134px}.w37cell strong{font-size:13px}",
   ".w37actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}.w37btn{border:1px solid #6294b5;border-radius:5px;background:#183c5a;color:#f4faff;cursor:pointer;padding:6px 10px;font-size:11px}",
   ".w37btn:hover{background:#275879}.w37primary{background:#245a82}.w37outline{background:transparent}.w37bottom{margin:12px 0}.w37good{color:#a9dabd}",
   ".w37shot{display:flex;flex-direction:column;gap:6px}.w37label{font-size:10px;color:#9bd6ff;margin-top:5px;letter-spacing:.09em}.w37risk{color:#f3c58b;font-size:11px;margin-top:auto}",
   ".w37context{display:grid;grid-template-columns:1fr 1fr;gap:5px}.w37ctxitem{background:#25415c;border-radius:5px;padding:5px}",
   ".w37detail{background:#142337;color:#eaf4ff;max-height:65vh;overflow:auto;padding:14px;font:13px/1.58 system-ui,Arial,sans-serif}",
   ".w37head{display:flex;align-items:center;justify-content:space-between}.w37part{border-top:1px solid #405570;padding:10px 0}.w37part strong{color:#9cd4ff}.w37part p{white-space:pre-wrap;overflow-wrap:anywhere}"
  ].join("\n");
  return {
    id:P,name:"WAR-37 导演交互 · Canvas 原生预览",version:"0.1.0",
    description:"只读试点：Beat 导航、4 个 Shot 专业节点、专业详情、Story Basis；Agent 可选中真实节点。无生成/审批。",
    defaultEnabled:false,css:css,
    nodes:[
      {type:TYPES.beat,title:"导演 · Beat 总览",icon:h("span",null,"B"),
        defaultSize:{width:960,height:300},forceInteractive:()=>true,hasSourceHandle:false,
        showInCreateMenu:true,hidePanel:true,resource:()=>null,Content:Overview},
      {type:TYPES.shot,title:"导演 · Shot",icon:h("span",null,"S"),
        defaultSize:{width:365,height:315},forceInteractive:()=>true,hasSourceHandle:false,
        showInCreateMenu:false,autoOpenPanel:false,resource:()=>null,Content:Shot,Panel:Detail},
      {type:TYPES.context,title:"导演 · Story Basis",icon:h("span",null,"C"),
        defaultSize:{width:365,height:285},forceInteractive:()=>true,hasSourceHandle:false,
        showInCreateMenu:false,hidePanel:true,resource:()=>null,Content:Context}
    ]
  };
}
