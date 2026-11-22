"""Assemble a self-contained director drafting request for a text model."""
import argparse
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
ROOT = SKILL.parents[2]
DIRECTOR = ROOT / "docs/planning/WAR-89/director-skill-v0-candidate"
H3 = ROOT / "comfyui-gateway/prompts/skills/h3-prompt-writing"
MODES = ("T2VA", "I2VA", "FL2VA", "L2VA", "Ref2VA")


def build_packet(script, brief, mode, entry=SKILL / "SKILL.md"):
    if not script.strip():
        raise ValueError("The screenplay is empty.")
    if mode != "T2VA" and not brief.strip():
        raise ValueError("Describe the supplied assets and their roles in --brief.")
    cards = [DIRECTOR / "SKILL.md"]
    cards.extend(DIRECTOR / "stages" / f"{stage}.md"
                 for stage in ("intent", "beat", "blocking", "shot-plan"))
    guide = "ref-en.txt" if mode == "Ref2VA" else "base-en.txt"
    cards.extend([H3 / "SKILL.md", H3 / "references" / guide])
    if entry:
        cards.append(entry)
    sections = [f"## {file.relative_to(ROOT)}\n\n{file.read_text(encoding='utf-8')}"
                for file in cards]
    sections.extend([
        "## 本轮请求\n\n根据下列剧本，完成整场研究草案：剧本理解、Director Intent、"
        "Beat、Blocking、Shot Plan 及覆盖全场的可复制 H3 提示词。各阶段均为候选。"
        "中文写导演方案，按 H3 规范写正文。每个独立片段的 H3 正文单独使用一个代码块。"
        "直接作答，无需工具。请保持精练。",
        f"## 执行条件\n\n模式 {mode}\n{brief.strip()}",
        f"## 原剧本\n\n{script.strip()}",
    ])
    return "\n\n".join(sections) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", type=Path)
    parser.add_argument("--mode", choices=MODES, default="T2VA")
    parser.add_argument("--brief", type=Path, help="Intent, timing and actual asset bindings")
    args = parser.parse_args()
    try:
        brief = args.brief.read_text(encoding="utf-8") if args.brief else ""
        print(build_packet(args.script.read_text(encoding="utf-8"), brief, args.mode), end="")
    except (OSError, ValueError) as exc:
        parser.exit(2, f"{parser.prog}: {exc}\n")


if __name__ == "__main__":
    main()
