"""Add source-grounded projected key markers without editing original rendered PNGs."""
import json,hashlib,html
from pathlib import Path
ROOT=Path(__file__).resolve().parent
GEO=ROOT/"geometry-v0.2"
base=GEO/"director-review.html"
anchors=json.loads((GEO/"projected-key-anchors.json").read_text("utf8"))
assert anchors["status"]=="CAMERA_PROJECTED_GEOMETRY_MARKERS_ONLY"
assert len(anchors["anchors"])==15
raw=base.read_text("utf8")
assert raw.count("</style>")==1 and raw.count("</body>")==1
css="""
.framephoto,.playerphoto{position:relative;line-height:0}
.framephoto img,.playerphoto img{width:100%;display:block}
.key-marker{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;
width:30px;height:30px;border:2.5px solid #f3c45d;border-radius:50%;color:#222;background:#f9d47859;
font-size:13px;font-weight:900;line-height:1;text-shadow:0 1px 2px #ffedb1;pointer-events:none;
box-shadow:0 0 0 2px #071421bf,0 0 18px #f8d88c80;transform:translate(-50%,-50%)}
.key-marker.hidden-target{border-style:dashed;background:#ffdc9563;color:#fff;text-shadow:0 1px 2px #332}
body.hide-anchors .key-marker{display:none}
.key-marker::after{content:attr(data-label);position:absolute;top:31px;left:50%;transform:translateX(-50%);
white-space:nowrap;color:#ffe7ba;background:#162435ea;border:1px solid #b59a73;padding:3px 7px;
border-radius:6px;font-size:11px;font-weight:700;line-height:1.3;text-shadow:none}
.marker-legend{font-size:12px;color:#c6d7de;padding:10px 0 6px}
"""
raw=raw.replace("</style>",css+"</style>")
serialized=json.dumps({x["image"]:x for x in anchors["anchors"]},ensure_ascii=False,separators=(",",":")).replace("</","<\\/")
inject="""
<script id="anchor-data" type="application/json">__JSON__</script>
<script>
(function(){
  const a=JSON.parse(document.getElementById("anchor-data").textContent);
  const makeMarker=function(info){
    if(!info || !info.projection.inFrame || info.label==="暂不提示")return null;
    const marker=document.createElement("span");
    marker.className="key-marker"+(info.label.includes("遮挡")?" hidden-target":"");
    marker.dataset.label=info.label;
    marker.textContent="K";
    marker.title="K 的三维投影位置，非像素检测或观众识别证明";
    marker.style.left=(info.projection.x*100).toFixed(2)+"%";
    marker.style.top=(info.projection.yFromTop*100).toFixed(2)+"%";
    return marker;
  };
  document.querySelectorAll("figure.frame").forEach(function(fig){
    const img=fig.querySelector("img");
    if(!img)return;
    const name=img.getAttribute("src").split("/").pop();
    const marker=makeMarker(a[name]);
    if(!marker)return;
    const wrap=document.createElement("div");
    wrap.className="framephoto";
    img.parentNode.insertBefore(wrap,img);
    wrap.appendChild(img);
    wrap.appendChild(marker);
  });
  const player=document.getElementById("player-image");
  const playerWrap=document.createElement("div");
  playerWrap.className="playerphoto";
  player.parentNode.insertBefore(playerWrap,player);
  playerWrap.appendChild(player);
  function update(){
    const name=player.getAttribute("src").split("/").pop();
    playerWrap.querySelectorAll(".key-marker").forEach(x=>x.remove());
    const marker=makeMarker(a[name]);
    if(marker)playerWrap.appendChild(marker);
  }
  new MutationObserver(update).observe(player,{attributes:true,attributeFilter:["src"]});
  update();
  const toggle=document.createElement("button");
  toggle.textContent="隐藏 K 定位圈";
  toggle.onclick=function(){
    const off=document.body.classList.toggle("hide-anchors");
    toggle.textContent=off?"显示 K 定位圈":"隐藏 K 定位圈";
  };
  document.querySelector(".player .controls").appendChild(toggle);
  const note=document.createElement("p");
  note.className="marker-legend";
  note.textContent="黄色 K 圈是根据当前 Blender 相机和唯一钥匙网格坐标计算的辅助投影，不是视觉识别或观众可读性验收；Shot01 默认不提示钥匙位置。";
  document.querySelector("#space").parentNode.insertBefore(note,document.querySelector("#space"));
})();
</script>
""".replace("__JSON__",serialized)
raw=raw.replace("</body>",inject+"</body>")
out=GEO/"director-review-annotated.html"
assert not out.exists()
out.write_text(raw,encoding="utf8")
print("ANNOTATED_HTML",out,hashlib.sha256(out.read_bytes()).hexdigest(),"bytes",out.stat().st_size)
