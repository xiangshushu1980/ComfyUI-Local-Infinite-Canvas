async function main(params) {
    if (!params.tools) throw new Error("This experimental channel is only for native chat");
    // Existing per-turn tools, no custom loop or separate agent.
    let i = 0;
    for (const t of Object.values(params.tools)) {
        const name = "canvas_" + Math.floor(i++ / 8 + 1);
        t.providerOptions = { ...t.providerOptions, openai: { ...t.providerOptions?.openai, namespace: { name, description: "Current canvas tools" } } };
    }
    return params.utils.runTextAgent("responses", {
        providerOptions: {
            openai: {
                store: false,
                forceReasoning: true,
                systemMessageMode: "developer",
                ...(params.reasoningEffort === "auto" ? {} : { reasoningEffort: params.reasoningEffort }),
                reasoningSummary: "detailed",
            },
        },
    });
}
