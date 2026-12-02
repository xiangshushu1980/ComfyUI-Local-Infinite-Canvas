"""Internal WAR-35 adapter. No client-provided manifests or seals accepted."""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "war35"
EXPECTED = {
    "director-plan.schema.v0.1.0.json": "b14149c0bd79e3bca1b17ea21f2949e408cca770fb3d49549c5d85ff647538e7",
    "director-plan.schema.v0-rc4.json": "338af8b84d2b799364d3568b67559ca422ec074398487fec9811e0bff4ab6ee8",
    "phase_b_gate_rules.py": "721da935152216a494164d4281efe9c3f7ccf5138c3746cec331e8fc1a0f38da",
    "raw_ijson_gate.py": "1960e39f713180e7cfdbeb48cc2f965a43daaba303488d14a2f3dd1dad11e11f",
    "verify-d-jcs1.py": "77c883e89633be18f5513d78b414f769ece61ff819cd860b48eb3f407f6bee32",
}
for name, expected in EXPECTED.items():
    if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != expected:
        raise RuntimeError("frozen WAR-35 file mismatch: " + name)
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT))
from raw_ijson_gate import parse_raw_ijson
from phase_b_gate_rules import (
    GATE_PROFILE, dependency_sha, plan_target, seal, stage_b_validate,
    CHECK_VALIDATOR, DECISION_VALIDATOR, RISK_VALIDATOR, ENV,
)
from jsonschema import Draft202012Validator

SCHEMA = Draft202012Validator(json.loads((ROOT / "director-plan.schema.v0.1.0.json").read_bytes()))

def validate_plan(raw):
    pkg = parse_raw_ijson(raw.encode("utf-8"))
    SCHEMA.validate(pkg)
    # Review history is exclusively in the service DB; importing assertions is forbidden.
    if "reviewLedger" in pkg or "revisionControl" in pkg:
        raise ValueError("embedded review or revision assertions not accepted")
    return pkg

def review(pkg, assessments, risks):
    target = plan_target(pkg)
    checks = []
    members_seen = set()
    for item in assessments:
        if set(item) != {"id", "gate", "member", "result"}:
            raise ValueError("unexpected check assessment fields")
        member_key = (item["gate"], item["member"])
        if member_key in members_seen:
            raise ValueError("duplicate member assessment")
        members_seen.add(member_key)
        ver, title, method, kind = GATE_PROFILE[item["gate"]]
        members = pkg["plan"]["intents" if kind == "intent" else "shots"]
        if item["member"] not in {kind + ":" + m["id"] for m in members}:
            raise ValueError("unknown check member")
        spec = {"targetRefs": [item["member"]], "dependencyRefs": [], "collectionPaths": [],
                "checkSpec": title, "checkSpecVersion": ver, "method": method}
        digest = dependency_sha(pkg, spec)
        if digest is None:
            raise ValueError("unresolved check dependency")
        check = {"id": item["id"], "target": target, "dependencyHashRule": "war35-dep-jcs8785-sha256/4",
                 "dependencyFingerprintSha256": digest, "result": item["result"], "applicability": "valid", **spec}
        CHECK_VALIDATOR.validate(check)
        checks.append(check)
    if len({c["id"] for c in checks}) != len(checks):
        raise ValueError("duplicate check identity")
    for risk in risks:
        RISK_VALIDATOR.validate(risk)
        if risk["target"] != target:
            raise ValueError("risk target mismatch")
    if len({r["id"] for r in risks}) != len(risks):
        raise ValueError("ambiguous risk versions")
    return {"checks": checks, "risks": risks, "target": target}

def decision(pkg, payload):
    if set(payload) - {"id", "gate", "verdict", "checkIds", "rationale", "acceptedRisks"}:
        raise ValueError("untrusted decision fields")
    d = {**payload, "target": plan_target(pkg), "decisionBasis": "reviewed"}
    DECISION_VALIDATOR.validate(d)
    return d

def evaluate(pkg, checks, risks, decisions):
    target = plan_target(pkg)
    key = target["planId"] + "|" + target["revisionId"]
    if any(d.get("decisionBasis") != "reviewed" for d in decisions):
        raise ValueError("carry forward is not implemented in this entry")
    # All records come from independent append-only service entries, not the approval caller.
    case = {
        "packages": [pkg], "currentKey": [target["planId"], target["revisionId"]],
        "trustedCurrentTarget": target, "sealedPlans": {key: target["planContentSha256"]},
        "checks": checks, "risks": risks, "decisions": decisions, "inheritances": [],
        "sealedChecks": {c["id"]: seal(c) for c in checks},
        "sealedRisks": {r["id"] + "|" + r["riskVersionId"]: seal(r) for r in risks},
        "sealedDecisions": {d["id"]: seal(d) for d in decisions},
        "sealedRiskManifests": {key: seal(sorted([[r["id"], r["riskVersionId"], seal(r)] for r in risks]))},
        "sealedDecisionManifests": {key + "|" + gate: seal(sorted([[d["id"], seal(d)] for d in decisions if d["gate"] == gate])) for gate in GATE_PROFILE},
        "sealedParentEdges": {},
        "approvedPlan": {},
    }
    b = [d for d in decisions if d["gate"] == "shotB"]
    if len(b) == 1:
        case["approvedPlan"] = {"decisionId": b[0]["id"], "gate": "shotB", "target": target}
    return stage_b_validate(case)

def main():
    data = parse_raw_ijson(sys.stdin.buffer.read())
    pkg = validate_plan(data["raw"])
    op = data["op"]
    if op == "plan":
        return {"target": plan_target(pkg), "sceneId": pkg["plan"]["sceneId"]}
    if op == "projections":
        import copy
        semantic = copy.deepcopy(pkg)
        semantic["plan"].pop("revisionId", None)
        shots = []
        covered = set()
        for shot in pkg["plan"]["shots"]:
            spec = {"targetRefs": ["shot:" + shot["id"]], "dependencyRefs": [], "collectionPaths": [],
                    "checkSpec": "Shot B: output evidence criteria", "checkSpecVersion": "shotB/1", "method": "text"}
            try:
                payload = ENV["payload"](pkg, spec)
                refs = {r["ref"] for r in payload["resolvedObjects"]}
                covered.update(refs)
                # Include the actual verified source text for this frozen closure.
                sources = [s for s in pkg.get("sourceSnapshots", []) if s["sourceId"] in refs]
                value = {"profile": "war158-shot-projection/1", "closure": payload, "sourceSnapshots": sources}
                shots.append({"id": shot["id"], "canonical": ENV["rfc8785"].dumps(value).decode("utf-8")})
            except ENV["Unresolved"]:
                shots.append({"id": shot["id"], "canonical": None})
        # Compare everything outside the proven frozen closures separately.
        # Uncovered data and collection ordering changes are not proven local.
        remaining = copy.deepcopy(semantic)
        ordering = {}
        for kind, path in ENV["REG"].items():
            parent = remaining["plan"]
            for part in path[:-2]:
                parent = parent.get(part, {})
            name, key = path[-2:]
            items = parent.get(name, [])
            identity = lambda item: item[key] if kind == "source" else kind + ":" + item[key]
            ordering[kind] = [identity(item) for item in items]
            if name in parent:
                parent[name] = [item for item in items if identity(item) not in covered]
        remaining["sourceSnapshots"] = [r for r in remaining.get("sourceSnapshots", []) if r["sourceId"] not in covered]
        return {"semanticSha": seal(semantic), "coverageSha": seal({"uncovered": remaining, "ordering": ordering}), "shots": shots}
    if op == "review":
        return review(pkg, data["assessments"], data["risks"])
    if op == "decision":
        return decision(pkg, data["decision"])
    if op == "evaluate":
        return evaluate(pkg, data["checks"], data["risks"], data["decisions"])
    raise ValueError("unknown gate adapter operation")

if __name__ == "__main__":
    try:
        print(json.dumps({"ok": True, "value": main()}, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
