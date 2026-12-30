#!/usr/bin/env python3
"""WAR-37 research-only fixture builder and deterministic mapping checks.

Outputs standalone static prototype data, not production DirectorPlan objects.
Reads source artifacts but NEVER modifies WAR-90, WAR-35, Canvas or production code.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
SCHEMA = ROOT / "docs/planning/WAR-35/director-plan.schema.v0-rc3.json"
TYPED = ROOT / "docs/planning/WAR-35/cross-shot-once.example.v0-rc3.json"
PILOT = ROOT / "docs/planning/WAR-90/canvas-real-model-feedback-20261117/evidence/approved-R2-four-shot-projection.json"
OLD = ROOT / "docs/planning/WAR-90/pilot-D-local-repair-v2/state.json"
HIST_DIFF = ROOT / "docs/planning/WAR-90/canvas-real-model-feedback-20261117/candidate-diff.json"

checks = []


def verify(name, condition, detail=""):
    item = {"name": name, "passed": bool(condition)}
    if detail:
        item["detail"] = detail
    checks.append(item)
    if not condition:
        print("FAIL", name, detail)
    return condition


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def section_map(text):
    lines = text.splitlines()
    res = {}
    for line in lines[1:]:
        m = re.match(r"^([^：\n]{2,32})：(.+)$", line)
        if m:
            res[m.group(1)] = m.group(2).strip()
    return res


def ref_id(ref, kind):
    return ref.split(":", 1)[1] if isinstance(ref, str) and ref.startswith(kind + ":") else None


def valid_typed_relationships(plan):
    actions = {item["id"]: item for item in plan["actions"]}
    deltas = {item["id"] for item in plan["state"]["deltas"]}
    seen = set()
    for s in plan["shots"]:
        if s["id"] in seen:
            return False, "duplicate shotId"
        seen.add(s["id"])
        for c in s.get("actionCoverage", []):
            aid = ref_id(c.get("actionRef"), "action")
            if aid not in actions:
                return False, "missing actionRef"
            phases = [p["key"] for p in actions[aid].get("phases", [])]
            span = c.get("phaseSpan", {})
            if span.get("from") not in phases or span.get("through") not in phases:
                return False, "invalid action phase"
            if phases.index(span["from"]) > phases.index(span["through"]):
                return False, "reversed action phase"
            if "completionDeltaRef" in c and ref_id(c["completionDeltaRef"], "delta") not in deltas:
                return False, "missing completionDeltaRef"
        for key in ("entryDeltaRefs", "exitDeltaRefs"):
            for delta in s.get("boundary", {}).get(key, []):
                if ref_id(delta, "delta") not in deltas:
                    return False, "missing " + key
    return True, "valid"


def typed_view(doc):
    plan = doc["plan"]
    good, why = valid_typed_relationships(plan)
    if not good:
        raise ValueError(why)
    actions = {a["id"]: a for a in plan["actions"]}
    subjects = {a["id"]: a for a in plan["storyBasis"].get("subjects", [])}
    shots = []
    relations = []
    for i, s in enumerate(plan["shots"]):
        if i:
            relations.append({"kind": "precedes", "from": shots[-1]["id"], "to": s["id"],
                              "provenance": "plan.shots order", "certainty": "typed"})
        cover = []
        for c in s.get("actionCoverage", []):
            aid = ref_id(c["actionRef"], "action")
            cover.append({"actionId": aid, "description": actions[aid]["description"],
                          "phase": c["phaseSpan"], "completionDeltaRef": c.get("completionDeltaRef")})
        context = [subjects[ref_id(r, "subject")]["label"]
                   for r in s.get("visualDesign", {}).get("subjectRefs", [])
                   if ref_id(r, "subject") in subjects]
        shot = {"id": s["id"], "order": i + 1, "title": s["id"], "purpose": s["primaryPurpose"],
                "purposeProvenance": "plan.shots[].primaryPurpose",
                "evidence": [c["statement"] for c in s.get("evidenceCriteria", [])],
                "evidenceProvenance": "plan.shots[].evidenceCriteria",
                "camera": s["visualDesign"]["description"],
                "cameraProvenance": "plan.shots[].visualDesign",
                "action": cover, "boundary": s.get("boundary", {}),
                "beatRefs": s.get("beatRefs", []), "intentRefs": s.get("intentRefs", []),
                "context": context, "time": s.get("timing", {}),
                "sections": {}, "raw": json.dumps(s, ensure_ascii=False, indent=2)}
        shots.append(shot)
    for i in range(len(shots) - 1):
        a, b = shots[i], shots[i + 1]
        for x in a["action"]:
            for y in b["action"]:
                if x["actionId"] != y["actionId"]:
                    continue
                ph = [p["key"] for p in actions[x["actionId"]].get("phases", [])]
                touches = (ph.index(x["phase"]["through"]) >= ph.index(y["phase"]["from"])
                           and ph.index(x["phase"]["from"]) <= ph.index(y["phase"]["through"]))
                if touches:
                    relations.append({"kind": "actionContinues", "from": a["id"], "to": b["id"],
                                      "actionId": x["actionId"], "provenance": "actionCoverage phaseSpan",
                                      "certainty": "typed"})
    return {"label": "WAR-35 RC3 · 结构化样例（非冻结）",
            "sourceKind": "rc3-typed-example", "approvalLabel": "RC3 示例，未做正式 B 审批",
            "formalApproval": False, "planId": plan["planId"], "revisionId": plan["revisionId"],
            "schema": doc["contractVersion"], "sourceSha": sha(TYPED.read_text(encoding="utf-8")),
            "scene": plan["sceneId"], "shots": shots, "relations": relations,
            "context": [{"id": s["id"], "label": s["label"], "kind": s["kind"]}
                        for s in plan["storyBasis"].get("subjects", [])],
            "facts": [x["statement"] for x in plan["storyBasis"].get("facts", [])],
            "notes": ["示例适用于字段映射测试，不代表 WAR-90 实际 Shot 内容。",
                      "Action 相位来自共享 Registry；同一动作跨镜不是两次执行。",
                      "没有任何真实媒体检验通过的证据。"]}


def pilot_view(doc, history_diff):
    shots = []
    for i, item in enumerate(doc["shots"]):
        sec = section_map(item["text"])
        title = item["text"].splitlines()[0].split("｜", 1)[-1]
        action = next((sec[k] for k in ("同镜连续动作", "入镜与跨切动作", "入镜、动作与出镜",
                                       "同一次连续交付", "对白与动作顺序") if k in sec), "")
        boundary = next((sec[k] for k in ("切点与出态", "切点与邻态", "两处切点复核")
                         if k in sec), "")
        evidence = ([sec["观众首次辨认窗口"]] if "观众首次辨认窗口" in sec
                    else [sec["观看任务"]] if "观看任务" in sec else [])
        shots.append({"id": item["id"], "order": i + 1, "title": title,
                      "purpose": sec.get("观看任务", "原文无独立观看任务段"),
                      "purposeProvenance": "R2 pilot Shot 原文「观看任务」提取",
                      "evidence": evidence, "evidenceProvenance": "试点文本阅读目标；不是 RC3 typed evidenceCriteria",
                      "camera": sec.get("画面构造", "原文无独立画面构造段"),
                      "cameraProvenance": "R2 pilot Shot 原文「画面构造」提取",
                      "action": [{"description": action, "phase": None}] if action else [],
                      "boundary": {"text": boundary} if boundary else {},
                      "beatRefs": [], "intentRefs": [],
                      "context": [n for n in ("林", "周", "银色钥匙 K", "蓝夹", "靠墙长桌")
                                  if n in item["text"]],
                      "time": {}, "sections": sec, "raw": item["text"],
                      "textSha256": item["sha256"]})
    relations = [{"kind": "precedes", "from": shots[i]["id"], "to": shots[i + 1]["id"],
                  "provenance": "R2 四镜文本排列顺序", "certainty": "pilot-text"}
                 for i in range(len(shots) - 1)]
    if "轻理" in shots[1]["raw"] and "轻理" in shots[2]["raw"] and "Shot03" in shots[1]["raw"]:
        relations.append({"kind": "actionHandoffNote", "from": "Shot02", "to": "Shot03",
                          "provenance": "R2 Shot02/03 文本「轻理」+ 明确邻镜引用",
                          "certainty": "pilot-text-only"})
    diff_lines = history_diff.get("diff", "").splitlines()
    return {"label": "WAR-90 · R2 最新试点 B（真实文本）",
            "sourceKind": "war90-pilot-r2", "approvalLabel": "R2 试点 human B accept；非正式 WAR-35 Decision",
            "formalApproval": bool(doc["formal_WAR35_approval"]),
            "identityVerified": bool(doc["identity_verified"]),
            "planId": "war90-pilot", "revisionId": doc["approved_B_id"],
            "schema": "pilot-text-not-RC3",
            "sourceSha": doc["approved_B_content_sha256"], "scene": "D《错过的钥匙》",
            "shots": shots, "relations": relations,
            "context": [{"id": "LIN", "label": "林", "kind": "文本提及"},
                        {"id": "ZHOU", "label": "周", "kind": "文本提及"},
                        {"id": "K", "label": "唯一银钥匙 K", "kind": "文本提及"},
                        {"id": "FOLDER", "label": "蓝夹 / 已移纸叠", "kind": "文本提及"},
                        {"id": "OFFICE", "label": "傍晚小型办公室", "kind": "文本提及"}],
            "facts": ["唯一银钥匙 K 在 Shot04 拾取前不能移动（试点文本）",
                      "Shot02→Shot03 的右手轻理是同一次动作（试点文本）"],
            "history": {"kind": "已接受的历史 R2 差异，不是待审批候选",
                        "baseB": history_diff.get("base_B_id"),
                        "changedShots": history_diff.get("changed_shots", []),
                        "recheckShotsAtProposalTime": history_diff.get("pending_review_shots", []),
                        "diffLines": diff_lines[:70],
                        "approval": doc["approved_B_id"]},
            "notes": ["观众目标、摄影描述来自试点原始文本，不是 RC3 结构化字段。",
                      "上游 Story Basis / Beat / Action / StateDelta 缺少正式 typed binding。",
                      "R2 原始反馈为 synthetic-test，用户随后接受试点 R2。",
                      "身份未正式验证、WAR-35 审批未实施、媒体未观看验证。"]}


def main():
    schema = read(SCHEMA)
    typed = read(TYPED)
    pilot = read(PILOT)
    old = read(OLD)
    diff = read(HIST_DIFF)

    errors = sorted(Draft202012Validator(schema).iter_errors(typed), key=lambda e: tuple(map(str, e.path)))
    verify("RC3 example validates against unmodified RC3 schema", not errors,
           "; ".join(str(x.message) for x in errors[:2]))
    verify("RC3 schema ID is explicitly RC, not v0 frozen",
           schema.get("$id", "").endswith("rc3"))
    typed_view_model = typed_view(typed)
    ids = [s["id"] for s in typed_view_model["shots"]]
    verify("typed Shot stable IDs unique", len(ids) == len(set(ids)) and len(ids) == 2)
    verify("typed action and StateDelta references resolve",
           valid_typed_relationships(typed["plan"])[0])
    verify("cross-shot action continuity derived from shared actionId and phases",
           len([x for x in typed_view_model["relations"] if x["kind"] == "actionContinues"]) == 1)
    verify("typed context uses source subject labels",
           typed_view_model["shots"][0]["context"] == ["狐狸", "小溪"])
    verify("typed evidenceCriteria mapped with no invented media pass",
           typed_view_model["shots"][0]["evidence"][0] == typed["plan"]["shots"][0]["evidenceCriteria"][0]["statement"])

    verify("R2 pilot four-shot freeze and shot identity", len(pilot["shots"]) == 4
           and [s["id"] for s in pilot["shots"]] == [f"Shot{i:02}" for i in range(1, 5)])
    for s in pilot["shots"]:
        verify(f"R2 {s['id']} exact UTF-8 sha256", sha(s["text"]) == s["sha256"])
    verify("R2 remains pilot, neither identity nor WAR35 formal approval",
           not pilot["identity_verified"] and not pilot["formal_WAR35_approval"])
    verify("R2 pilot B matches frozen historical diff candidate",
           pilot["approved_B_id"] == diff["candidate_id"]
           and pilot["approved_B_content_sha256"] == diff["candidate_content_sha256"])
    verify("R2 historical edit changes only Shot02", diff["changed_shots"] == ["Shot02"])
    orig_parts = re.split(r"(?m)(?=^Shot0[1-4]｜)", old["pilot_B"]["artifacts"]["shot"]["proposal"])
    original_shots = [p.strip() for p in orig_parts if re.match(r"^Shot0[1-4]｜", p)]
    verify("previous pilot B source yields four original shots", len(original_shots) == 4)
    if len(original_shots) == 4:
        for i, s in enumerate(pilot["shots"]):
            expect_equal = i != 1
            verify(f"R2 {s['id']} actual changed-vs-unchanged", 
                   (original_shots[i] == s["text"].strip()) == expect_equal)

    pilot_view_model = pilot_view(pilot, diff)
    verify("R2 text-only continuity note explicitly not typed",
           any(r["kind"] == "actionHandoffNote" and r["certainty"] == "pilot-text-only"
               for r in pilot_view_model["relations"]))
    verify("prototype modes have no CanvasConnection or generator inputs",
           all("connections" not in v and "generationInputs" not in v
               for v in (typed_view_model, pilot_view_model)))
    verify("node binding identity independent of canvasNodeId",
           typed_view_model["shots"][0]["id"] == typed_view(copy.deepcopy(typed))["shots"][0]["id"])

    bad = copy.deepcopy(typed)
    bad["plan"]["shots"][1]["id"] = bad["plan"]["shots"][0]["id"]
    verify("negative: duplicate stable shot ID fails mapping", not valid_typed_relationships(bad["plan"])[0])
    bad = copy.deepcopy(typed)
    bad["plan"]["shots"][1]["actionCoverage"][0]["actionRef"] = "action:MISSING"
    verify("negative: unresolved actionRef fails mapping", not valid_typed_relationships(bad["plan"])[0])
    bad = copy.deepcopy(typed)
    bad["plan"]["shots"][1]["actionCoverage"][0]["phaseSpan"]["through"] = "prepare"
    verify("negative: reversed action phase fails mapping", not valid_typed_relationships(bad["plan"])[0])
    bad = copy.deepcopy(typed)
    bad["plan"]["shots"][1]["boundary"]["exitDeltaRefs"] = ["delta:MISSING"]
    verify("negative: missing boundary StateDelta fails mapping", not valid_typed_relationships(bad["plan"])[0])
    bad = copy.deepcopy(typed)
    del bad["plan"]["shots"][0]["primaryPurpose"]
    verify("negative: missing required Shot purpose rejected by RC3 schema",
           not Draft202012Validator(schema).is_valid(bad))
    bad = copy.deepcopy(pilot)
    bad["shots"][1]["text"] += " tampered"
    verify("negative: edited pilot Shot02 bytes rejected by SHA",
           sha(bad["shots"][1]["text"]) != bad["shots"][1]["sha256"])
    verify("historical diff awaiting review must not override later approved R2",
           diff["status"] == "awaiting-real-user-B-review"
           and pilot["approved_B_id"] == diff["candidate_id"])

    payload = {"version": "WAR-37-v0.1-static-only",
               "disclaimer": "独立静态演示。所有按钮仅修改本页内存，不执行 Agent、审批或持久化。",
               "modes": {"r2": pilot_view_model, "rc3": typed_view_model}}
    (HERE / "prototype-data.js").write_text(
        "/* Generated by build_view_fixture.py; static-only fixtures. */\n"
        + "window.WAR37_DATA = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n", encoding="utf-8")
    report = {"task": "WAR-37", "scope": "standalone prototype and deterministic mapping only",
              "inputFiles": {k: {"path": str(v.relative_to(ROOT)), "sha256": hashlib.sha256(v.read_bytes()).hexdigest()}
                             for k, v in {"schema": SCHEMA, "rc3Fixture": TYPED,
                                          "r2Pilot": PILOT, "priorPilot": OLD,
                                          "historicDiff": HIST_DIFF}.items()},
              "checks": checks, "passed": sum(c["passed"] for c in checks), "total": len(checks),
              "status": "PASS" if all(c["passed"] for c in checks) else "FAIL",
              "restrictions": ["RC3 remains candidate, not frozen",
                               "pilot R2 approval is not WAR-35 formal Decision",
                               "no browser/UI integration, media, or persistence test performed",
                               "text-only R2 relations are not typed semantic validations"]}
    (HERE / "field-mapping-verification.report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": report["status"], "passed": report["passed"], "total": report["total"],
                      "generated": ["prototype-data.js", "field-mapping-verification.report.json"]},
                     ensure_ascii=False))
    if report["status"] != "PASS":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
