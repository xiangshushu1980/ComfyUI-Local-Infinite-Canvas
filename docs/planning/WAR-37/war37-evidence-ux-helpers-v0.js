  // WAR-37 native Shot Evidence Review v0: READ ONLY. Do not ingest a different pilot/scene.
  const SCENE_SPEC_SHA="c0aed2f645a6817074099f13cedcead9a56391ede93824d8f4b9c63c69395ca4";
  const WAR42_REVIEW={
    Shot02:{
      purpose:"纸边退开 → 观众认出唯一银钥匙 K → 蓝夹自然落放并再次遮挡",
      short:"未通过：纸叠而非蓝夹遮 K，因果未形成",
      why:"两帧中钥匙区域均有 8/12 条采样射线被纸叠阻挡。蓝夹移动并未带来预期的遮挡变化；当前人物也遮挤了桌面阅读区。",
      next:"先修纸叠终态与 K 的相对位置，再修蓝夹落点、承托和伸出边；满足前后遮挡因果后再判断相机。",
      checks:[["首次可辨","FAIL"],["蓝夹重遮","FAIL"],["K 不移动","待几何复核"],["跨镜右手轻理","连续过程未证"]],
      frames:[
        {frame:18,id:"war42-r2-failed-preview-shot02-f18",sha:"b6c9944bce7ce8e618779d5f9679496fa6e7553b986d1a30b405d9302496da05",
         label:"状态 A · f18",expected:"纸边退开，K 应清楚显露",observed:"纸叠仍遮住 K 的区域",rays:"8/12 · 纸叠"},
        {frame:35,id:"war42-r2-failed-preview-shot02-f35",sha:"7345dc20c701a1ee3877b9a91a8745f855608990a3486cbacce5378d819601ca",
         label:"状态 B · f35",expected:"蓝夹承托在纸叠上，伸出边遮住 K",observed:"主要遮挡仍来自纸叠",rays:"8/12 · 纸叠"}
      ]
    },
    Shot03:{
      purpose:"周的疑问打断同一次右手轻理 → 林左手揭夹 → 首次发现 K，尚未拿取",
      short:"未通过：关键动作与 K 太小；跨切连续性仍待证",
      why:"两帧 K 区域均有 6/12 条采样射线被纸叠阻挡；双人入画，但揭夹与 K 的阅读中心不足。单靠两帧无法证明右手运动连续。",
      next:"复用 Shot02 修正后的纸叠/夹/K 状态，随后检查 f40→f41 的手部轨迹、接触和速度，再修双人镜构图。",
      checks:[["双人入画","部分满足"],["揭夹后的 K 可辨","FAIL"],["跨切同次轻理","待连续动画"],["周此前未见 K","待复核"]],
      frames:[
        {frame:41,id:"war42-r2-failed-preview-shot03-f41",sha:"60aeab07af9a08f08df712ea8c6539ad422874efa35313580fe44c171fc80c9a",
         label:"状态 A · f41",expected:"从 Shot02 续接右手轻理，双人关系清楚",observed:"双人入框，但轻理运动未被静帧证明",rays:"6/12 · 纸叠"},
        {frame:61,id:"war42-r2-failed-preview-shot03-f61",sha:"9031383e07a5e84a3d111e2132f2eb4ef323674ec27240997693a76834992f0a",
         label:"状态 B · f61",expected:"左手揭夹，K 再露；林第一次认出，未取走",observed:"关键道具和手部动作过小，K 仍受纸叠阻挡",rays:"6/12 · 纸叠"}
      ]
    }
  };
  function findReview(ctx,id){
    const review=WAR42_REVIEW[id],node=ctx.node;
    if(!review)return null;
    if(node.metadata?.sourceSha!==SHA||node.metadata?.pilotRevision!==R||
       node.metadata?.war37Study!==P||node.metadata?.shotId!==id)
      return {review,items:[],found:0,valid:false,why:"本 Shot 来源不匹配，证据被隔离"};
    const all=ctx.getNodes();
    const entries=review.frames.map(row=>{
      const x=all.find(n=>n.id===row.id);
      const m=x?.metadata||{};
      const ok=Boolean(x && x.type==="image" &&
        m.shotId===id && m.frame===row.frame &&
        m.sourceSha===SHA && m.pilotRevision===R &&
        m.sceneSpecSha256===SCENE_SPEC_SHA &&
        m.originalPngSha256===row.sha &&
        m.studyOnly===true && m.formalApproval===false &&
        m.candidateVerdict==="NOT_ACCEPTED" &&
        typeof m.content==="string" &&
        (/^data:image\/(jpeg|png|webp);base64,/i.test(m.content)||/^blob:/i.test(m.content)) &&
        !m.content.endsWith("..."));
      return {...row,src:ok?m.content:null,verified:ok};
    });
    const found=entries.filter(x=>x.verified).length;
    return {review,items:entries,found,valid:found===2,
            why:found===2?"来源与证据匹配":found+" / 2 帧符合来源与图像完整性检查；不展示失效图"};
  }
  function evidenceThumbnail(x){
    return x.src?h("img",{src:x.src,alt:x.label+"："+x.observed,
        loading:"lazy",draggable:false,className:"w37eimg",
        onPointerDown:e=>e.stopPropagation()}):
      div("图片未找到或版本不符","w37enoimg");
  }
  function EvidenceCompact({ctx,id}){
    const e=findReview(ctx,id);
    if(!e)return null;
    return h("section",{className:"w37ecompact"},
      h("div",{className:"w37eheading"},
        h("strong",null,"白模审阅 · v0"),
        h("span",{className:e.valid?"w37fail":"w37unknown"},e.valid?"未通过":"证据待核对")),
      div(e.review.purpose,"w37epurpose"),
      h("div",{className:"w37ethumbgrid"},e.items.map(x=>
        h("div",{key:x.id,className:"w37ethumb"},
          div(x.label,"w37esmall"),evidenceThumbnail(x)))),
      div(e.valid?e.review.short:e.why,"w37eshort"),
      div("点击「查看 3D 证据」可对照预期/实际与专业原因","w37hint"));
  }
  function EvidenceReview({ctx,id}){
    const state=runtime.React.useState(""),note=state[0],setNote=state[1];
    const zoomState=runtime.React.useState(null),zoom=zoomState[0],setZoom=zoomState[1];
    const e=findReview(ctx,id),r=e?.review;
    if(!r)return null;
    const prompt=["请针对 Canvas Lab "+id+" 的 R2 四镜白模技术负例解释或提出局部修订候选。",
      "仅作用于项目 BjDW-xgNb_3E5WpH1QZj3，SourceSha="+SHA+"，Revision="+R+"，SceneSpecSha="+SCENE_SPEC_SHA+"。",
      "观看任务："+r.purpose+"。已观察问题："+r.why+"。请先建议："+r.next,
      "只提出候选和影响范围，未经审核不得修改正式 DirectorPlan 或覆盖本轮负例。"].join("\n");
    async function copyPrompt(){
      try{
        await navigator.clipboard.writeText(prompt);
        setNote("已复制完整问题；请粘贴到 Canvas Agent 对话。未自动发送，也未创建修订。");
      }catch(_){
        setNote("浏览器未授权自动复制，请从下方展开的请求文本手动复制。");
      }
    }
    function focusOriginal(){
      const ids=e.items.filter(x=>x.verified).map(x=>x.id);
      if(ids.length!==2){setNote("证据版本未完全匹配，不能定位原图");return;}
      ctx.applyOps([{type:"select_nodes",ids}]);
      setNote("已在 Canvas 中选中两张原始证据图。");
    }
    return h("section",{className:"w37ereview"},
      h("div",{className:"w37etop"},
        h("strong",null,id+" · 3D Blocking 证据审阅"),
        h("span",{className:e.valid?"w37fail":"w37unknown"},e.valid?"未通过":"不完整")),
      div("观看目标："+r.purpose,"w37epurpose"),
      div("本轮是技术代理白模，不是视频、观众阅读测试或正式 WAR-35 批准。","w37ecaution"),
      !e.valid?div(e.why,"w37ecaution"):null,
      h("div",{className:"w37ecompare"},e.items.map(x=>
        h("article",{key:x.id,className:"w37eframe"},
          h("div",{className:"w37eframehead"},h("strong",null,x.label),h("span",null,x.rays)),
          h("div",{className:"w37ephoto",onClick:()=>setZoom(zoom===x.frame?null:x.frame)},
            evidenceThumbnail(x)),
          div("应当："+x.expected,"w37eexpected"),
          div("实际："+x.observed,"w37eobserved")))),
      zoom!==null?h("div",{className:"w37ezoom"},
        div("放大查看 · 静态代理，不是镜头成片","w37esmall"),
        evidenceThumbnail(e.items.find(x=>x.frame===zoom)||e.items[0]),
        button("关闭放大",()=>setZoom(null),"w37outline")):null,
      h("div",{className:"w37ediagnosis"},
        h("strong",null,"为什么不成立"),
        div(r.why),
        div("射线数量仅代表此代理场景的 12 个 K 区域采样点，不能理解为观众辨认概率。","w37hint")),
      h("div",{className:"w37echecks"},
        r.checks.map(c=>h("div",{key:c[0],className:"w37echeck"},
          h("span",null,c[0]),
          h("strong",{className:c[1]==="FAIL"?"w37bad":""},c[1])))),
      h("div",{className:"w37enext"},
        h("strong",null,"建议先改什么"),div(r.next)),
      h("div",{className:"w37eactions"},
        button("定位两张原图",focusOriginal,"w37outline"),
        button("复制问题给 Agent",copyPrompt,"w37primary")),
      note?div(note,"w37enotice"):null,
      h("details",{className:"w37esource"},h("summary",null,"查看来源、冻结版本与可复制的询问文本"),
        div("R2 Revision: "+R),div("Source SHA: "+SHA),
        div("SceneSpec SHA: "+SCENE_SPEC_SHA),div("候选：NOT_ACCEPTED / studyOnly / formalApproval=false"),
        h("pre",{className:"w37eprompt"},prompt))
    );
  }
