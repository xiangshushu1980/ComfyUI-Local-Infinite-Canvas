import { EventSourceParserStream } from "eventsource-parser/stream";

/** Strata emits raw reasoning deltas; the pinned OpenAI Responses SDK consumes
 * summary deltas. Normalize only this provider's SSE, never the SIWC stream.
 * The SDK opens summary part zero when the reasoning output item is added.
 * Preserve all other payloads, including terminal usage and tool metadata.
 */
export function normalizeStrataResponses(response: Response): Response {
    if (!response.ok || !response.body ||
        !response.headers.get("content-type")?.toLowerCase().includes("text/event-stream")) return response;
    let terminal = false;
    const reasoningFamily = new Map<string, "raw" | "summary">();
    const body = response.body
        .pipeThrough(new TextDecoderStream())
        .pipeThrough(new EventSourceParserStream({ maxBufferSize: 8 * 1024 * 1024 }))
        .pipeThrough(new TransformStream<{data:string;event?:string;id?:string}, string>({
            transform(event, controller) {
                let data = event.data, name = event.event;
                if (data !== "[DONE]") {
                    let value: Record<string, unknown> | undefined;
                    try { value = JSON.parse(data); } catch { /* let the SDK report malformed JSON */ }
                    if (value && ["response.completed","response.failed","response.incomplete","error"].includes(String(value.type))) terminal = true;
                    if (value && typeof value.item_id === "string" &&
                        (value.type === "response.reasoning_text.delta" || value.type === "response.reasoning_summary_text.delta")) {
                        const raw = value.type === "response.reasoning_text.delta";
                        const family = raw ? "raw" : "summary";
                        const previous = reasoningFamily.get(value.item_id);
                        // Providers that emit both representations must not append both.
                        if (previous && previous !== family) return;
                        reasoningFamily.set(value.item_id, family);
                        if (raw) {
                            data = JSON.stringify({...value, type:"response.reasoning_summary_text.delta", summary_index:0});
                            if (name === value.type) name = "response.reasoning_summary_text.delta";
                        }
                    }
                }
                controller.enqueue((event.id === undefined ? "" : "id: " + event.id + "\n") +
                    (name === undefined ? "" : "event: " + name + "\n") +
                    data.split("\n").map(line => "data: " + line + "\n").join("") + "\n");
            },
            flush() {
                // EOF (even after [DONE]) is not a Responses terminal receipt.
                // Do not let the SDK settle a partial answer as a successful turn.
                if (!terminal) {
                    const error = new Error("Strata SSE ended without a terminal response");
                    error.name = "StrataProtocolError";
                    throw error;
                }
            }
        }))
        .pipeThrough(new TextEncoderStream());
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response(body, { status:response.status, statusText:response.statusText, headers });
}

export function strataResponsesFetch(upstream: typeof fetch = fetch): typeof fetch {
    return async (input, init) => normalizeStrataResponses(await upstream(input, init));
}
