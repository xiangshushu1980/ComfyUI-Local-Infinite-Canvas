import { strataResponsesFetch } from "./strata-responses.js";
import { createOpenAI } from "@ai-sdk/openai";
import type { ProfessionalModelRoute } from "@infinite-canvas/shared/professional-model-route";

/** Keep the existing SIWC transport hints and Responses options unchanged. */
export function professionalProvider(route: Pick<ProfessionalModelRoute, "providerId" | "baseURL" | "model" | "effort">, apiKey: string, headers: Record<string,string> = {}) {
    return {
        model: createOpenAI({ baseURL: route.baseURL.replace(/\/$/, ""), apiKey, headers: route.providerId === "chatgpt-siwc" ? headers : {}, ...(route.providerId === "strata" ? {fetch: strataResponsesFetch()} : {}) }).responses(route.model),
        providerOptions: { openai: { store: false, forceReasoning: true, systemMessageMode: "developer" as const,
            reasoningEffort: route.effort, reasoningSummary: "detailed" } },
    };
}
