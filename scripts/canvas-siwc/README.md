# Canvas Lab local subscription login
The former WAR-169 preview login/bridge now live in this directory, not an
experiment directory. Keep the existing systemd user service and ports
17390 (bridge), 17392 (login), 17393 (OAuth callback).
- Runtime dependency: ~/.local/share/canvas-lab/siwc/devkit, an installed copy
  of the previously validated SIWC DevKit (base 0a36fefeb913055c8c7a1a29b63d82b96b2e841a
  plus existing raw Responses adapter). SIWC_DEPENDENCY_ROOT can point to a
  different installed parent directory; never includes credential data.
- Private data: ~/.local/state/canvas-lab/siwc (0700); SDK's encrypted auth
  and host files are separate from project data and Codex. A 0600 DPAPI
  wrapped AES key is stored there. The local bridge credential is derived
  from this stable key. Windows DPAPI CurrentUser protects the storage key
  on Eric WSL2; no plaintext OAuth files, no export into logs or Git.
- SDK manages refresh/rotation and private file locking. Restore the saved
  profile and synchronize the channel after Canvas becomes HTTP-ready.
  No automatic OAuth browser opening or model inference on startup.
- If auth fails, the 401 error is mapped to a login action. Reauth does
  not clear chat, knowledge or project data.
- The old preview uses a temporary kernel session key and has no migration
  endpoint. An active preview session may continue until it stops. The
  first persistent service login must be done normally once; never attempt
  to read the previous process's credentials or keyring.
- Linux native Secret Service was not installed/running on Eric; systemd
  host credential encryption was unavailable to the service UID. DPAPI
  avoids weakening SDK's OS-backed encryption requirement. If DPAPI is
  unavailable, fail closed and preserve files; do not silently regenerate
  the key or fall back to plaintext. Moving to a different machine needs
  normal authorization again.

## Optional Responses WebSocket transport (WAR-170)
- The server-owned professional Agent sends an opaque per-project/role/thread/model/channel local header only to the existing 127.0.0.1:17390 bridge. Its Provider still sends complete canonical input. Ordinary clients without the header use HTTP.
- Optional cache affinity: the professional host also sends an opaque stable UUID scoped to channel group, project, role and model. The bridge forwards it only as upstream `session-id` (HTTP request / WS handshake); it never replaces the thread-specific pool key or changes canonical input. Disable using `SIWC_CACHE_AFFINITY=off`. Short-term tests show benefits; SIWC does not document a retention or routing guarantee.
- Prepare a separate runtime with `node scripts/canvas-siwc/prepare-ws-runtime.mjs`. It checks the validated DevKit build and OpenAI/ws versions and overlays only the authenticated WS operation; no auth files are copied or changed by preparation.
- Test: `SIWC_DEPENDENCY_ROOT="$HOME/.local/share/canvas-lab/siwc-ws-v2" node --test scripts/canvas-siwc/ws/transport.test.mjs`. The optional `ws/probe.mjs` runs real subscription inference against an isolated bridge on port 17481 with synthetic data.
- Deployment requires setting the existing SIWC service's dependency root to the prepared runtime and loading the updated server/bridge. Until then the original HTTP DevKit remains usable. `SIWC_WS_MODE=http` forces HTTP; the original dependency root is also a rollback path. Never replay automatically once any WS event has been exposed to the Agent.
- Pool: up to four connections, two-minute idle timeout, 25-minute maximum connection age, one in-flight WS response per key. Exact canonical prefix, known output projection and request settings must match to use previous_response_id; otherwise send complete input on a fresh socket.
