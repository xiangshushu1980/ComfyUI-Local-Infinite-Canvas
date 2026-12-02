# Canvas Lab independent Gateway candidate

Imported from the frozen WAR-169 P5b-0 Gateway copy (1655-file SHA manifest), originally MIT-licensed 1314521gjy; see LICENSE. Keep the existing root-relative comfyui-gateway location. This candidate disables legacy automatic update and recovery even if old environment settings request them; local resource index is authoritative. Explicit resource installation still uses the inherited resource APIs; no installation has been authorized or tested here.

Bundled resource payloads (including the locally untracked Qwen enhancer) remain in the original frozen source, independently inventoried at war-169-gateway-maintenance-20261202/evidence/resource-payload.sha256. Materialize only for isolated tests, not Git; individual resource licenses and complete deployment provisioning remain to be reviewed before production. Legacy updater logic is retained for direct historical unit fixtures, but not enabled by loadConfig. The old server, launcher, and formal services remain unchanged. Hive shared execution gate is separate P5b-3b; do not run against real ComfyUI.

## P5b-3b3 isolated API contract

The current candidate uses client-assigned canonical prompt UUIDs, independent
receipt metadata, and separate submitted/accepted graph digests. Real receipt
mode is denied before acquisition until the exact running backend invocation
is explicitly attested. Real scoped cancellation additionally requires verified
atomic cancel and exclusive prompt-ID non-reuse; neither verifier is wired into
the standalone service. Real asynchronous free remains denied. Isolated tests
do not constitute deployment authorization.

The resource payload manifest is the immutable inventory of the frozen import,
including its original index hash. The independently maintained index may
change; compare it against the candidate Git revision rather than rewriting
the frozen evidence. The seven-file Qwen PE local node bundle is MIT-licensed,
pinned by this manifest, and not automatically installable. Bundled payload
materialization and individual model licenses remain deployment tasks.
