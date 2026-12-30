import type { ChannelModel, ModelChannel, ModelGroup } from "./channels.js";

export type ProfessionalModelRole = "script" | "entity" | "director";
export const chatGPTProfessionalModels = ["gpt-6-luna", "gpt-6.1-terra"] as const;
export const strataProfessionalModel = "qwen4-35b-a3b-ud-iq4_xs";
export const strataProfiles = {
    "qwen4-512k": { origin: "http://127.0.0.1:8083", contextWindow: 524288, enabled: true },
    "qwen4-256k": { origin: "http://127.0.0.1:8082", contextWindow: 262144, enabled: false },
} as const;
export type ProfessionalProvider = "chatgpt-siwc" | "strata";
export type ProfessionalModelRoute = {
    providerId: ProfessionalProvider;
    channelId: string;
    groupId: string;
    model: string;
    profileId: string;
    protocol: "responses";
    contextWindow?: number;
    effort: "medium" | "xhigh";
    capabilityVersion: 1;
    capabilities: { tools: true; strictSchema: true; reasoningStream: "native" | "adapter-required"; vision: boolean };
    health: "unknown";
    baseURL: string;
};

/** Pure registry: no credentials are returned. Live health is not a route identity. */
export function professionalModelRoute(channel: ModelChannel, group: ModelGroup, model: ChannelModel, role: ProfessionalModelRole): ProfessionalModelRoute | undefined {
    if (model.capability !== "text") return;
    let address: URL;
    try { address = new URL(channel.baseUrl); } catch { return; }
    if (address.username || address.password || address.search || address.hash) return;
    const base = { channelId: channel.id, groupId: group.id, model: model.name, protocol: "responses" as const, capabilityVersion: 1 as const, health: "unknown" as const };
    if (model.name === strataProfessionalModel) {
        const profile = strataProfiles["qwen4-512k"];
        if (role === "director" || address.origin !== profile.origin || !["/", "/v1", "/v1/"].includes(address.pathname)) return;
        return { ...base, providerId: "strata", profileId: "qwen4-512k", contextWindow: profile.contextWindow, effort: "xhigh",
            capabilities: { tools: true, strictSchema: true, reasoningStream: "adapter-required", vision: false }, baseURL: profile.origin + "/v1" };
    }
    if (!(chatGPTProfessionalModels as readonly string[]).includes(model.name) || model.scriptId !== "canvas-lab-siwc-preview" ||
        !["127.0.0.1", "localhost"].includes(address.hostname) || !(group.apiKey || group.hasApiKey)) return;
    if (!/\/v1\/?$/.test(address.pathname)) address.pathname += (address.pathname.endsWith("/") ? "" : "/") + "v1";
    return { ...base, providerId: "chatgpt-siwc", profileId: model.name, contextWindow: model.agentSettings?.contextWindow, effort: "medium",
        capabilities: { tools: true, strictSchema: true, reasoningStream: "native", vision: false }, baseURL: address.href };
}

/** R3a registers Strata but does not admit it until interactive binding and gate wiring are verified. */
export function professionalModelCandidates(channels: ModelChannel[], role: ProfessionalModelRole, allowStrata = false): ProfessionalModelRoute[] {
    const groupIds = channels.flatMap(channel => channel.groups.map(group => group.id));
    const candidates = channels.flatMap(channel => channel.groups.filter(group => groupIds.filter(id => id === group.id).length === 1).flatMap(group => group.models.flatMap(model => {
        const route = professionalModelRoute(channel, group, model, role);
        return route && (allowStrata || route.providerId !== "strata") ? [route] : [];
    })));
    // A group/model selection must resolve uniquely.
    return candidates.filter(route => candidates.filter(other => other.groupId === route.groupId && other.model === route.model).length === 1);
}
export function selectProfessionalModel(channels: ModelChannel[], role: ProfessionalModelRole, selection?: {groupId?: string; model?: string}, allowStrata = false) {
    const candidates = professionalModelCandidates(channels, role, allowStrata);
    if (selection && (selection.groupId !== undefined || selection.model !== undefined))
        return candidates.find(route => route.groupId === selection.groupId && route.model === selection.model);
    return candidates.find(route => route.providerId === "chatgpt-siwc" && route.model === chatGPTProfessionalModels[0]) ??
        candidates.find(route => route.providerId === "chatgpt-siwc");
}
