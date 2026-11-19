#!/usr/bin/env python3
"""Thin ChatGPT→DCR bridge to EXISTING Hive ComfyUI resource checks/leases.
No ComfyUI /prompt, model loading, runtime restart, or agent identity spoofing.
Acquisition records are immutable; release requires an idle queue + matching owner.
"""
import argparse, datetime, json, re, subprocess, sys
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[3]
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.I)
BASE = "http://127.0.0.1:8188"

def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def shell(*args):
    p = subprocess.run(args, capture_output=True, text=True, timeout=30)
    if p.returncode:
        raise RuntimeError(f"Command {args[:3]} failed: {p.stderr[:700] or p.stdout[:700]}")
    return p.stdout

def inspect():
    return json.loads(shell("hive-resource", "inspect", "--for", "comfyui", "--json"))

def occupancy():
    return json.loads(shell("hive-resource", "occupancy", "--json"))

def queue():
    with urlopen(BASE + "/queue", timeout=8) as response:
        q = json.load(response)
    if not isinstance(q.get("queue_running"), list) or not isinstance(q.get("queue_pending"), list):
        raise RuntimeError("Unrecognizable ComfyUI queue. Stop.")
    return {"running": len(q["queue_running"]), "pending": len(q["queue_pending"])}

def stored(path, value):
    with path.open("x", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, sort_keys=True, indent=2)
        f.write("\n")

def run_dir(raw):
    if not raw:
        raise ValueError("--run-dir is required")
    target = Path(raw)
    if not target.is_absolute():
        target = ROOT / target
    target = target.resolve()
    if not target.is_relative_to(ROOT):
        raise ValueError("run-dir must be inside the Canvas Lab repository")
    return target

def load_lease(directory):
    lease_path = directory / "hive-dcr-lease.json"
    record = json.loads(lease_path.read_text(encoding="utf-8"))
    if record.get("source") != "hive-resource lease acquire, ChatGPT-DCR":
        raise ValueError("Unrecognized lease provenance")
    if not record.get("lease_id") or not record.get("owner"):
        raise ValueError("Invalid lease receipt")
    live = occupancy().get("leases", {}).get(record["lease_id"])
    if not live:
        raise RuntimeError("Lease is not active; do NOT assume the ComfyUI job has stopped")
    if live.get("owner") != record["owner"] or "gpu:0" not in live.get("resources", []):
        raise RuntimeError("Lease does not belong to this DCR task")
    return record

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("check")
    acquire = sub.add_parser("acquire")
    acquire.add_argument("--task", required=True, help="Actual task label e.g. WAR-96-X3; not a fake Codex thread ID")
    acquire.add_argument("--run-dir", required=True)
    acquire.add_argument("--ttl", type=int, default=900000)
    for action in ["heartbeat", "release"]:
        command = sub.add_parser(action)
        command.add_argument("--run-dir", required=True)
        if action == "heartbeat":
            command.add_argument("--ttl", type=int, default=900000)
    args = parser.parse_args()

    if args.cmd == "check":
        j = inspect()
        result = {
            "backend": "comfyui", "at": utc(),
            "readiness": j["execution"]["status"], "reasons": j["execution"]["reasons"],
            "service": j["runtime"]["status"], "queue": j["workload"]["status"],
            "hiveLeases": j["leases"]["status"],
            "queueCounts": queue(),
            "note": "read-only; eligibility is not model inference success",
        }
        print(json.dumps(result, ensure_ascii=False))
        return 0 if result["readiness"] == "eligible" else 2

    directory = run_dir(args.run_dir)
    if args.cmd == "acquire":
        if not re.fullmatch(r"[A-Za-z0-9._-]{3,64}", args.task):
            raise ValueError("Task label should be 3–64 safe characters")
        if not 30000 <= args.ttl <= 3600000:
            raise ValueError("TTL must be 30000..3600000 ms")
        if directory.exists():
            raise FileExistsError("Fresh evidence directory required; existing run may own a lease")
        j = inspect()
        counts = queue()
        if j["execution"]["status"] != "eligible" or counts != {"running": 0, "pending": 0}:
            raise RuntimeError(f"Hive ComfyUI not ready for this one-shot study: {j['execution']['reasons']}, {counts}")
        directory.mkdir(parents=True)
        stored(directory / "hive-dcr-preflight.json", {
            "at": utc(), "backend": "comfyui", "hiveSnapshot": j, "queue": counts})
        owner = "canvas-lab-chatgpt-dcr-" + args.task
        try:
            raw = shell("hive-resource", "lease", "acquire", "--owner", owner,
                        "--resources", "gpu:0", "--ttl", str(args.ttl))
        except Exception as exc:
            stored(directory / "hive-dcr-acquire-error.json", {
                "at": utc(), "error": repr(exc), "recovery": "Inspect Hive occupancy before retrying"})
            raise
        ids = set(UUID.findall(raw))
        if len(ids) != 1:
            stored(directory / "hive-dcr-acquire-unknown.json", {
                "at": utc(), "stdout": raw[:1800],
                "recovery": "Check Hive occupancy; do NOT repeat acquire until reconciled"})
            raise RuntimeError("Acquisition may have succeeded; cannot parse unique lease")
        lid = next(iter(ids))
        record = {"source": "hive-resource lease acquire, ChatGPT-DCR",
                  "lease_id": lid, "owner": owner, "task": args.task, "at": utc(),
                  "ttl_ms": args.ttl, "readiness": j["execution"]["status"],
                  "comfyQueueAtAcquire": counts,
                  "hostIdentity": "ChatGPT→DCR (not CODEX_THREAD_ID or PI_SESSION_ID)",
                  "requiresFinalRelease": True}
        stored(directory / "hive-dcr-lease.json", record)
        try:
            load_lease(directory)
        except Exception as exc:
            stored(directory / "hive-dcr-acquire-unverified.json", {
                "at": utc(), "error": repr(exc),
                "recovery": "Check Hive occupancy; lease may still be active"})
            raise
        print(json.dumps({"status": "LEASE_HELD", "lease_id": lid, "owner": owner,
                          "run_dir": str(directory), "next": "submit at most once, heartbeat, reconcile history, release"}, ensure_ascii=False))
        return 0

    record = load_lease(directory)
    lid = record["lease_id"]
    if args.cmd == "heartbeat":
        if not 30000 <= args.ttl <= 3600000:
            raise ValueError("TTL must be 30000..3600000 ms")
        output = shell("hive-resource", "lease", "heartbeat", lid, "--ttl", str(args.ttl))
        # Do not overwrite an immutable receipt on repeated heartbeats.
        print(json.dumps({"status": "LEASE_HEARTBEAT", "lease_id": lid, "at": utc(),
                          "stdout": output[:300]}, ensure_ascii=False))
        return 0

    # release: caller must have independently checked the /history final outcome.
    if (directory / "hive-dcr-released.json").exists():
        raise FileExistsError("Lease release receipt already exists")
    counts = queue()
    if counts != {"running": 0, "pending": 0}:
        raise RuntimeError(f"Queue not idle ({counts}); do not release until generation is reconciled")
    output = shell("hive-resource", "lease", "release", lid)
    after = occupancy()
    stored(directory / "hive-dcr-released.json", {
        "at": utc(), "lease_id": lid, "owner": record["owner"], "queue": counts,
        "releaseOutput": output[:600],
        "leaseAbsentAfterRelease": lid not in after.get("leases", {})})
    print(json.dumps({"status": "LEASE_RELEASED",
                      "lease_id": lid, "leaseAbsentAfterRelease": lid not in after.get("leases", {})}, ensure_ascii=False))
    return 0

if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(json.dumps({"status": "ERROR", "type": type(exc).__name__,
                          "message": str(exc)[:600]}, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)
