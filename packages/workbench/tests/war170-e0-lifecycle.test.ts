// E0a SDK-only capability tests. Not an implementation of the product host.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import { ToolLoopAgent, stepCountIs, tool, type ModelMessage, type ToolSet } from "ai";
import { MockLanguageModelV4, convertArrayToReadableStream } from "ai/test";
import { z } from "zod";

const usage = {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 2, text: 2, reasoning: 0 },
};
const finish = (reason: "stop" | "tool-calls") => ({ type: "finish" as const, finishReason: { unified: reason, raw: reason }, usage });
const textParts = (text: string) => [
    { type: "stream-start" as const, warnings: [] },
    { type: "text-start" as const, id: "text" },
    { type: "text-delta" as const, id: "text", delta: text },
    { type: "text-end" as const, id: "text" },
    finish("stop"),
];
async function consume<T extends ToolSet>(agent: ToolLoopAgent<never, T>, messages: ModelMessage[], abortSignal?: AbortSignal) {
    const result = await agent.stream({ messages, abortSignal });
    for await (const e of result.fullStream) if (e.type === "error") throw e.error;
    return { messages: await result.responseMessages, text: await result.text };
}

test("E0a native loop produces a complete tool-call/result prefix and independent branches", async () => {
    const observed: string[] = [];
    const role = "director";
    const skill = tool({
        description: "mock role skill fixture",
        inputSchema: z.object({ role: z.literal("director") }),
        execute: async (input) => { observed.push(input.role); return { role, version: "fixture-1" }; },
    });
    const seedModel = new MockLanguageModelV4({
        doStream: [
            { stream: convertArrayToReadableStream([
                { type: "stream-start", warnings: [] },
                { type: "tool-call", toolCallId: "skill-1", toolName: "skill", input: '{"role":"director"}' },
                finish("tool-calls"),
            ]) },
            { stream: convertArrayToReadableStream(textParts("main completed seed")) },
        ],
    });
    const initial: ModelMessage[] = [{ role: "user", content: "seed" }];
    const seed = await consume(new ToolLoopAgent({ model: seedModel, tools: { skill }, stopWhen: stepCountIs(3) }), initial);
    assert.deepEqual(observed, ["director"]);
    const prefix = [...initial, ...seed.messages];
    const callIds: string[] = [];
    const resultIds: string[] = [];
    for (const message of seed.messages) {
        if (typeof message.content === "string") continue;
        for (const part of message.content) {
            if (part.type === "tool-call") callIds.push(part.toolCallId);
            if (part.type === "tool-result") resultIds.push(part.toolCallId);
        }
    }
    assert.deepEqual(callIds, ["skill-1"]);
    assert.deepEqual(resultIds, ["skill-1"]);
    const main = structuredClone(prefix);
    const side = structuredClone(prefix);
    const snapshot = JSON.stringify(prefix);
    main.push({ role: "user", content: "main next" });
    side.push({ role: "user", content: "side only" });
    let releaseMain!: () => void;
    let mainStarted!: () => void;
    const gate = new Promise<void>(r => { releaseMain = r; });
    const started = new Promise<void>(r => { mainStarted = r; });
    const mainModel = new MockLanguageModelV4({ doStream: async () => {
        mainStarted(); await gate;
        return { stream: convertArrayToReadableStream(textParts("main reply")) };
    } });
    const sideModel = new MockLanguageModelV4({ doStream: { stream: convertArrayToReadableStream(textParts("side reply")) } });
    const mainRun = consume(new ToolLoopAgent({ model: mainModel, tools: { skill } }), main);
    await started;
    try {
        const sideResult = await consume(new ToolLoopAgent({ model: sideModel, tools: { skill } }), side);
        assert.equal(sideResult.text, "side reply");
        assert.equal(JSON.stringify(prefix), snapshot);
        assert.ok(!JSON.stringify(mainModel.doStreamCalls[0].prompt).includes("side only"));
        assert.ok(!JSON.stringify(sideModel.doStreamCalls[0].prompt).includes("main next"));
    } finally { releaseMain(); }
    assert.equal((await mainRun).text, "main reply");
});

test("E0a SDK loop owned by Node can finish after initiating HTTP client disconnects", async () => {
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    let finishRun!: (text: string) => void;
    let failRun!: (error: unknown) => void;
    const complete = new Promise<string>((resolve, reject) => { finishRun = resolve; failRun = reject; });
    const model = new MockLanguageModelV4({ doStream: async () => {
        await gate;
        return { stream: convertArrayToReadableStream(textParts("background complete")) };
    } });
    const controller = new AbortController();
    const server = createServer((_req, res) => {
        res.writeHead(202);
        res.write("accepted");
        res.once("close", release);
        void consume(new ToolLoopAgent({ model }), [{ role: "user", content: "task" }], controller.signal)
            .then(r => finishRun(r.text), failRun);
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
    try {
        const address = server.address();
        assert.ok(address && typeof address === "object");
        const client = new AbortController();
        const response = await fetch("http://127.0.0.1:" + address.port, { signal: client.signal });
        assert.equal(response.status, 202);
        client.abort();
        assert.equal(await complete, "background complete");
        assert.equal(controller.signal.aborted, false);
    } finally {
        release();
        server.closeAllConnections();
        await new Promise<void>(r => server.close(() => r()));
    }
});
