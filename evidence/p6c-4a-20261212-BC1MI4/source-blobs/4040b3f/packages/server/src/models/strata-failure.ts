import { ModelExecutionError } from "@infinite-canvas/shared/model-http";

/** Classify local-provider errors without consulting untrusted provider bodies.
 * Never map Strata authorization to subscription login, or implicitly retry.
 */
export function strataFailureCode(error: unknown, status?: number, category?: string): string {
    if (error instanceof ModelExecutionError) return "STRATA_" + error.code;
    if (status !== undefined) return "STRATA_HTTP_" + status;
    const cause = error && typeof error === "object" && "cause" in error ? error.cause : undefined;
    const causeName = cause && typeof cause === "object" && "name" in cause ? cause.name : undefined;
    if (category === "TimeoutError" || causeName === "TimeoutError") return "STRATA_MODEL_TIMEOUT";
    if (category === "AI_TypeValidationError" || category === "AI_JSONParseError" || category === "StrataProtocolError" || causeName === "StrataProtocolError") return "STRATA_PROTOCOL_ERROR";
    if (category === "AI_APICallError" || (category === "TypeError" && cause)) return "STRATA_MODEL_NETWORK";
    return "STRATA_FAILED";
}
