"""Add authoritative R2 dialogue/action sequencing, without changing image evidence."""
from pathlib import Path
import hashlib
ROOT=Path(__file__).resolve().parent
GEO=ROOT/"geometry-v0.2"
src=GEO/"director-review-annotated.html"
text=src.read_text("utf8")
css="""
.dialogue{display:flex;gap:8px;flex-wrap:wrap;margin:17px 0 5px}
.line{display:inline-flex;gap:8px;align-items:baseline;padding:7px 13px;border-radius:8px;background:#23384a;border:1px solid #3c5d72;font-size:13px}
.line strong{color:#e9c994}.line em{font-style:normal;color:#b1c8d8}
"""
assert text.count("</style>")==1
text=text.replace("</style>",css+"</style>")
lines={
"Shot01":[("周","钥匙呢？"),("林","刚才还在桌上。")],
"Shot02":[("镜头动作","无新增对白；纸移开 → K 先知 → 蓝夹无意再遮 → 右手轻理起始")],
"Shot03":[("周","你刚刚是不是盖住了什么？"),("林","找到了。 （应发生在揭夹、首次认出和短暂停顿后）")],
"Shot04":[("镜头动作","无新增对白；周伸右手 → 林取 K → 共持 → 周握稳 → 林松开 → 周离开")]
}
for shot,items in lines.items():
    start=text.index('<section id="'+shot+'" class="shot">')
    target='</header><div class="shot-body">'
    at=text.index(target,start)
    assert at>=start
    content='<div class="dialogue">'+''.join(
        '<span class="line"><strong>'+role+'</strong><em>'+line+'</em></span>'
        for role,line in items)+'</div>'
    text=text[:at]+content+text[at:]
output=GEO/"director-review-final.html"
assert not output.exists()
output.write_text(text,encoding="utf8")
print("FINAL_REVIEW",output,output.stat().st_size,hashlib.sha256(output.read_bytes()).hexdigest())
