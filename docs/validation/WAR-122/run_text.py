"""Run a frozen comparison cell into a new directory, retaining exact input and model output."""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TOOLS = ROOT / ".agents/skills/canvas-video-director/scripts"
sys.path.insert(0, str(TOOLS))
from draft_packet import SKILL, build_packet

IMAGE = Path("/home/sean/projects/ComfyUI/input/XIA55_ref3_fox-creek-spatial.png")
IMAGE_SHA = "23d8a4fe56a3a249c1d81fa6d54dd70632c9820b63b7620b9fa82da46a21bffa"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=("creek", "cake", "station"))
    parser.add_argument("arm", choices=("baseline", "candidate"))
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    src = HERE / "cases" / args.case
    mode = "Ref2VA" if args.case == "creek" else "T2VA"
    packet = build_packet(src.with_suffix(".txt").read_text(), src.with_suffix(".brief").read_text(),
                          mode, SKILL / "SKILL.md" if args.arm == "candidate" else None)
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=False)
    (out / "input.md").write_text(packet)
    cmd = ["codex", "exec", "--ignore-user-config", "--ignore-rules", "--ephemeral",
           "--skip-git-repo-check", "-s", "read-only", "-m", "gpt-6.2-sol",
           "-c", 'model_reasoning_effort="medium"', "-c", 'web_search="disabled"',
           "--json", "-o", str(out / "answer.md")]
    if mode == "Ref2VA":
        assert hashlib.sha256(IMAGE.read_bytes()).hexdigest() == IMAGE_SHA
        cmd.extend(["-i", str(IMAGE)])
    env = os.environ.copy()
    for key in ("CODEX_THREAD_ID", "PI_SESSION_ID", "HIVE_CONVERSATION_ID"):
        env.pop(key, None)
    with tempfile.TemporaryDirectory() as tmp, (out / "events.jsonl").open("w") as log, (out / "stderr.txt").open("w") as err:
        result = subprocess.run([*cmd, "-"], input=packet, text=True, cwd=tmp, env=env, stdout=log, stderr=err)
    (out / "run.json").write_text(json.dumps({"command": cmd + ["-"], "cli": subprocess.check_output(
        ["codex", "--version"], text=True).strip(), "exit": result.returncode,
        "image_sha256": IMAGE_SHA if mode == "Ref2VA" else None}, ensure_ascii=False, indent=2) + "\n")
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
