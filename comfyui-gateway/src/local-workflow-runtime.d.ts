export type Graph = Record<string, { class_type: string; inputs: Record<string, unknown>; [key: string]: unknown }>;
export type ComfyFile = { filename: string; subfolder?: string; type: string };
export type ComfyHistory = { prompt: unknown[]; status: { status_str: string; completed: boolean }; outputs?: Record<string, Record<string, ComfyFile[]>> };
export type Lease = { id: string; owner: string; resources: string[]; expiresAt: string };
export type Queue = { queue_running: unknown[]; queue_pending: unknown[] };
export type Provider = {
    instance(): Promise<string>; eligible(): Promise<boolean>;
    lookup(id: string): Promise<Lease | null>; acquire(input: { owner: string; resource: string }): Promise<Lease>;
    heartbeat(id: string): Promise<unknown>; release(id: string): Promise<unknown>;
    queue(): Promise<Queue>; historyAll(): Promise<Record<string, ComfyHistory>>;
    findOwned(owner: string): Promise<Lease[]>;
    submissionContractFor(instance: string): Promise<string | null>;
};
export type JournalAttempt = { requestId?: string; state: string; graphHashVersion: number; workflowSha256: string; expectedPromptId?: string; promptId?: string; historySha256?: string; terminalStatus?: ComfyHistory["status"]; outputs?: { filename: string; subfolder: string; sha256: string; bytes: number }[] };
export type JournalRecord = { id: string; baseUrl: string; instance?: string; state: string; attempts: JournalAttempt[] };
export type Journal = { unresolved(): JournalRecord[] };
export type Gate = {
    run<T>(options: { maxPrompts: number }, fn: () => Promise<T>): Promise<T>;
    suspendClosedRun(): Promise<void>;
    recoverInFlight(options: { signal: AbortSignal; pollMs?: number }): Promise<{ state: string; id?: string }>;
};
export function createExecutionJournal(dir: string): Journal;
export function createHiveExecutionGate(options: { provider: Provider; journal: Journal; baseUrl: string; uuid: () => string; idleGapMs?: number; heartbeatMs?: number }): Gate;
export function lockStandaloneHiveJournal(dir: string): () => void;
export function createComfyClient(options: { baseUrl: string; executionGate: Gate; retryAttempts?: number }): {
    submit(graph: Graph, options: { requestId: string; signal: AbortSignal }): Promise<{ promptId: string }>;
    history(id: string, options: { signal: AbortSignal; observe?: boolean }): Promise<ComfyHistory | null>;
    view(file: ComfyFile, options: { signal: AbortSignal }): Promise<{ buffer: Buffer; contentType: string }>;
};
