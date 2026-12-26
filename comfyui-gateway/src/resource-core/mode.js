export function gatewayResourceMode(body = {}) {
  const requested = String(body?.resourceMode ?? body?.gpuMode ?? "").trim().toLowerCase();
  if (!requested) return "on-demand";
  if (requested === "on-demand" || requested === "ondemand") return "on-demand";
  if (requested === "reserved" || requested === "exclusive") return "reserved";
  throw Object.assign(new Error("Resource Core supports only On-demand and Reserved exclusive Claims."), {
    status: 409,
    code: "unsupported_resource_mode",
    details: { requested },
  });
}
