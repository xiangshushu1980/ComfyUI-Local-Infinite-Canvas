import { startLocalServer } from "../../index.js";
import assert from "node:assert/strict";
import { FsStorage } from "../../storage/fs-storage.js";
import { createWorkflowCatalog } from "../workflow-catalog.js";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const [directory, journalDirectory, web, baseUrl, mode] = process.argv.slice(2);
// Test-only crash injection before native completion publication; no production hook.
if (mode === "hold-completion") {
    const save = FsStorage.prototype.save;
    FsStorage.prototype.save = function(collection, key, value, clientId) {
        if (collection === "task" && key === "fixture-task" && (value as any)?.snapshot?.status === "completed") {
            console.log("BEFORE_COMPLETE");
            return new Promise(() => {});
        }
        return save.call(this, collection, key, value, clientId);
    };
}
assert.equal(new URL(baseUrl).hostname, "127.0.0.1");
assert.notEqual(new URL(baseUrl).port, "8188");
async function call(name: string, body: unknown = {}) {
    const res = await fetch(baseUrl + "/mock-hive/" + name, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(3000) });
    assert(res.ok); return res.json();
}
async function get(route: string) {
    const res = await fetch(baseUrl + route, { signal: AbortSignal.timeout(3000) });
    assert(res.ok); return res.json();
}
const catalog = ["catalog","catalog-ui"].includes(mode) ? createWorkflowCatalog({directory:join(dirname(journalDirectory),"workflows"),objectInfo:()=>get("/object_info"),free:{sourceDirectory:join(dirname(journalDirectory),"sources"),dataDirectory:join(dirname(journalDirectory),"free-data")}}) : undefined;
const host = await startLocalServer({
    dataDirectory: directory, web: { directory: mode === "catalog-ui" ? (process.env.WAR169_UI_DIR||fileURLToPath(new URL("../../../../../apps/cli/dist/ui",import.meta.url))) : web }, port: 0, skipThirdPartyPlugins: !["catalog-ui", "disabled-probe"].includes(mode),
    localWorkflows: ["disabled", "disabled-probe"].includes(mode) ? undefined : {
        baseUrl, journalDirectory, pollMs: 10,
        provider: {
            instance: () => call("instance"), eligible: () => call("eligible"), lookup: id => call("lookup", { id }),
            acquire: body => call("acquire", body), heartbeat: id => call("heartbeat", { id }), release: id => call("release", { id }),
            findOwned: owner => call("owned", { owner }), queue: () => get("/queue"), historyAll: () => get("/history"),
            submissionContractFor: instance => call("contract", { instance }),
        },
        ...(catalog ? {catalog:catalog.list,management:catalog.management,manage:catalog.manage} : {}),
        resolve(request, context) {
            if(catalog)return catalog.resolve(request, context);
            if (!["fixture-only", "fixture-video"].includes(request.workflowId) || request.revision !== "v1" || request.inputs.length || Object.keys(request.parameters).some(k => k !== "seed") || typeof request.parameters.seed !== "number") throw Error("Unknown fixture");
            const kind = request.workflowId === "fixture-video" ? "video" : "image";
            return { graph: { "1": { class_type: "TestFixtureOnly", inputs: { seed: request.parameters.seed, kind } } }, output: { kind, nodeId: "1", field: kind === "video" ? "videos" : "images" } };
        }
    }
});
console.log("HOST " + host.url);
process.on("SIGTERM", () => { void host.close().then(() => process.exit(0), () => process.exit(1)); });
