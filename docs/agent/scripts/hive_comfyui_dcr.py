#!/usr/bin/env python3
"""Use an exclusive Claim for a ChatGPT→DCR ComfyUI run."""

import argparse
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener, urlopen
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[3]
BASE = os.getenv("HIVE_COMFY_READ_URL", "http://127.0.0.1:8188").rstrip("/")
RESOURCE = "gpu:0"
WORKLOAD = "comfyui"


def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def cli(*args):
    result = subprocess.run(("hive-resource", *args), capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise RuntimeError(f"hive-resource {args[:2]} failed: {result.stderr[:700]}")
    return json.loads(result.stdout)


def queue():
    with urlopen(BASE + "/queue", timeout=8) as response:
        q = json.load(response)
    if not isinstance(q.get("queue_running"), list) or not isinstance(q.get("queue_pending"), list):
        raise RuntimeError("Unrecognized ComfyUI queue response")
    return {"running": len(q["queue_running"]), "pending": len(q["queue_pending"])}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def controller(action, resource_key, **fields):
    base = os.getenv("HIVE_COMFY_CONTROLLER_URL", "").rstrip("/")
    token = os.getenv("HIVE_RESOURCE_CORE_TOKEN")
    origin = urlsplit(base)
    if (origin.scheme != "http" or origin.hostname not in ("127.0.0.1", "::1") or not origin.port
            or origin.username or origin.password or origin.path or origin.query or origin.fragment or not token):
        raise ValueError("A loopback HIVE_COMFY_CONTROLLER_URL and a Core owner token are required")
    request = Request(base + "/api/comfy/on-demand/" + action,
                      data=json.dumps({"resourceKey": resource_key, **fields}).encode(),
                      headers={"Content-Type": "application/json", "Authorization": "Bearer " + token},
                      method="POST")
    try:
        with build_opener(ProxyHandler({}), NoRedirect()).open(request, timeout=20) as response:
            return json.load(response)
    except HTTPError as exc:
        raise RuntimeError(f"ComfyUI controller {action}: HTTP {exc.code} {exc.read(700).decode(errors='replace')}") from exc



def stored(path, value):
    with path.open("x", encoding="utf-8") as file:
        json.dump(value, file, ensure_ascii=False, sort_keys=True, indent=2)
        file.write("\n")
        file.flush()
        os.fsync(file.fileno())
    parent = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(parent)
    finally:
        os.close(parent)


def run_dir(raw):
    target = (ROOT / raw).resolve()
    if not target.is_relative_to(ROOT):
        raise ValueError("run-dir must be inside the Canvas Lab repository")
    return target


def verify(record, scope):
    if record["resourceKey"] != f"{scope[1]}/{RESOURCE}":
        raise RuntimeError("Recorded Claim is for a different resource")
    current = cli("verify-claim", *scope, "--claim-id", record["id"],
                  "--workload", WORKLOAD)["claim"]
    if current["owner"] != record["owner"] or current["generation"] != record["generation"]:
        raise RuntimeError("The live Claim differs from the acquisition receipt")
    return current


def submit(directory, record, scope, request_path):
    current = verify(record, scope)
    raw = Path(request_path).read_bytes()
    body = json.loads(raw)
    if not isinstance(body, dict) or not isinstance(body.get("prompt"), dict):
        raise ValueError("Expected a ComfyUI request containing a workflow in prompt")
    stored(directory / "hive-dcr-submit-intent.json", {
        "at": utc(), "promptId": current["id"], "claimId": current["id"],
        "generation": current["generation"], "requestSha256": hashlib.sha256(raw).hexdigest(),
    })
    result = controller("submit", current["resourceKey"], claimId=current["id"],
                        generation=current["generation"], prompt=body["prompt"])
    if result.get("status") != "SUBMITTED" or result.get("promptId") != current["id"]:
        raise RuntimeError("Unconfirmed submission; look up the prompt ID from the saved intent")
    stored(directory / "hive-dcr-submitted.json", result)
    return result


def release(directory, record, scope):
    completed_path = directory / "hive-dcr-release-complete.json"
    if completed_path.exists():
        return json.loads(completed_path.read_text(encoding="utf-8"))
    receipt_path = directory / "hive-dcr-release.json"
    if receipt_path.exists():
        pending = json.loads(receipt_path.read_text(encoding="utf-8"))
    else:
        intent_path = directory / "hive-dcr-release-request.json"
        if intent_path.exists():
            intent = json.loads(intent_path.read_text(encoding="utf-8"))
        else:
            if any(queue().values()):
                raise RuntimeError("ComfyUI queue is active; reconcile submitted work before release")
            current = verify(record, scope)
            intent = {"operationId": str(uuid4()), "claimId": current["id"],
                      "generation": current["generation"], "revision": current["revision"]}
            stored(intent_path, intent)
        if intent["claimId"] != record["id"] or intent["generation"] != record["generation"]:
            raise RuntimeError("Release intent does not match this run")
        response = cli("claim", "release", *scope, "--claim-id", intent["claimId"],
                       "--generation", str(intent["generation"]), "--revision", str(intent["revision"]),
                       "--operation-id", intent["operationId"])
        transition = response["transition"]
        if transition["fromClaimId"] != record["id"] or transition["state"] != "draining":
            raise RuntimeError("The release transition could not be confirmed")
        pending = {"status": "RELEASE_PENDING", "at": utc(), "claimId": record["id"], "transitionId": transition["id"]}
        stored(receipt_path, pending)
    result = controller("finish", record["resourceKey"], claimId=record["id"],
                        generation=record["generation"], transitionId=pending["transitionId"])
    if result.get("status") == "RELEASE_PENDING":
        return pending
    if result.get("status") != "RELEASED" or result.get("transitionId") != pending["transitionId"] or result.get("claimId") != record["id"]:
        raise RuntimeError("Unconfirmed release completion")
    stored(completed_path, result)
    return result

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, help="Resource Core host key")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("check")
    acquire = sub.add_parser("acquire")
    acquire.add_argument("--task", required=True)
    acquire.add_argument("--run-dir", required=True)
    send = sub.add_parser("submit")
    send.add_argument("--run-dir", required=True)
    send.add_argument("--request", required=True)
    for name in ("verify", "release"):
        sub.add_parser(name).add_argument("--run-dir", required=True)
    args = parser.parse_args()
    scope = ("--host", args.host, "--resource", RESOURCE)

    if args.cmd in ("check", "acquire"):
        readiness = cli("inspect", "--for", WORKLOAD, *scope, "--json")
        counts = queue()
        eligible = readiness["execution"]["status"] == "eligible" and not any(counts.values())
        if args.cmd == "check":
            print(json.dumps({"backend": WORKLOAD, "resourceKey": readiness["resourceKey"],
                              "execution": readiness["execution"], "queueCounts": counts}, ensure_ascii=False))
            return 0 if eligible else 2
        if not eligible:
            raise RuntimeError(f"ComfyUI not ready: {readiness['execution']['reasons']}, {counts}")
        if not re.fullmatch(r"[A-Za-z0-9._-]{3,64}", args.task):
            raise ValueError("Task label must contain 3–64 safe characters")
        directory = run_dir(args.run_dir)
        directory.mkdir(parents=True)
        operation_id = str(uuid4())
        stored(directory / "hive-dcr-request.json", {"at": utc(), "operationId": operation_id, "host": args.host,
                                                     "resource": RESOURCE, "task": args.task, "queue": counts})
        ready = controller("ready", f"{args.host}/{RESOURCE}")
        if ready.get("status") != "READY_FOR_REQUEST" or ready.get("resourceKey") != f"{args.host}/{RESOURCE}":
            raise RuntimeError("The controller did not confirm idle evidence for the target")
        claim = cli("claim", "request", *scope, "--workload", WORKLOAD,
                    "--context", args.task, "--operation-id", operation_id)
        stored(directory / "hive-dcr-claim.json", claim)
        current = verify(claim, scope)
        result = {"status": "CLAIM_HELD", "claim": current, "runDir": str(directory)}
    else:
        directory = run_dir(args.run_dir)
        claim = json.loads((directory / "hive-dcr-claim.json").read_text(encoding="utf-8"))
        if claim["resourceKey"] != f"{args.host}/{RESOURCE}":
            raise RuntimeError("Recorded Claim is for a different resource")
        if args.cmd == "verify":
            result = {"status": "CLAIM_HELD", "claim": verify(claim, scope)}
        elif args.cmd == "submit":
            result = submit(directory, claim, scope, args.request)
        else:
            result = release(directory, claim, scope)
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, subprocess.SubprocessError, RuntimeError) as exc:
        print(json.dumps({"status": "ERROR", "message": str(exc)[:600]}, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)
