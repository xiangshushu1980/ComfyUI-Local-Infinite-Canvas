import { DirectorTextRuns, type DirectorTextSkill, type ProfessionalTextSkills, type ProfessionalSkillLoader, type ProfessionalModelExecution } from "./models/director-text.js";
import { createStrataExecutionGate, realStrataLifecycle, recoverStaleStrataLeases, STRATA_MODEL_ID } from "./models/strata-lifecycle.js";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { TelaTaskExecutor, type TelaDriver } from "./models/tela-tasks.js";
import { ModelTasks } from "./models/tasks.js";
import { LocalWorkflowExecutor, type LocalWorkflowConfig } from "./models/local-workflows.js";
import { PluginManager } from "./plugins/manager.js";
import { access } from "node:fs/promises";
import path from "node:path";
import { createServer, type Server } from "node:http";
import type { RequestHandler } from "express";
import { FsStorage } from "./storage/fs-storage.js";
import { CanvasSession } from "./canvas/session.js";
import { createCanvasHttpApp, mountEventSockets } from "./server/http.js";
import { createStaticWeb } from "./server/web.js";
import type { ServerConfig } from "./config.js";
import { logger } from "./utils/logger.js";

export type WebHost = { middleware: RequestHandler; close: () => Promise<void> };
export type LocalWeb = { directory: string } | { create: (http: Server) => Promise<WebHost> };

export async function startLocalServer(options: { dataDirectory: string; web: LocalWeb; port: number; skipThirdPartyPlugins?: boolean; mcp?: ServerConfig["mcp"]; localWorkflows?: LocalWorkflowConfig; tela?: { driver: TelaDriver; canCancel: boolean; admit?: () => Promise<void> }; directorTextSkill?: DirectorTextSkill | ProfessionalTextSkills; directorTextSkillLoader?:ProfessionalSkillLoader; directorEndpoint?:string }) {
    if ("directory" in options.web) await access(path.join(options.web.directory, "index.html"));
    const storage = await FsStorage.open(options.dataDirectory);
    const plugins = new PluginManager(storage, options.skipThirdPartyPlugins);
    let tasks: ModelTasks | undefined;
    let directorText: DirectorTextRuns | undefined;
    let localWorkflows: LocalWorkflowExecutor | undefined;
    const config: ServerConfig = { url: `http://127.0.0.1:${options.port}`, mcp: options.mcp };
    const http = createServer();
    const session = new CanvasSession();
    const strataLifecycle=realStrataLifecycle();
    try {
        const recovered=await recoverStaleStrataLeases(strataLifecycle);
        if(recovered)logger.warn("Recovered "+recovered+" abandoned Strata GPU lease(s)");
    } catch {
        logger.warn("Strata stale GPU lease recovery deferred; local execution remains fail-closed");
    }
    const strataExecution = createStrataExecutionGate(strataLifecycle,{resident:true});
    const withModelExecution:ProfessionalModelExecution = async (input,signal,execute) => {
        const configured = new URL(process.env.CANVAS_STRATA_BASE_URL || "http://127.0.0.1:8083");
        const requested = new URL(input.baseURL);
        const loopbackHosts=new Set(["127.0.0.1","localhost","[::1]"]);
        const isStrataEndpoint=requested.origin===configured.origin||(requested.port===configured.port&&loopbackHosts.has(requested.hostname));
        const isStrataModel=input.model===STRATA_MODEL_ID;
        if(!isStrataEndpoint&&!isStrataModel)return execute(signal);
        if(!isStrataEndpoint||!isStrataModel)throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 模型 ID 与本地 Qwen4 端点必须精确匹配");
        if(input.role!=="script"&&input.role!=="entity")throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 仅允许剧本与实体分析 Agent 使用");
        return strataExecution({role:input.role,runId:input.runId,...(input.taskId?{taskId:input.taskId}:{})},signal,execute);
    };
    let web: WebHost | undefined;
    let stopping: Promise<void> | undefined;
    const close = () => stopping ??= (async () => {
        const closed = new Promise<void>((resolve) => http.close(() => resolve()));
        try {
            try {
                try { await directorText?.close(); } finally { try { await strataExecution.release(); } finally { try { await tasks?.close(); } finally { localWorkflows?.close(); } } }
            } finally {
                try {
                    await plugins.close();
                } finally {
                    const results = await Promise.allSettled([storage.close(), web?.close()]);
                    for (const result of results) if (result.status === "rejected") throw result.reason;
                }
            }
        } finally {
            http.closeAllConnections();
            await closed;
        }
    })();
    try {
        // A local execution configuration failure must not disable official online channels.
        try { localWorkflows = options.localWorkflows ? new LocalWorkflowExecutor(storage, options.localWorkflows) : undefined; }
        catch { logger.warn("Local workflow executor unavailable"); }
        tasks = new ModelTasks(storage, localWorkflows, options.tela ? new TelaTaskExecutor(storage,options.tela.driver,options.tela.canCancel,options.tela.admit) : undefined);
        await tasks.ready;
        if (options.directorTextSkill || options.directorTextSkillLoader) { directorText = new DirectorTextRuns(storage, options.directorTextSkill ?? {},{session,directorEndpoint:options.directorEndpoint,loadSkill:options.directorTextSkillLoader,withModelExecution,strataStatus:strataExecution.status}); await directorText.ready; }
        const middleware = "directory" in options.web ? createStaticWeb(options.web.directory) : (web = await options.web.create(http)).middleware;
        http.on("request", createCanvasHttpApp(config, session, { storage, web: middleware, plugins, tasks, directorText, strata: strataExecution }));
        mountEventSockets(http, session, storage);
        await new Promise<void>((resolve, reject) => {
            http.once("error", reject);
            http.listen(options.port, "127.0.0.1", () => { http.off("error", reject); resolve(); });
        });
        config.url = `http://127.0.0.1:${(http.address() as { port: number }).port}`;
    } catch (error) {
        try { await close(); } finally { throw error; }
    }
    return { url: config.url, close };
}
