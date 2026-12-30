import { createHash } from "node:crypto";
import type { StrataResourceStatus } from "@infinite-canvas/shared/local-workflow";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { professionalModelCandidates, selectProfessionalModel, type ProfessionalModelRoute, type ProfessionalModelRole } from "@infinite-canvas/shared/professional-model-route";

export type ProfessionalModelPurpose = "interactive" | "coordinator";
export type ProviderHealth = "unknown" | "ready" | "unavailable" | "auth-error" | "resource-busy" | "configuration-error";

/** Stable execution configuration, independent of live health and prompt/Skill configuration. */
export function professionalExecutionIdentity(route: ProfessionalModelRoute) {
    return createHash("sha256").update(JSON.stringify([
        "professional-execution-v1", route.providerId, route.channelId, route.groupId,
        route.model, route.profileId, route.baseURL, route.protocol,
        route.contextWindow ?? null, route.effort, route.capabilityVersion,
    ])).digest("hex");
}

export async function professionalProviderHealth(route: ProfessionalModelRoute, apiKey: string, request: typeof fetch = fetch, local?: StrataResourceStatus): Promise<ProviderHealth> {
    const origin = new URL(route.baseURL).origin;
    // Only probe the known bridge/profile. Do not send credentials to arbitrary routes.
    if (route.providerId === "chatgpt-siwc" && origin !== "http://127.0.0.1:17390") return "unknown";
    const strata = route.providerId === "strata";
    if (strata && origin !== "http://127.0.0.1:8083") return "configuration-error";
    try {
        const response = await request(origin + (strata ? "/health" : "/v1/session-status"), {
            headers: !strata && apiKey ? { authorization: "Bearer " + apiKey } : {},
            signal: AbortSignal.timeout(2000), cache: "no-store", redirect: "error",
        });
        if (response.status === 401 || response.status === 403) return "auth-error";
        if (!response.ok) return "unavailable";
        const body = await response.json();
        if (!strata) return body?.ready === true ? "ready" : body?.ready === false ? "auth-error" : "unknown";
        if (body?.status !== "ok" || body.service !== "strata" || body.model !== route.model ||
            body.max_context !== route.contextWindow || typeof body.loaded !== "boolean") return "configuration-error";
        // Unloaded is only service readiness, not permission to load; Hive still owns admission.
        return local?.state==="busy"||local?.state==="faulted"||body.loaded&&local?.state!=="resident" ? "resource-busy" : "ready";
    } catch { return "unavailable"; }
}

export async function listProfessionalModelCandidates(channels: ModelChannel[], role: ProfessionalModelRole, purpose: ProfessionalModelPurpose, request: typeof fetch = fetch, allowStrata = false, strataStatus?: ()=>Promise<StrataResourceStatus>) {
    const routes = professionalModelCandidates(channels, role, purpose === "interactive");
    const defaultRoute = selectProfessionalModel(channels, role);
    return Promise.all(routes.map(async route => {
        const group = channels.find(c => c.id === route.channelId)!.groups.find(g => g.id === route.groupId)!;
        const { baseURL, health: _health, ...publicRoute } = route;
        return { ...publicRoute, label: group.name + " · " + route.model,
            isDefault: defaultRoute?.groupId === route.groupId && defaultRoute?.model === route.model,
            executionIdentity: professionalExecutionIdentity(route),
            // Policy admission is distinct from service readiness and Hive resource admission.
            admitted: route.providerId !== "strata" || allowStrata,
            health: await professionalProviderHealth(route, group.apiKey, request, route.providerId==="strata" ? await strataStatus?.() : undefined),
        };
    }));
}
