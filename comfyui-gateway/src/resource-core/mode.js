export function checkExclusiveRequest(body = {}) {
  const requested = String(body?.resourceMode ?? body?.gpuMode ?? "").trim().toLowerCase();
  if (!requested || requested === "exclusive") return;
  throw Object.assign(new Error("Resource Core accepts exclusive requests only."), {
    status: 409,
    code: "unsupported_resource_mode",
    details: { requested },
  });
}
