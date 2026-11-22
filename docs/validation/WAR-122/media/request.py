"""Extract the original code block from one creek answer; never rewrite its prompt."""
import json
import re
import sys
from pathlib import Path

media = Path(__file__).resolve().parent
arm = sys.argv[1]
if arm not in ("baseline", "candidate"):
    sys.exit("Use baseline or candidate.")
answer = (media.parent / "runs" / f"creek-{arm}" / "answer.md").read_text()
blocks = re.findall(r"^```[^\n]*\n(.*?)\n```\s*$", answer, re.S | re.M)
if len(blocks) != 1 or "subject_definitions" not in blocks[0]:
    sys.exit("Expected one complete H3 block, check the original answer.")
request = {"workflow": "h3-fast-v1", "parameters": {
    "prompt": blocks[0], "seed": 12201, "length": 192, "width": 1024, "height": 576},
    "references": [{"comfy_input": "XIA55_ref3_fox-creek-spatial.png",
                    "role": "<Picture 1> fox appearance, creek light and spatial layout"}]}
with (media / f"{arm}-request.json").open("x") as out:
    json.dump(request, out, ensure_ascii=False, indent=2)
    out.write("\n")
