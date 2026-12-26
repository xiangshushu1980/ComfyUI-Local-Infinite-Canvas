#!/usr/bin/env python3
"""Launch a dedicated ComfyUI worker with Resource Core admission."""

import argparse
import asyncio
import hashlib
import hmac
import os
from pathlib import Path
import re
import select
import sys
from uuid import uuid4

POLICY = "hive-comfy-submit-v1"
CHALLENGE = "/__hive/comfy-ingress/"
GPU_UUID = re.compile(r"GPU-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
TOKEN = re.compile(r"[A-Za-z0-9_-]{32,128}")
RESOURCE_KEY = re.compile(r"[a-z0-9][a-z0-9._:-]{0,127}/gpu:(?:0|[1-9][0-9]*)")
READ_PATH = re.compile(r"/(?:queue|system_stats|view|history/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})")


def join_managed_scope():
    membership = os.environ.pop("HIVE_COMFY_SCOPE_FD", None)
    admission = os.environ.pop("HIVE_COMFY_ADMISSION_FD", None)
    if membership is None and admission is None:
        return None
    if not membership or not admission or not membership.isdecimal() or not admission.isdecimal():
        raise RuntimeError("Managed worker requires both scope and admission descriptors")
    membership_fd, admission_fd = int(membership), int(admission)
    if min(membership_fd, admission_fd) < 3 or membership_fd == admission_fd:
        raise RuntimeError("Invalid managed worker descriptors")
    os.set_inheritable(admission_fd, False)
    poll = select.poll()
    poll.register(admission_fd, select.POLLIN | select.POLLHUP | select.POLLERR)
    sealed = False

    def admission_open():
        return not sealed and not poll.poll(0)

    def seal_admission():
        nonlocal sealed
        sealed = True

    try:
        if not admission_open():
            raise RuntimeError("Managed worker admission has already closed")
        pid = str(os.getpid()).encode("ascii")
        if os.write(membership_fd, pid) != len(pid):
            raise RuntimeError("Incomplete worker scope join")
    finally:
        os.close(membership_fd)
    if not admission_open():
        raise RuntimeError("Managed worker admission closed before startup")
    return admission_fd, admission_open, seal_admission


def install_guard(app, *, token, resource_key, gpu_uuid, admission_open=None):
    from aiohttp import web

    if not TOKEN.fullmatch(token) or not RESOURCE_KEY.fullmatch(resource_key) or not GPU_UUID.fullmatch(gpu_uuid):
        raise ValueError("Expected a dedicated ingress credential, GPU resource key and physical GPU UUID")
    worker_id = str(uuid4())
    secret = token.encode("ascii")
    bearer = b"Bearer " + secret

    @web.middleware
    async def guard(request, handler):
        path = request.path
        if request.method == "GET" and path.startswith(CHALLENGE):
            nonce = path.removeprefix(CHALLENGE)
            if re.fullmatch(r"[0-9a-f]{32}", nonce):
                payload = "\n".join((POLICY, resource_key, gpu_uuid, nonce, worker_id))
                signature = hmac.new(secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
                return web.json_response({
                    "policy": POLICY, "resourceKey": resource_key, "gpuUuid": gpu_uuid,
                    "workerId": worker_id, "nonce": nonce, "signature": signature,
                }, headers={"Cache-Control": "no-store"})
        read_path = path[4:] if path.startswith("/api/") else path
        if request.method in ("GET", "HEAD") and READ_PATH.fullmatch(read_path):
            return await handler(request)
        if ((request.method == "POST" and path in ("/prompt", "/api/prompt"))
                or (request.method == "GET" and path == "/api/object_info")):
            values = request.headers.getall("Authorization", [])
            if (len(values) == 1 and hmac.compare_digest(values[0].encode("utf-8"), bearer)
                    and (admission_open is None or admission_open())):
                return await handler(request)
        return web.json_response({"error": "Managed ComfyUI ingress required"}, status=403)

    app.middlewares.insert(0, guard)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--comfy-root", type=Path, required=True)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("comfy_args", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("invalid backend port")
    extra = args.comfy_args[1:] if args.comfy_args[:1] == ["--"] else args.comfy_args
    token = os.environ.get("HIVE_COMFY_INGRESS_TOKEN", "")
    key = os.environ.get("HIVE_COMFY_RESOURCE_KEY", "")
    gpu_uuid = os.environ.get("HIVE_COMFY_GPU_UUID", "")

    # Validate the guard and the pin before importing anything that may use CUDA.
    if not TOKEN.fullmatch(token) or not RESOURCE_KEY.fullmatch(key) or not GPU_UUID.fullmatch(gpu_uuid):
        parser.error("configure HIVE_COMFY_INGRESS_TOKEN, HIVE_COMFY_RESOURCE_KEY and HIVE_COMFY_GPU_UUID")
    admission = join_managed_scope()
    root = args.comfy_root.resolve(strict=True)
    os.environ["CUDA_VISIBLE_DEVICES"] = gpu_uuid
    os.chdir(root)
    sys.path.insert(0, str(root))
    sys.argv = [str(root / "main.py"), *extra, "--listen", "127.0.0.1", "--port", str(args.port)]
    import main as comfy

    if (comfy.args.listen != "127.0.0.1" or comfy.args.port != args.port or comfy.args.enable_agent
            or comfy.args.cpu or comfy.args.cuda_device is not None or comfy.args.default_device is not None
            or comfy.args.oneapi_device_selector is not None or os.environ.get("CUDA_VISIBLE_DEVICES") != gpu_uuid):
        raise RuntimeError("Guarded worker requires loopback binding and the configured GPU")
    loop, server, start = comfy.start_comfyui()
    retiring = False
    try:
        install_guard(server.app, token=token, resource_key=key, gpu_uuid=gpu_uuid,
                      admission_open=admission[1] if admission else None)
        worker = loop.create_task(start())
        if admission:
            admission_fd = admission[0]

            def on_control():
                nonlocal retiring
                # Keep EOF readable so ingress stays closed even if the supervisor died.
                # Only an explicit retirement command cancels the server.
                loop.remove_reader(admission_fd)
                admission[2]()
                data = os.read(admission_fd, 1)
                if data == b"R":
                    retiring = True
                    worker.cancel()

            loop.add_reader(admission_fd, on_control)
        loop.run_until_complete(worker)
    except asyncio.CancelledError:
        if not retiring:
            raise
    finally:
        if admission:
            loop.remove_reader(admission[0])
            os.close(admission[0])
        server.asset_manager.shutdown()


if __name__ == "__main__":
    main()
