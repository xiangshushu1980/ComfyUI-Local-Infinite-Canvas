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
