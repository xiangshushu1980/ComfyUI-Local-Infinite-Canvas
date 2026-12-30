#!/usr/bin/env python3
"""WAR-126 R2k isolated readonly SceneMap bridge prototype. NOT a production Canvas Agent integration.
Trusted authority must populate registrations from Canvas Agent authenticated state, never callers.
"""
from __future__ import annotations

import copy
import hashlib
import hmac
import json
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from r2j_strict_readonly_scenemap import QueryRejected, load_frozen, query

MAX_BODY = 8192
ALLOWED_TOP_FIELDS = frozenset(("requestId", "target", "sceneId", "sceneRevision", "query"))
ALLOWED_TARGET_FIELDS = frozenset(("projectId", "clientId", "connectionEpoch"))


def _fail(reason: str, http: int = 409) -> None:
    raise BridgeRejected(reason, http)


class BridgeRejected(Exception):
    def __init__(self, code: str, http: int = 409):
        super().__init__(code)
        self.code = code
        self.http = http


def _pairs_no_duplicates(pairs: list[tuple[str, Any]]) -> dict:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            _fail("DUPLICATE_JSON_FIELD", 400)
        result[key] = value
    return result


def _valid_identifier(value: Any) -> bool:
    return type(value) is str and 0 < len(value) <= 96 and value.strip() == value


class BoundSceneBridge:
    """In-memory deterministic routing. Trust bootstrap, not untrusted request target."""
    def __init__(self, source: dict, now=time.monotonic):
        self.source = copy.deepcopy(source)
        self.now = now
        self.lock = threading.RLock()
        self.clients: dict[str, dict] = {}
        self.project_binding: dict[str, tuple[str, str, str]] = {}
        self.project_sources: dict[str, dict] = {}
        self.replay: dict[tuple[str, int, str], float] = {}
        self.calls = 0

    def bootstrap_bind(self, project: str, *, scene_id: str, revision: str, source_sha: str, source: dict | None = None) -> None:
        """Trusted test coordinator only; never network exposed."""
        with self.lock:
            for v in (project, scene_id, revision, source_sha):
                if not _valid_identifier(v):
                    _fail("INVALID_TRUSTED_BINDING", 500)
            snapshot=copy.deepcopy(source if source is not None else self.source)
            if (snapshot.get("sceneId"),snapshot.get("sceneRevision"),snapshot.get("sourceQAsha256")) != (scene_id,revision,source_sha):
                _fail("TRUSTED_BINDING_SOURCE_MISMATCH",500)
            old=self.project_binding.get(project)
            if old is not None and old != (scene_id, revision, source_sha):
                # Do not silently carry authenticated old clients into a new dataset.
                for state in self.clients.values():
                    if state["project"] == project:
                        state["connected"] = False
            self.project_binding[project] = (scene_id, revision, source_sha)
            self.project_sources[project] = snapshot

    def bootstrap_connect(self, project: str, client: str, epoch: int, secret: str | None = None, ttl_seconds: int = 60) -> str:
        """Trusted coordinator only; production must get this from authenticated live session."""
        with self.lock:
            if project not in self.project_binding:
                _fail("UNREGISTERED_PROJECT")
            if not _valid_identifier(client) or type(epoch) is not int or epoch <= 0:
                _fail("INVALID_TRUSTED_CLIENT", 500)
            old = self.clients.get(client)
            if old and epoch <= old["epoch"]:
                _fail("STALE_CONNECTION_EPOCH")
            if type(ttl_seconds) is not int or not 1 <= ttl_seconds <= 3600:
                _fail("INVALID_TRUSTED_TTL", 500)
            token = secret or secrets.token_urlsafe(32)
            self.clients[client] = {"project": project, "epoch": epoch,
                                    "secretHash": hashlib.sha256(token.encode()).digest(),
                                    "connected": True, "expiresAt": self.now() + ttl_seconds}
            return token

    def bootstrap_disconnect(self, client: str) -> None:
        with self.lock:
            if client in self.clients:
                self.clients[client]["connected"] = False

    def bootstrap_unbind(self, project: str) -> None:
        with self.lock:
            self.project_binding.pop(project, None)
            self.project_sources.pop(project, None)
            for state in self.clients.values():
                if state["project"] == project:
                    state["connected"] = False

    def call(self, data: dict, bearer: str) -> dict:
        with self.lock:
            if type(data) is not dict or set(data) != ALLOWED_TOP_FIELDS:
                _fail("INVALID_REQUEST_FIELDS", 400)
            target = data["target"]
            if type(target) is not dict or set(target) != ALLOWED_TARGET_FIELDS:
                _fail("EXPLICIT_TARGET_REQUIRED", 400)
            project, client, epoch = (target[k] for k in ("projectId", "clientId", "connectionEpoch"))
            if not _valid_identifier(project) or not _valid_identifier(client) or type(epoch) is not int:
                _fail("INVALID_TARGET", 400)
            if type(bearer) is not str or len(bearer) < 24:
                _fail("UNAUTHORIZED", 401)
            state = self.clients.get(client)
            if state is None or not state["connected"]:
                _fail("CLIENT_NOT_CONNECTED")
            if self.now() >= state["expiresAt"]:
                _fail("CLIENT_TOKEN_EXPIRED", 401)
            if not hmac.compare_digest(hashlib.sha256(bearer.encode()).digest(), state["secretHash"]):
                _fail("UNAUTHORIZED", 401)
            if state["project"] != project or state["epoch"] != epoch:
                _fail("TARGET_EPOCH_PROJECT_MISMATCH")
            binding = self.project_binding.get(project)
            if binding is None:
                _fail("SCENE_UNBOUND")
            scene_id, revision, source_sha = binding
            if (data["sceneId"], data["sceneRevision"]) != (scene_id, revision):
                _fail("SCENE_VERSION_MISMATCH")
            snapshot = self.project_sources[project]
            if (snapshot["sceneId"], snapshot["sceneRevision"], snapshot["sourceQAsha256"]) != binding:
                _fail("FROZEN_SOURCE_NOT_BOUND")
            request_id = data["requestId"]
            if not _valid_identifier(request_id):
                _fail("INVALID_REQUEST_ID", 400)
            key = (client, epoch, request_id)
            if key in self.replay:
                _fail("DUPLICATE_OR_REPLAY_REQUEST")
            self.replay[key] = self.now()
            # This mutex serializes a trusted snapshot decision with its binding. It does not
            # permit the response to be accepted by a different client or project.
            try:
                typed_query = data["query"]
                if type(typed_query) is not dict:
                    _fail("INVALID_QUERY", 400)
                result = query(snapshot, typed_query)
            except QueryRejected as err:
                _fail("QUERY_" + err.reason, 400)
            self.calls += 1
            return {"ok": True, "requestId": request_id,
                    "target": {"projectId": project, "clientId": client, "connectionEpoch": epoch},
                    "binding": {"sceneId": scene_id, "sceneRevision": revision,
                                "sourceQAsha256": source_sha},
                    "result": result, "readonly": True, "blenderCalls": 0,
                    "dispatchMode": "isolated_frozen_json"}

def make_handler(gate: BoundSceneBridge):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:
            return

        def do_POST(self):
            if self.path != "/r2k/query":
                return self._reply(404, {"ok": False, "error": "NOT_FOUND"})
            try:
                length = self.headers.get("Content-Length", "")
                if not length.isdecimal() or not 0 < int(length) <= MAX_BODY:
                    _fail("BODY_SIZE_INVALID", 400)
                if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "application/json":
                    _fail("CONTENT_TYPE_REQUIRED", 415)
                raw = self.rfile.read(int(length))
                data = json.loads(raw, object_pairs_hook=_pairs_no_duplicates,
                                  parse_constant=lambda _: _fail("INVALID_JSON_CONSTANT", 400))
                auth = self.headers.get("Authorization", "")
                if not auth.startswith("Bearer "):
                    _fail("UNAUTHORIZED", 401)
                result = gate.call(data, auth[7:])
                self._reply(200, result)
            except BridgeRejected as e:
                self._reply(e.http, {"ok": False, "error": e.code})
            except (UnicodeDecodeError, json.JSONDecodeError):
                self._reply(400, {"ok": False, "error": "INVALID_JSON"})
            except Exception:
                # No traceback or filesystem paths in responses.
                self._reply(500, {"ok": False, "error": "INTERNAL_ERROR"})

        def _reply(self, status: int, obj: dict) -> None:
            payload = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)

    return Handler


def test_server_only():
    return ThreadingHTTPServer(("127.0.0.1", 0), make_handler(BoundSceneBridge(load_frozen())))


if __name__ == "__main__":
    # Intentionally no CLI listener; tests explicitly create ephemeral localhost servers.
    print("WAR126 R2k prototype library: no persistent listener or production registration")
