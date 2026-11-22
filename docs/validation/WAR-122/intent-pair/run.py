"""Reuse the frozen primary invocation for the two intents, each in a fresh session."""
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / ".agents/skills/canvas-video-director/scripts"))
from draft_packet import SKILL, build_packet

intent, arm, dest = sys.argv[1:]
if intent not in ("newcomer", "ensemble") or arm not in ("candidate", "baseline"):
    sys.exit("Use (newcomer|ensemble) (candidate|baseline) NEW_OUTPUT_DIR")
out = Path(dest).resolve()
out.mkdir(parents=True, exist_ok=False)
packet = build_packet((HERE / "source.txt").read_text(), (HERE / f"{intent}.brief").read_text(),
                      "T2VA", SKILL / "SKILL.md" if arm == "candidate" else None)
(out / "input.md").write_text(packet)
record = json.loads((HERE.parent / "runs" / f"station-{arm}" / "run.json").read_text())
cmd = record["command"].copy()
cmd[cmd.index("-o") + 1] = str(out / "answer.md")
env = {k: v for k, v in os.environ.items() if k not in ("CODEX_THREAD_ID", "PI_SESSION_ID", "HIVE_CONVERSATION_ID")}
with tempfile.TemporaryDirectory() as tmp, (out / "events.jsonl").open("w") as log, (out / "stderr.txt").open("w") as err:
    result = subprocess.run(cmd, input=packet, text=True, cwd=tmp, env=env, stdout=log, stderr=err)
record.update(command=cmd, exit=result.returncode, input_sha256=hashlib.sha256(packet.encode()).hexdigest())
(out / "run.json").write_text(json.dumps(record, indent=2) + "\n")
sys.exit(result.returncode)
