from pathlib import Path
root=Path("/home/sean/projects/canvas-lab")
store=root/"infinite-canvas/web/src/stores/canvas/use-canvas-store.ts"
s=store.read_text().replace(r'viewport_v2:\${id}', 'viewport_v2:57109f2b-44a5-4f11-8971-b466bfe2adf3')
assert 'viewport_v2:57109f2b-44a5-4f11-8971-b466bfe2adf3' in s
s=s.replace('CANVAS_V2_KEY, CanvasMigrationRequired, compareAndSwapCanvasV2, readCanvasV2','CANVAS_V2_KEY, CanvasMigrationRequired, CanvasRevisionConflict, compareAndSwapCanvasV2, readCanvasV2')
a='''export function getCanvasPersistenceRevision(): number {
    return expectedRevision;
}
'''
b=a+'''
/** A preflight check before Agent changes memory. CAS at commit still decides any race. */
export async function assertCanvasPersistenceCurrent(): Promise<void> {
    await flushCanvasPersistence();
    const { envelope } = await readCanvasV2();
    const actual = envelope?.storageRevision ?? 0;
    if (actual !== expectedRevision) {
        const error = new CanvasRevisionConflict(expectedRevision, actual);
        blockCanvasWrites(error);
        throw error;
    }
}
'''
assert s.count(a)==1
s=s.replace(a,b)
store.write_text(s)
agentstate=root/"infinite-canvas/web/src/stores/use-agent-store.ts"
s=agentstate.read_text()
a='export type AgentPendingToolCall = { requestId: string; name: string; input?: { ops?: CanvasAgentOp[]; path?: string } & Record<string, unknown> };'
b='export type AgentPendingToolCall = { requestId: string; name: string; targetClientId?: string; expectedProjectId?: string; input?: { ops?: CanvasAgentOp[]; path?: string } & Record<string, unknown> };'
assert s.count(a)==1;s=s.replace(a,b)
a='export type AgentCanvasContext = { snapshot: CanvasAgentSnapshot; applyOps: (ops?: CanvasAgentOp[]) => CanvasAgentSnapshot; undoOps: () => CanvasAgentSnapshot | null; canUndo: boolean };'
b='export type AgentCanvasContext = { snapshot: CanvasAgentSnapshot; applyOps: (ops?: CanvasAgentOp[]) => CanvasAgentSnapshot; commitOps: (ops?: CanvasAgentOp[]) => Promise<{ snapshot: CanvasAgentSnapshot; persistedRevision: number }>; undoOps: () => CanvasAgentSnapshot | null; canUndo: boolean };'
assert s.count(a)==1;s=s.replace(a,b)
agentstate.write_text(s)
bridge=root/"infinite-canvas/web/src/pages/canvas/hooks/use-agent-bridge.ts"
s=bridge.read_text()
a='import { useAgentStore } from "@/stores/use-agent-store";'
b=a+'\nimport { useCanvasStore, assertCanvasPersistenceCurrent, flushCanvasPersistence, getCanvasPersistenceRevision, saveCanvasViewport } from "@/stores/canvas/use-canvas-store";'
assert s.count(a)==1;s=s.replace(a,b)
anchor='    const undoAgentOps = useCallback(() => {'
assert s.count(anchor)==1
insert='''    const commitAgentOps = useCallback(async (ops?: CanvasAgentOp[]) => {
        await assertCanvasPersistenceCurrent();
        const beforeNodes = nodesRef.current;
        const beforeConnections = connectionsRef.current;
        const beforeViewport = viewportRef.current;
        const snapshot = applyAgentOps(ops);
        if (snapshot.nodes !== beforeNodes || snapshot.connections !== beforeConnections) {
            useCanvasStore.getState().updateProject(projectId, { nodes: snapshot.nodes, connections: snapshot.connections });
            const persistedRevision = await flushCanvasPersistence();
            return { snapshot, persistedRevision };
        }
        if (snapshot.viewport !== beforeViewport) saveCanvasViewport(projectId, snapshot.viewport);
        return { snapshot, persistedRevision: getCanvasPersistenceRevision() };
    }, [applyAgentOps, connectionsRef, nodesRef, projectId, viewportRef]);
'''
s=s.replace(anchor,insert+anchor)
a='setAgentCanvasContext({ snapshot: agentSnapshot, applyOps: applyAgentOps, undoOps: undoAgentOps, canUndo: agentUndoSnapshot?.projectId === projectId });'
b='setAgentCanvasContext({ snapshot: agentSnapshot, applyOps: applyAgentOps, commitOps: commitAgentOps, undoOps: undoAgentOps, canUndo: agentUndoSnapshot?.projectId === projectId });'
assert s.count(a)==1;s=s.replace(a,b)
a='}, [agentSnapshot, applyAgentOps, agentUndoSnapshot, projectId, setAgentCanvasContext, undoAgentOps]);'
b='}, [agentSnapshot, applyAgentOps, commitAgentOps, agentUndoSnapshot, projectId, setAgentCanvasContext, undoAgentOps]);'
assert s.count(a)==1;s=s.replace(a,b)
bridge.write_text(s)
session=root/"infinite-canvas/canvas-agent/src/canvas/session.ts"
s=session.read_text()
a='''        sendEvent(client, "tool_call", { requestId, name, input });'''
b='''        const expectedProjectId = this.canvasStates.get(clientId)?.projectId;
        if (name === "canvas_apply_ops" || name === "pose_atlas_insert" || name === "canvas_create_attachment_nodes") {
            if (!expectedProjectId) throw new Error("目标画布未就绪，无法绑定项目，请重新连接");
        }
        sendEvent(client, "tool_call", { requestId, name, input, targetClientId: clientId, expectedProjectId });'''
assert s.count(a)==1;s=s.replace(a,b)
session.write_text(s)
panel=root/"infinite-canvas/web/src/components/agent/local-agent-panel.tsx"
s=panel.read_text()
anchor='''            let appliedOps = input.ops || [];
            if (payload.name === "site_navigate") {'''
insert='''            let appliedOps = input.ops || [];
            const requireTarget = (context: AgentCanvasContext | null) => {
                if (!context) throw new Error(rt("openCanvasFirst"));
                if (!payload.targetClientId || payload.targetClientId !== clientIdRef.current) throw new Error("Agent 目标客户端不匹配，已拒绝操作");
                if (!payload.expectedProjectId || payload.expectedProjectId !== context.snapshot.projectId) throw new Error("Agent 目标项目已切换，已拒绝操作");
                return context;
            };
            if (payload.name === "site_navigate") {'''
assert s.count(anchor)==1;s=s.replace(anchor,insert)
a='''                const context = canvasContextRef.current;
                if (!context) throw new Error(rt("openCanvasFirst"));
                result = context.applyOps(appliedOps);
                void postState(endpoint, token, clientIdRef.current, result as CanvasAgentSnapshot);'''
b='''                const context = requireTarget(canvasContextRef.current);
                const committed = await context.commitOps(appliedOps);
                result = { ...committed.snapshot, persistedRevision: committed.persistedRevision };
                await postState(endpoint, token, clientIdRef.current, committed.snapshot);'''
assert s.count(a)==1;s=s.replace(a,b)
# Pose and attachment handles must verify before any mutations / download.
a='''                const context = canvasContextRef.current;
                if (!context) throw new Error(rt("openCanvasFirst"));
                const index = Number(payload.input?.index);'''
b='''                const context = requireTarget(canvasContextRef.current);
                const index = Number(payload.input?.index);'''
assert s.count(a)==1;s=s.replace(a,b)
a='''                result = context.applyOps(appliedOps);
                await postState(endpoint, token, clientIdRef.current, result as CanvasAgentSnapshot);
                result = { ok: true, index, id: item.id, label: item.label, render,
                    nodeId: replaceNodeId || (appliedOps[0] as { id?: string }).id,
                    projectId: context.snapshot.projectId };'''
b='''                const committed = await context.commitOps(appliedOps);
                await postState(endpoint, token, clientIdRef.current, committed.snapshot);
                result = { ok: true, index, id: item.id, label: item.label, render,
                    nodeId: replaceNodeId || (appliedOps[0] as { id?: string }).id,
                    projectId: context.snapshot.projectId, persistedRevision: committed.persistedRevision };'''
assert s.count(a)==1;s=s.replace(a,b)
a='''                const context = canvasContextRef.current;
                if (!context) throw new Error(rt("openCanvasFirst"));
                appliedOps = await attachmentNodeOps(endpoint, token, clientIdRef.current, payload.input?.nodes);
                result = context.applyOps(appliedOps);
                await postState(endpoint, token, clientIdRef.current, result as CanvasAgentSnapshot);'''
b='''                const context = requireTarget(canvasContextRef.current);
                appliedOps = await attachmentNodeOps(endpoint, token, clientIdRef.current, payload.input?.nodes);
                const committed = await context.commitOps(appliedOps);
                result = { ...committed.snapshot, persistedRevision: committed.persistedRevision };
                await postState(endpoint, token, clientIdRef.current, committed.snapshot);'''
assert s.count(a)==1;s=s.replace(a,b)
panel.write_text(s)
print("Agent binding, CAS preflight and persisted receipts integrated; viewport key corrected.")
