"""Build a self-contained local HTML director dossier from frozen 4-shot proxy evidence.

No Canvas writes, no H3, no model claims; all images are existing Blender output.
"""
import json, hashlib, html, shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
GEO=HERE/"geometry-v0.2"
SPEC=json.loads((HERE/"visual-run-spec.json").read_text("utf8"))
V1=json.loads((HERE/"render-report.json").read_text("utf8"))
V2=json.loads((GEO/"geometry-report.json").read_text("utf8"))
REPORT=json.loads((GEO/"full-storyboard-report.json").read_text("utf8"))
BASE=json.loads((HERE.parent/"r2-four-shot-3d-v0/scene-build-result.json").read_text("utf8"))
assert SPEC["source"]["sourceSha"]==V1["sourceSha"]==V2["sourceSha"]==REPORT["sourceSha"]==BASE["sourceSha"]
assert SPEC["source"]["pilotRevision"]==REPORT["pilotRevision"]
assert len(SPEC["narrativeBeats"])==6 and len(REPORT["frames"])==15
assert REPORT["checks"]["preShot04KeyStationary"] and REPORT["checks"]["keyNotDuplicated"]
assert [(p["frame"],p["blocked"]) for p in V2["metrics"] if p["frame"] in (18,35)]==[(18,0),(35,9)]
for sample in REPORT["frames"]:
    img=GEO/sample["filename"]
    assert img.is_file() and hashlib.sha256(img.read_bytes()).hexdigest()==sample["sha256"]
# Preserve original failed v0 screenshots as byte-identical comparisons in the new
# preview's own URL subtree. Existing experiment is not changed.
old=HERE.parent/"r2-four-shot-3d-v0"
for original,name in [("shot02-key-visible.png","baseline-old-f18.png"),
                      ("shot02-blue-folder-covers.png","baseline-old-f35.png")]:
    src=old/original
    dst=GEO/name
    assert src.exists()
    if not dst.exists():shutil.copyfile(src,dst)
    assert hashlib.sha256(dst.read_bytes()).hexdigest()==hashlib.sha256(src.read_bytes()).hexdigest()
def h(value):return html.escape(str(value),quote=True)
shots={
 "Shot01":{"title":"提问与寻找","goal":"建立办公室与寻找目标，让观众先产生问题，暂时不知道钥匙在哪。",
           "beat":"B1 / B2","camera":"同侧斜向中全景 · 让门、长桌和两个人物同框",
           "status":"部分成立","reason":"文件挡住钥匙的技术采样成立；对白时机、视线、人物细节尚未通过媒体验证。",
           "next":"先确认空间可理解，再考虑镜头是否能承载完整两句对白。"},
 "Shot02":{"title":"首次先知 → 无意重遮","goal":"同一把 K 在同一位置被纸移开、先让观众认出，再被蓝夹自然遮住。",
           "beat":"B2 / B3 / B4","camera":"同侧斜俯桌面近景 · 重心在纸边、K、蓝夹边",
           "status":"几何改善；观众识别未证","reason":"新采样显示从 0/12 受阻转为 9/12 被蓝夹阻挡；但白模道具形状、手部来源和阅读时间均未通过观众审阅。",
           "next":"检查蓝夹承托和同一次右手轻理的自然性；不要仅凭射线数据批准镜头。"},
 "Shot03":{"title":"疑问打断 → 林首次发现","goal":"周只看见覆盖异常；问句才打断右手动作，林左手揭夹，第一次认出 K。",
           "beat":"B4 / B5","camera":"同侧双人中景 · 同时保留双人、手、桌面和钥匙",
           "status":"动作与观看未证","reason":"两人均入框，但手部、钥匙与表情过小；静帧不证明周发问前后停手及认知变化。",
           "next":"检查 Shot02→03 的运动趋势及双人表演，避免重演轻理或让周提前知情。"},
 "Shot04":{"title":"唯一钥匙交付与离开","goal":"周先伸右手，林才取起唯一 K，经短暂共持交到周右手，周离开、林留桌。",
           "beat":"B6","camera":"同侧稍宽的双人关系景 · 追踪 K 归属，同时保留去留方向",
           "status":"仅有结构代理","reason":"钥匙只有一套网格并在拾取前不动；但没有真实 IK、手指接触、抓握、递交过程和连续观众阅读证据。",
           "next":"真实 Rig 或更细的手部代理验证交付；不能用两个静态人物替代动作质量。"}
}
frames_by_shot={sid:[x for x in REPORT["frames"] if x["shot"]==sid] for sid in shots}
def figure(frame):
    file=h(frame["filename"])
    return (f'<figure class="frame" tabindex="0" data-src="{file}" data-caption="{h(frame["narrativeState"])}">'
            f'<img loading="lazy" alt="{h(frame["shot"]+" "+frame["narrativeState"])}" src="{file}">'
            f'<figcaption><span class="count">{h(frame["shot"])} / f{frame["frame"]}</span>'
            f'<strong>{h(frame["narrativeState"])}</strong>'
            f'<small>{h(frame["audienceKnowledge"])}</small></figcaption></figure>')
shot_html=[]
for sid,meta in shots.items():
    shot_html.append(
       f'<section id="{sid}" class="shot">'
       f'<header class="shot-head"><span class="eyebrow">{sid} · {h(meta["beat"])}</span>'
       f'<h2>{h(meta["title"])}</h2><p>{h(meta["goal"])}</p></header>'
       f'<div class="shot-body"><div class="evidence-head"><span>本镜视觉关键状态</span><span class="dim">{len(frames_by_shot[sid])} 帧 · 同一共享白模</span></div>'
       f'<div class="frames">{"".join(figure(f) for f in frames_by_shot[sid])}</div>'
       f'<div class="decision"><div><span class="minor">摄影意图</span><p>{h(meta["camera"])}</p></div>'
       f'<div><span class="minor">当前检查</span><p><b class="amber">{h(meta["status"])}</b> · {h(meta["reason"])}</p></div>'
       f'<div><span class="minor">需要继续处理</span><p>{h(meta["next"])}</p></div></div></div></section>')
beat_html=[]
for b in SPEC["narrativeBeats"]:
    beat_html.append(f'<a class="beat" href="#{b["shots"][0]}" title="推导的导航标签，不是正式 typed Beat">'
      f'<span>{h(b["id"])}</span><strong>{h(b["label"])}</strong><small>{h("、".join(b["shots"]))}</small></a>')
old18=next(x for x in BASE["metrics"] if x["shot"]=="Shot02" and x["frame"]==18)
old35=next(x for x in BASE["metrics"] if x["shot"]=="Shot02" and x["frame"]==35)
one18=next(x for x in V1["probes"] if x["shot"]=="Shot02" and x["frame"]==18)
one35=next(x for x in V1["probes"] if x["shot"]=="Shot02" and x["frame"]==35)
now18=next(x for x in V2["metrics"] if x["frame"]==18)
now35=next(x for x in V2["metrics"] if x["frame"]==35)
table_rows=[
 ("原始 v0",f'{old18["blockedRays"]}/12',f'{old35["blockedRays"]}/12',"纸叠挡 K，失败"),
 ("第一轮 v0.1",f'{one18["blockedCount"]}/12',f'{one35["blockedCount"]}/12',"纸叠移开了，但蓝夹仍未遮 K"),
 ("第二轮 v0.2",f'{now18["blocked"]}/12',f'{now35["blocked"]}/12',"蓝夹形成遮挡，仍不是观众质量验收")]
trs="".join(f'<tr><th>{h(name)}</th><td>{h(a)}</td><td>{h(b)}</td><td>{h(c)}</td></tr>' for name,a,b,c in table_rows)
comparison=''.join(
 '<figure><img loading="lazy" src="'+src+'"><figcaption>'+label+'</figcaption></figure>'
 for src,label in [
 ("baseline-old-f18.png","v0 · f18：纸叠错误挡 K"),
 ("baseline-old-f35.png","v0 · f35：仍是纸叠挡 K"),
 ("storyboard-shot02-f018.png","v0.2 · f18：移纸后可见"),
 ("storyboard-shot02-f035.png","v0.2 · f35：蓝夹挡 K")])
page='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Canvas Lab｜《错过的钥匙》四镜视觉导演样例</title>
<style>
:root{--bg:#0c131c;--panel:#172434;--panel2:#1d3044;--line:#364b5e;--txt:#f0f4f5;--muted:#acbecc;--warm:#e7c390;--cyan:#83d3d2;--bad:#ffb5a6}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:var(--txt);background:var(--bg);font-family:"Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif;line-height:1.65}
a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;cursor:pointer}nav{position:sticky;top:0;z-index:9;background:#0b1420e8;backdrop-filter:blur(10px);border-bottom:1px solid var(--line);padding:10px max(20px,calc((100vw - 1280px)/2));display:flex;align-items:center;justify-content:space-between;gap:20px}
nav strong{font-size:14px}nav .links{display:flex;gap:18px;font-size:12px;color:var(--muted)}nav a:hover{color:var(--cyan)}
main{max-width:1320px;margin:auto;padding:28px 24px 96px}.hero{padding:38px 8px 34px;border-bottom:1px solid var(--line)}
.eyebrow,.minor{letter-spacing:.09em;text-transform:uppercase;font-size:11px;color:var(--cyan);font-weight:700}
h1{font-size:clamp(32px,4vw,55px);line-height:1.16;margin:14px 0}h2{font-size:clamp(24px,3vw,33px);margin:8px 0 6px;line-height:1.3}h3{font-size:21px;margin:0 0 14px}.lead{color:#c7d5e0;max-width:900px;font-size:17px}.flags{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}
.flag{border:1px solid #60758a;background:#142336;border-radius:30px;padding:6px 12px;font-size:12px}.flag.warn{border-color:#9c7761;color:#fbd0a9}
.section{padding:38px 0;border-bottom:1px solid var(--line)}.section>p,.shot-head>p{max-width:980px;color:var(--muted);margin:10px 0 24px}
.beatrow{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:24px}
.beat{display:flex;flex-direction:column;gap:8px;background:#1c2c3e;border:1px solid #40586c;border-radius:10px;padding:13px 11px;min-width:0}
.beat:hover{border-color:#78c9c6}.beat span{font-size:12px;font-weight:800;color:var(--cyan)}.beat strong{font-size:13px;line-height:1.35}.beat small{font-size:11px;color:var(--muted)}
.player{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(250px,1fr);gap:22px;background:#142236;border:1px solid #3b546a;border-radius:16px;padding:16px}
.player img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#131e28;border-radius:7px}
.player h3{font-size:24px}.player .player-note{font-size:14px;color:#c1d1dc}
.controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}button{padding:9px 13px;background:#253b52;border:1px solid #5b7892;border-radius:8px}
button:hover{background:#33516a}button:focus-visible, a:focus-visible,figure:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
.marker{font-size:12px;color:var(--warm);font-weight:bold}.shot{scroll-margin-top:58px;padding:45px 0;border-bottom:1px solid var(--line)}
.shot-head{padding:0 8px}.shot-body{background:#162435;border:1px solid #334b60;border-radius:15px;padding:17px}
.evidence-head{display:flex;justify-content:space-between;gap:10px;margin:2px 0 15px;font-weight:700}.dim{font-size:12px;color:var(--muted);font-weight:400}
.frames{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.frame{margin:0;min-width:0;background:#0e1a26;border:1px solid #35495b;border-radius:10px;overflow:hidden;cursor:zoom-in}
.frame:hover{border-color:#7ac2c8}.frame img{width:100%;aspect-ratio:16/9;object-fit:contain;display:block;background:#1c2937}
.frame figcaption{padding:12px 14px;display:grid;gap:3px}.frame figcaption strong{font-size:14px}.frame figcaption small{font-size:12px;color:var(--muted)}
.count{font-size:11px;color:var(--cyan);font-weight:800}
.decision{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:20px}
.decision>div{padding:15px;background:#203246;border-radius:10px}.decision p{font-size:13px;margin:8px 0 0}.amber{color:#ffc99b}
.diagram{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(250px,1fr);gap:24px;align-items:center}
.diagram svg{width:100%;height:auto;background:#192738;border:1px solid #3d5668;border-radius:12px}
.diagram p{color:var(--muted);font-size:14px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{border-bottom:1px solid #3e5265;padding:14px;text-align:left}th{color:#d8e8f0}
.compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:18px}
.compare figure{margin:0;background:#132338;border:1px solid #3d566a;border-radius:9px;overflow:hidden}.compare img{width:100%;display:block;aspect-ratio:16/9;object-fit:cover}.compare figcaption{font-size:13px;padding:10px;color:#cfdae2}
.unknown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.unknown div{padding:18px;background:#1c2a39;border-radius:9px}
.unknown strong{display:block;color:#ffcf9f}.unknown span{font-size:13px;color:#c8d5df}
footer{color:var(--muted);font-size:12px;line-height:1.8;padding:24px 0}
.lightbox{position:fixed;inset:0;z-index:30;background:#05090ef2;display:none;align-items:center;justify-content:center;flex-direction:column;padding:20px}
.lightbox.show{display:flex}.lightbox img{max-width:min(95vw,1400px);max-height:80vh;object-fit:contain}.lightbox .caption{color:#d3e3ed;font-size:14px;margin-top:8px}.lightbox button{position:absolute;right:20px;top:17px}
@media(max-width:900px){.beatrow{grid-template-columns:repeat(3,minmax(0,1fr))}.player,.diagram,.decision{grid-template-columns:1fr}main{padding:15px}.frames,.compare{grid-template-columns:1fr}}
@media(max-width:520px){.beatrow{grid-template-columns:repeat(2,minmax(0,1fr))}.unknown{grid-template-columns:1fr}nav .links{gap:7px}}
</style></head><body>
<nav><strong>CANVAS LAB · 导演视觉审阅样例</strong><div class="links"><a href="#beats">Beat</a><a href="#player">逐帧</a><a href="#Shot01">Shot01</a><a href="#Shot02">Shot02</a><a href="#Shot03">Shot03</a><a href="#Shot04">Shot04</a><a href="#checks">检查</a></div></nav>
<main><header class="hero"><div class="eyebrow">END-TO-END CASE · WAR-37 / WAR-42 · R2 四镜</div>
<h1>《错过的钥匙》</h1><p class="lead">从寻找问题、观众先知、无意重遮到发现与交付：把导演文本、关键视觉状态、共享 3D 场景和检查结果放在同一条连续的阅读路径上。此页用于先评审导演成果，再决定哪些阶段进入无限画布。</p>
<div class="flags"><span class="flag">4 个 Shot</span><span class="flag">15 个实际 Blender 关键帧</span><span class="flag">1 份共享白模</span><span class="flag warn">非正式 DirectorPlan 批准</span><span class="flag warn">未验证真实表演 / 镜长</span></div></header>
<section class="section" id="beats"><span class="eyebrow">01 · 故事理解</span><h2>六个叙事转折，并不等于六个镜头</h2>
<p>下列 B1–B6 是依据当前 R2 四镜文字整理的<strong>阅读导航标签</strong>，不是 WAR-35 正式 Beat ID。点击任一转折跳到负责交付它的 Shot。</p>
<div class="beatrow">__BEATS__</div></section>
<section class="section" id="player"><span class="eyebrow">02 · 连续观看</span><h2>在一条序列里读懂四镜</h2>
<p>使用「上一帧／下一帧／自动翻页」浏览 15 张白模关键帧。这是<strong>审阅用翻页</strong>，并不声称已经确定镜头时长或完整动画。</p>
<div class="player"><img id="player-image" alt="当前关键帧" src="__FIRST_IMAGE__">
<div><span class="marker" id="player-marker"></span><h3 id="player-title"></h3>
<p class="player-note" id="player-audience"></p><p class="player-note" id="player-state"></p>
<div class="controls"><button id="prev">上一帧</button><button id="next">下一帧</button><button id="play">自动翻页（示意）</button></div>
<p class="player-note">不生成视频、没有新音效；节奏由你后续视觉审阅确认。键盘左右方向键可翻页。</p></div></div></section>
<section class="section" id="space"><span class="eyebrow">03 · 共享 Blocking</span><h2>所有 Shot 观察同一个空间</h2>
<div class="diagram"><svg viewBox="0 0 760 460" role="img" aria-label="小型办公室俯视示意，北墙长桌、东门、钥匙、纸叠及林周位置。不是精确比例图。">
<rect x="30" y="32" width="680" height="395" rx="8" fill="#24374b" stroke="#557187" stroke-width="2"/>
<path d="M40 42 H705" stroke="#becbd6" stroke-width="8"/><text x="57" y="27" fill="#dceaf2" font-size="17">北墙 / NORTH</text>
<rect x="112" y="86" width="417" height="102" rx="10" fill="#655242" stroke="#ae9680" stroke-width="2"/>
<text x="270" y="136" fill="#f7ead7" font-size="21">靠墙长桌</text>
<rect x="335" y="102" width="94" height="49" fill="#d5cbad" stroke="#8d9eab" stroke-width="2"/>
<text x="339" y="134" fill="#202d3a" font-size="14">纸叠</text>
<circle cx="288" cy="166" r="11" fill="#f4d67a" stroke="#fff3bb" stroke-width="2"/>
<text x="263" y="196" fill="#f6d994" font-size="18" font-weight="700">K</text>
<rect x="296" y="112" width="126" height="46" fill="#2678be" stroke="#b7dafa" stroke-width="2" opacity=".65" transform="rotate(8 358 135)"/>
<text x="385" y="110" fill="#c6e5ff" font-size="15">蓝夹落下区</text>
<circle cx="444" cy="267" r="36" fill="#297f85" stroke="#9ed9d4" stroke-width="3"/>
<text x="433" y="275" fill="white" font-size="22">林</text>
<circle cx="619" cy="322" r="34" fill="#aa7657" stroke="#f0c49f" stroke-width="3"/>
<text x="608" y="331" fill="white" font-size="21">周</text>
<path d="M708 240 V382" stroke="#22272f" stroke-width="12"/><text x="660" y="413" fill="#e2edf7" font-size="16">东门</text>
<path d="M620 318 Q545 300 490 282" fill="none" stroke="#f5c48d" stroke-width="3" stroke-dasharray="9,6"/>
<text x="525" y="262" fill="#f5c48d" font-size="13">周接近方向</text>
<circle cx="114" cy="367" r="17" fill="#6b9ed1"/><text x="85" y="406" fill="#c8e8ff" font-size="14">机位候选</text>
<path d="M114 367 L281 173" fill="none" stroke="#6b9ed1" stroke-width="2" stroke-dasharray="5,7"/>
<text x="41" y="442" fill="#a9c0d0" font-size="13">示意拓扑 / 非精确蓝图 / 未表示人物视线已验收</text>
</svg>
<div><h3>共享状态，不是每镜重新建场</h3>
<p>同一把钥匙在 Shot04 拾取前保持原位。Shot01 的文件遮住 K；Shot02 移开文件后首次让观众看见，并由蓝夹再次遮挡；Shot03 林移走蓝夹后才第一次发现；Shot04 才发生唯一一次取物交付。</p>
<p>每镜变化的是<strong>摄影机和观察时刻</strong>，而不是重新创造一套不一致的道具与人物。当前图像使用低精度角色代理，位置尺寸与机位均属未批准假设。</p></div></div></section>
<section class="section" id="shots"><span class="eyebrow">04 · Shot Plan / 视觉证据</span><h2>四个镜头各自承担什么</h2><p>这些是同一 Blender 场景的实际关键帧，不是靠文字代替的想象图，也不是经观众验证的正式分镜。</p></section>
__SHOTS__
<section class="section" id="checks"><span class="eyebrow">05 · 一致性检查 / 失败与进步</span><h2>几何改善了多少？仍缺什么？</h2>
<p>按旧版→第一轮→第二轮比较同一 K 区域 12 条射线；数值只说明所取样线段是否被模型挡住，不能转译成“观众能认出钥匙”的百分比。</p>
<table><thead><tr><th>试验</th><th>首次显露 f18</th><th>蓝夹重遮 f35</th><th>解释</th></tr></thead><tbody>__ROWS__</tbody></table>
<div class="compare">__COMPARE__</div>
<h3 style="margin-top:36px">切点状态：程序化离散检查</h3>
<p>Shot02→03 右手代理在连续两帧的位移为 <strong>__HAND_DELTA__ 米</strong>；蓝夹、纸叠状态未跳变。Shot03→04 切点前钥匙位移为 <strong>__KEY_DELTA__ 米</strong>，拾取前共用同一把钥匙模型。<br>这只能作为状态一致性的初步证据；连续速度、手别、肢体接触、演员视线和叙事可读性仍需继续检查。</p></section>
<section class="section"><span class="eyebrow">06 · 审阅门槛</span><h2>哪些结论还不能批准</h2>
<div class="unknown">
<div><strong>Beat 表达效果</strong><span>尚未证明观众能读懂“先知→重遮→再次发现”的悬念与节奏；B1–B6 是导航解释，不是正式 Schema。</span></div>
<div><strong>人体动作与视线</strong><span>白模是椭球人体和手掌代理，无真实关节 Rig、眼线动作及物体接触力学。</span></div>
<div><strong>镜头时长与连续动画</strong><span>15 个离散帧不等于 35–40 秒影片，跨切方向相同也不等于速度/运动相位真正连续。</span></div>
<div><strong>导演与数据审批</strong><span>这是低成本四镜预演候选；没有生成 H3、修改已批准版本或执行 WAR-35 正式 Candidate/Diff/Review。</span></div>
</div></section>
<footer>Canvas Lab · WAR-37 / WAR-42 · R2 四镜可视样例 · 本地 Eric 研究证据。<br>
Source SHA __SOURCE_SHA__ · SceneSpec v0.2 SHA __SCENE_SHA__ · 未获正式 WAR-35 Approval。<br>
此临时页面仅用于一次完整工作流的视觉审阅；未来是否分拆为 Beat / 3D / Shot / Review 的 Canvas 节点，待根据实际阅读体验再决定。</footer></main>
<div class="lightbox" id="lightbox"><button id="close-lightbox">关闭 ×</button><img id="lightbox-img" alt="放大白模"><div class="caption" id="lightbox-caption"></div></div>
<script id="frame-data" type="application/json">__FRAME_DATA__</script>
<script>
const frames=JSON.parse(document.getElementById("frame-data").textContent);
let index=0,clock=null;
const $=id=>document.getElementById(id);
function show(){
  const f=frames[index];
  $("player-image").src=f.filename;
  $("player-marker").textContent=f.shot+" · "+(index+1)+" / "+frames.length+" · f"+f.frame;
  $("player-title").textContent=f.narrativeState;
  $("player-audience").textContent="观众此时应获得的信息："+f.audienceKnowledge;
  $("player-state").textContent="此图是共享 3D 白模静帧，不是演员完成的镜头。";
}
function move(dir){index=(index+dir+frames.length)%frames.length;show()}
$("prev").onclick=()=>move(-1);
$("next").onclick=()=>move(1);
$("play").onclick=()=>{
 if(clock){clearInterval(clock);clock=null;$("play").textContent="自动翻页（示意）";return}
 clock=setInterval(()=>move(1),2000);$("play").textContent="停止翻页";
};
show();
const lb=$("lightbox");
document.querySelectorAll("figure.frame").forEach(card=>{
 const open=()=>{
  $("lightbox-img").src=card.dataset.src;
  $("lightbox-caption").textContent=card.dataset.caption;
  lb.classList.add("show");
 };
 card.addEventListener("click",open);
 card.addEventListener("keydown",e=>{if(e.key==="Enter")open()});
});
$("close-lightbox").onclick=()=>lb.classList.remove("show");
lb.addEventListener("click",e=>{if(e.target===lb)lb.classList.remove("show")});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){lb.classList.remove("show");return}
 if(lb.classList.contains("show"))return;
 if(e.key==="ArrowLeft")move(-1);
 if(e.key==="ArrowRight")move(1);
});
</script></body></html>'''
data=json.dumps(REPORT["frames"],ensure_ascii=False).replace("</","<\\/")
changes={"__BEATS__":"".join(beat_html),"__SHOTS__":"".join(shot_html),"__ROWS__":trs,"__COMPARE__":comparison,
         "__HAND_DELTA__":str(REPORT["checks"]["shot02To03RHandDisplacementMeters"]),
         "__KEY_DELTA__":str(REPORT["checks"]["shot03To04KeyMovementMeters"]),
         "__FIRST_IMAGE__":REPORT["frames"][0]["filename"],"__FRAME_DATA__":data,
         "__SOURCE_SHA__":SPEC["source"]["sourceSha"][:16]+"…","__SCENE_SHA__":V2["blendSha256"][:16]+"…"}
for find,replace in changes.items():
    assert page.count(find)==1,(find,page.count(find))
    page=page.replace(find,replace)
output=GEO/"director-review.html"
assert not output.exists()
output.write_text(page,encoding="utf8")
print("HTML_CREATED",output,output.stat().st_size,"SHA256",hashlib.sha256(output.read_bytes()).hexdigest(),
      "FRAMES",len(REPORT["frames"]),"BEATS",len(SPEC["narrativeBeats"]))
