"""Compile a pinned director handoff into per-generation requests, without submitting them."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from raw_ijson_gate import parse_raw_ijson

BASE = ["integrated_multimodal_description", "overall_soundscape", "non_diegetic_music"]
FRAME_MODES = {"first": "I2VA", "last": "L2VA", "both": "FL2VA"}
REF = ["subject_definitions", "summary", "retention_analysis", "detailed_description", *BASE[1:]]
TIME = r"(\d{2}):([0-5]\d)\.(\d{3})"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def fields(obj, required, optional=""):
    check(isinstance(obj, dict), "expected an object")
    missing = set(required.split()) - obj.keys()
    extra = obj.keys() - set((required + " " + optional).split())
    check(not missing and not extra, f"missing fields {sorted(missing)}, unsupported fields {sorted(extra)}")


def digest(data):
    return sha256(data).hexdigest()


def index(items, key="id"):
    check(isinstance(items, list), "expected an array of records")
    result = {}
    for item in items:
        name = item[key]
        check(isinstance(name, str) and name.strip() and name not in result, f"invalid or duplicate {key}: {name}")
        result[name] = item
    return result


def read_pinned(record, base):
    fields(record, "path sha256")
    path = (base / record["path"]).resolve()
    data = path.read_bytes()
    check(digest(data) == record["sha256"], f"content changed: {path}")
    return path, data


def excerpt(documents, location):
    fields(location, "document first last")
    lines = documents[location["document"]].decode().splitlines()
    a, b = location["first"], location["last"]
    check(type(a) is int and type(b) is int and 1 <= a <= b <= len(lines), f"invalid source range: {location}")
    text = "\n".join(lines[a-1:b])
    check(text.strip(), f"empty excerpt: {location}")
    return text


def source_shots(handoff, docs):
    if "directorPackage" not in handoff:
        shots = handoff["shotIndex"]
        for shot in shots:
            fields(shot, "id source actions")
            excerpt(docs, shot["source"])
            for action in shot["actions"]:
                fields(action, "id source")
                excerpt(docs, action["source"])
            index(shot["actions"])
        return index(shots), {}
    check("shotIndex" not in handoff, "DirectorPackage already owns the Shot Plan")
    import jsonschema
    package = parse_raw_ijson(docs[handoff["directorPackage"]])
    # The published freeze changes only $id/title/description of RC4 (§33).
    # Pin the validation keywords of the published schema to work in a source archive.
    schema = json.loads((ROOT / "director-contract/war35/director-plan.schema.v0-rc4.json").read_bytes())
    rules = {k: v for k, v in schema.items() if k not in ("$id", "title", "description")}
    check(digest(json.dumps(rules, sort_keys=True).encode()) == "c47d13147879582a17515e02a4ed7337315a1d080ad7fb01d01f21d383fbcfd3", "WAR-35 schema rules drifted")
    error = next(jsonschema.Draft202012Validator(schema).iter_errors(package), None)
    if error:
        raise ValueError(f"invalid DirectorPackage at {error.json_path}: {error.message}")
    plan = package["plan"]
    snapshots = index(package.get("sourceSnapshots", []), "sourceId")
    for source in plan["storyBasis"]["sources"]:
        snap = snapshots.get(source["sourceId"], {})
        check(source["mediaKind"] == "text" and isinstance(snap.get("text"), str)
              and digest(snap["text"].encode()) == snap["contentSha256"] == source["contentSha256"],
              "DirectorPackage needs matching inline text source bytes")
    actions = index(plan.get("actions", []))
    deltas = index(plan.get("state", {}).get("deltas", []))
    beats = index(plan["beats"])
    blocking = index(plan.get("blockings", []))
    subjects = index(plan["storyBasis"].get("subjects", []))
    source_ids = set(index(plan["storyBasis"]["sources"], "sourceId"))
    for fact in plan["storyBasis"]["facts"]:
        check(fact["sourceRefs"] and set(fact["sourceRefs"]) <= source_ids, "unresolved story fact source")
    completions = set()
    check(plan.get("shots"), "DirectorPackage has no Shot Plan")
    shots = index(plan["shots"])
    for shot in shots.values():
        for prefix, refs, registry in (
            ("beat:", shot.get("beatRefs", []), beats),
            ("blocking:", shot.get("blockingRefs", []), blocking),
            ("subject:", shot["visualDesign"].get("subjectRefs", []), subjects),
            ("delta:", shot.get("boundary", {}).get("entryDeltaRefs", []), deltas),
            ("delta:", shot.get("boundary", {}).get("exitDeltaRefs", []), deltas),
        ):
            check(all(ref.startswith(prefix) and ref[len(prefix):] in registry for ref in refs),
                  f"unresolved {prefix} reference in shot {shot['id']}")
        for coverage in shot.get("actionCoverage", []):
            ref = coverage["actionRef"]
            action = actions[ref.removeprefix("action:")]
            if span := coverage.get("phaseSpan"):
                phases = list(index(action.get("phases", []), "key"))
                check(span["from"] in phases and span["through"] in phases
                      and phases.index(span["from"]) <= phases.index(span["through"]), "invalid action phase span")
            if delta := coverage.get("completionDeltaRef"):
                check(delta == action.get("completion", {}).get("deltaRef")
                      and deltas[delta.removeprefix("delta:")]["triggerRef"] == ref
                      and delta not in completions, f"invalid action completion: {delta}")
                completions.add(delta)
    return shots, {key: plan[key] for key in ("planId", "sceneId", "revisionId")}


def millis(match):
    m, s, ms = map(int, match.groups())
    return (m * 60 + s) * 1000 + ms


def inspect_prompt(prompt, mode, refs, starts, secs, cues):
    names = REF if mode == "Ref2VA" else BASE
    keyframes = mode in FRAME_MODES.values()
    if keyframes:
        front, gap, content = prompt.partition("\n\n")
        check(gap and "\n" not in front, "missing single-line keyframe alignment instruction")
    else:
        content = prompt
    headers = list(re.finditer(r"^([a-z_]+):", content, re.M))
    check([m[1] for m in headers] == names and not content[:headers[0].start()].strip(),
          "wrong H3 sections or order")
    sections = {}
    for i, match in enumerate(headers):
        end = headers[i+1].start() if i+1 < len(headers) else len(content)
        sections[match[1]] = content[match.end():end].strip()
    check(all(sections.values()), "empty H3 section")
    labels = re.findall(r"<(?:Picture|Video|Audio)\b[^>]*>", prompt, re.I)
    slots = {f"<Picture {i+1}>" for i in range(len(refs))}
    # FL2VA's canonical header spells the two slots without angle brackets.
    valid_slots = set(labels) <= slots if keyframes else set(labels) == slots
    check(valid_slots, "reference label/slot mismatch")
    subjects = set(re.findall(r"<Subject\b[^>]*>", prompt, re.I))
    definitions = re.findall(r"^(<Subject [1-9]\d*>)\s+is\b", sections.get("subject_definitions", ""), re.M)
    check(subjects == set(definitions) and len(definitions) == len(subjects), "unresolved Subject definition")
    desc = sections["detailed_description" if mode == "Ref2VA" else BASE[0]]
    shot_marks = list(re.finditer(r"\[Shot\s+(\d+)\]", desc))
    check([m[1] for m in shot_marks] == [str(i+1) for i in range(len(starts))], "prompt shot order/count")
    check(all(1 <= int(n) <= len(starts) for n in re.findall(r"\[Shot (\d+)\]", prompt)),
          "unresolved shot in H3 sections")
    times = list(re.finditer(TIME, prompt))
    check(len(times) == len(re.findall(r"\b\d+:\d+(?:\.\d+)?", prompt)), "malformed H3 timestamp")
    check(all(millis(m) <= secs*1000 for m in times), "prompt timestamp outside editorial duration")
    resolved = []
    for i, mark in enumerate(shot_marks):
        end = shot_marks[i+1].start() if i+1 < len(shot_marks) else len(desc)
        section = desc[mark.end():end]
        if i:
            t = re.match(r"\s*At " + TIME, section, re.I)
            check(t and round(millis(t)*24/1000) == starts[i], "prompt cut time disagrees with Join")
        events = [millis(m) for m in re.finditer(TIME, section)]
        start_ms = round(starts[i]*1000/24)
        end_ms = round(starts[i+1]*1000/24) if i+1 < len(starts) else secs*1000
        check(events == sorted(events) and all(t >= start_ms and
              (t < end_ms if i+1 < len(starts) else t <= end_ms) for t in events),
              "shot-local timestamp outside span or out of order")
        # Speaker may precede a speech verb. Never borrow a tag across another cue or sentence.
        for speech in re.finditer(r"<d>\[([^\]\n]+)\]\s*([^<>]+)</d>", section):
            prefix = section[:speech.start()].split("</d>")[-1]
            tag = re.search(r"\((S[1-9]\d*)\)[^.!?。！？\n()<>]*$", prefix)
            check(len(resolved) < len(cues), "undeclared prompt dialogue")
            shot, cue = cues[len(resolved)]
            check(shot == i and (cue["language"], cue["text"]) == (speech[1], speech[2].strip()),
                  "dialogue language, text or shot differs from source")
            if tag:
                check(tag[1] == cue["tag"], "explicit speaker differs from source cue")
                method = "adjacent-tag"
            else:
                anchor = cue.get("attribution")
                check(anchor, "missing explicit speaker or reviewed attribution")
                fields(anchor, "introduction lead")
                intro, lead = anchor["introduction"], anchor["lead"]
                # A reviewed mapping for this exact utterance. Never infer from the most recent S tag.
                before = section[:speech.start()]
                check(isinstance(intro, str) and re.findall(r"\((S[1-9]\d*)\)", intro) == [cue["tag"]]
                      and before.count(intro) == 1 and section.count(intro) == 1
                      and isinstance(lead, str) and lead.strip() and "<" not in lead
                      and prefix.rstrip().endswith(lead) and section.count(lead) == 1
                      and before.index(intro) + len(intro) <= len(before.rstrip()) - len(lead),
                      "reviewed speaker attribution does not resolve in this shot")
                method = "reviewed-attribution"
            resolved.append({"cue_ref": cue["id"], "speaker_tag": cue["tag"], "binding": method})
    check(len(resolved)*2 == len(re.findall(r"</?d\b", prompt, re.I)) and len(resolved) == len(cues),
          "dialogue inventory differs from prompt")
    return resolved


def compile_handoff(file, expected_sha):
    raw = file.read_bytes()
    check(digest(raw) == expected_sha, "handoff differs from pinned review input")
    h = parse_raw_ijson(raw)
    fields(h, "version documents dialogue units", "shotIndex directorPackage seams dialogueSource")
    check(type(h["version"]) is int and h["version"] == 1 and bool(h["units"]) and ("shotIndex" in h or "directorPackage" in h), "invalid handoff")
    check(isinstance(h["documents"], dict) and h["documents"], "expected pinned documents")
    docs = {k: read_pinned(v, file.parent)[1] for k, v in h["documents"].items()}
    shots, identity = source_shots(h, docs)
    units = index(h["units"])
    ordered = [s for u in units.values() for s in u["shots"]]
    check(ordered == list(shots), "Shot Plan omitted, reordered or duplicated")
    dialogue = index(h["dialogue"])
    speakers = {}
    mapped = {}
    # For line-form dialogue, inventory the actual screenplay span independently of the cues.
    # Restrict to explicitly attributed, quoted lines. Free-form dialogue needs a reviewed transcription.
    source = h.get("dialogueSource")
    check(not dialogue or source, "declared dialogue requires a screenplay range")
    authored = []
    if source:
        for offset, line in enumerate(excerpt(docs, source).splitlines()):
            clean = line.strip().removeprefix(">").strip().replace("**", "")
            match = re.fullmatch(r'([^：:]+)[：:]\s*([“「"])(.+)([”」"])', clean)
            if match:
                check((match[2], match[4]) in [("“", "”"), ("「", "」"), ('"', '"')], "mismatched dialogue quotes")
                authored.append((source["first"] + offset, match[1].strip(), match[3]))
    declared = []
    for cue in dialogue.values():
        fields(cue, "id shot speaker tag language text source", "attribution")
        location = cue["source"]
        excerpt(docs, location)
        check(location["document"] == source["document"] and location["first"] == location["last"]
              and cue["shot"] in shots, "expected a single authored dialogue line")
        declared.append((location["first"], cue["speaker"], cue["text"]))
        check(speakers.setdefault(cue["speaker"], cue["tag"]) == cue["tag"]
              and mapped.setdefault(cue["tag"], cue["speaker"]) == cue["speaker"], "speaker mapping changed")
    check(declared == authored, "dialogue inventory differs from screenplay range")
    check([cue["shot"] for cue in dialogue.values()] ==
          sorted((cue["shot"] for cue in dialogue.values()), key=ordered.index), "dialogue out of Shot Plan order")
    check(isinstance(h.get("seams", []), list), "expected editorial seams array")
    output = []
    for unit in units.values():
        output.append(compile_unit(unit, file.parent, docs, shots, dialogue))
    seams = h.get("seams", [])
    check(len(seams) == len(output)-1, "missing or extra inter-generation seam")
    for i, seam in enumerate(seams):
        fields(seam, "from to source")
        check([seam["from"], seam["to"]] == list(units)[i:i+2], "invalid external seam")
        excerpt(docs, seam["source"])
    return {"handoff_path": str(file.resolve()), "handoff_sha256": expected_sha, "documents": h["documents"], "plan": identity,
            "dialogue": h["dialogue"], "units": output, "editorial_seams": seams, "media_review": "unobserved"}


def compile_unit(u, base, docs, shots, dialogue):
    fields(u, "id target shots joins prompt seconds width height params references", "frames")
    for key in ("shots", "joins", "references"):
        check(isinstance(u[key], list), f"expected array for {key}")
    target = u["target"]
    check(target in ("video-h3-t2v", "video-h3-ref2va", "video-h3-frames", "h3-fast-v1"), "unsupported workflow target")
    mode = "T2VA" if target == "video-h3-t2v" else "Ref2VA"
    secs = u["seconds"]
    check(type(secs) in (float, int) and 4 <= secs <= 15, "editorial seconds must be 4..15")
    expected = u.get("frames")
    if "frames" in u:
        check(type(expected) is int and expected >= 5 and (expected-5) % 17 == 0, "illegal H3 frame count")
    w, h = u["width"], u["height"]
    check(all(type(n) is int and 32 <= n <= 16384 and n % 32 == 0 for n in (w, h)), "invalid H3 dimensions")
    params = u["params"]
    check(isinstance(params, dict) and type(params.get("seed")) is int, "explicit integer seed required")
    if target == "video-h3-frames":
        check(params.get("frameMode") in FRAME_MODES, "expected first/last/both frameMode")
        mode = FRAME_MODES[params["frameMode"]]
        check(len(u["references"]) == (2 if mode == "FL2VA" else 1), "wrong keyframe count")
    ids = u["shots"]
    check(ids and len(u["joins"]) == len(ids)-1, "incomplete internal Joins")
    starts = [0]
    for i, join in enumerate(u["joins"]):
        fields(join, "from_shot_ref to_shot_ref at_frame visual_transition state_relation delta_refs allowed_camera_changes continuity_keys")
        check([join["from_shot_ref"], join["to_shot_ref"]] == ids[i:i+2] and type(join["at_frame"]) is int
              and starts[-1] < join["at_frame"] < secs*24, "invalid Join boundary")
        check(join["visual_transition"] in ("cut", "continuous") and join["state_relation"] == "inherit",
              "unsupported Join transition or state relation")
        check(join["delta_refs"] == [], "timed state deltas require a resolved WAR-52 projection")
        for key in ("allowed_camera_changes", "continuity_keys"):
            check(isinstance(join[key], list) and all(isinstance(v, str) and v.strip() for v in join[key]),
                  f"invalid Join {key}")
        starts.append(join["at_frame"])
    refs = []
    limit = 0 if mode == "T2VA" else (4 if target == "h3-fast-v1" else 6)
    check((mode == "T2VA" or u["references"]) and len(u["references"]) <= limit, "wrong image count")
    fingerprints = set()
    for i, ref in enumerate(u["references"]):
        fields(ref, "asset role")
        path, data = read_pinned(ref["asset"], base)
        check(isinstance(ref["role"], str) and ref["role"].strip() and digest(data) not in fingerprints, "empty role or duplicate reference bytes")
        # Gateway de-duplicates equal images during upload. Bind only verified local images.
        check(path.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"), "unsupported image suffix")
        from PIL import Image
        from io import BytesIO
        with Image.open(BytesIO(data)) as image:
            check(image.format in ("PNG", "JPEG", "WEBP"), "unsupported reference image")
            image.verify()
        fingerprints.add(digest(data))
        refs.append({"label": f"<Picture {i+1}>", "path": str(path), "sha256": digest(data), "role": ref["role"]})
    prompt = excerpt(docs, u["prompt"])
    cues = [(i, c) for i, shot in enumerate(ids)
            for c in dialogue.values() if c["shot"] == shot]
    bindings = inspect_prompt(prompt, mode, refs, starts, secs, cues)
    if target == "h3-fast-v1":
        fields(params, "seed")
        nominal = math.floor(secs * 24 + 0.5)
        frames = nominal + (5-nominal) % 17
        check(0 <= params["seed"] <= 2**53-1 and 256 <= w <= 1344 and 256 <= h <= 768
              and 96 <= frames <= 355, "outside h3-fast-v1 validated parameter range")
        # The fixed runner takes a literal aligned length, not Gateway seconds.
        execution = {"request": {"workflow": target, "parameters": {"prompt": prompt, "seed": params["seed"],
                      "width": w, "height": h, "length": frames},
                      "references": [{"path": r["path"], "role": r["label"] + " " + r["role"]} for r in refs]}}
    else:
        body = {"model": target, "prompt": prompt, "size": f"{w}x{h}", "seconds": secs, "params": params}
        binding = subprocess.run(["node", HERE / "bind.mjs"], input=json.dumps({"mode": mode, "body": body,
                                 "images": [r["sha256"] + Path(r["path"]).suffix for r in refs]}),
                                 text=True, capture_output=True)
        check(binding.returncode == 0, f"Gateway binding failed: {binding.stderr.strip()}")
        preview = json.loads(binding.stdout)
        frames = preview["frame_count"]
        execution = {"body": body, "multipart_images": [r["path"] for r in refs], "binding_preview": preview}
    check(expected is None or expected == frames, "frame count differs from workflow binding")
    # The workflow binds a discrete, sometimes rounded frame length. A cut that
    # is earlier than editorial seconds can still land on or after its final frame.
    # Validate the actual integer timeline, not only the requested seconds.
    ends = [*starts[1:], frames]
    check(all(0 <= start < end <= frames for start, end in zip(starts, ends)),
          "empty or out-of-range shot after workflow frame binding")
    timeline = [{"shot": shots[name], "start": starts[i], "end": ends[i],
                 "cue_refs": [c["id"] for c in dialogue.values() if c["shot"] == name]} for i, name in enumerate(ids)]
    return {"id": u["id"], "target": target, "mode": mode, "seconds": secs, "fps": 24,
            "frames": frames, "prompt_source": u["prompt"], "prompt_sha256": digest(prompt.encode()),
            "references": refs, "dialogue_bindings": bindings, "shots": timeline, "joins": u["joins"], **execution}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("handoff", type=Path)
    parser.add_argument("--sha256", required=True, help="previously recorded digest of the reviewed mapping")
    args = parser.parse_args()
    try:
        result = compile_handoff(args.handoff, args.sha256)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        parser.exit(2, f"H3 compilation failed: {error}\n")
